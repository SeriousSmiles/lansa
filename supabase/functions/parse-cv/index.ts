import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamChatCompletion } from "npm:@lovable.dev/ai-gateway@0.3.8";
import type {} from "./ai-gateway/models.d.ts";
import { normalizeCVExtraction } from "./extractionModel.ts";
import { CV_EXTRACTION_PROMPT, CV_EXTRACTION_SCHEMA } from "./prompt.ts";

const Body = z.object({
  imageDataUrls: z.array(z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)).min(1).max(4),
  fileName: z.string().trim().min(1).max(255),
  userId: z.string().uuid(),
});
const nullableText = z.string().nullable();
const Extraction = z.object({
  personalInfo: z.object({ name: nullableText, title: nullableText, summary: nullableText, email: nullableText, phone: nullableText }),
  skills: z.array(z.string()),
  experience: z.array(z.object({ title: nullableText, company: nullableText, duration: nullableText, description: nullableText })),
  education: z.array(z.object({ degree: nullableText, institution: nullableText, year: nullableText })),
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    // Ownership validation: verify the caller owns the userId they're submitting
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAuthClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: authData, error: authError } = await supabaseAuthClient.auth.getUser(token);
    if (authError || !authData?.user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return new Response(JSON.stringify({ error: "Invalid request body" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }
    const parsedBody = Body.safeParse(rawBody);
    if (!parsedBody.success) return new Response(JSON.stringify({ error: "Invalid CV request", details: parsedBody.error.flatten().fieldErrors }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { imageDataUrls, fileName, userId } = parsedBody.data;

    // Ensure caller can only parse CV for their own account
    if (authData.user.id !== userId) {
      return new Response(
        JSON.stringify({ error: "Forbidden: can only parse CV for your own account" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Guard: reject payloads that are too large (> 4MB base64 total)
    const totalSize = (imageDataUrls ?? []).reduce((sum: number, url: string) => sum + url.length, 0);
    if (totalSize > 4_000_000) {
      return new Response(
        JSON.stringify({ error: "CV file is too large to process. Please try a smaller file or fewer pages." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!imageDataUrls || imageDataUrls.length === 0 || !userId) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(
      `Processing CV for user: ${userId}, file: ${fileName}, ${imageDataUrls.length} image(s)`
    );

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Build vision content array
    const imageContent = imageDataUrls.map((dataUrl: string) => ({
      type: "image_url" as const,
      image_url: { url: dataUrl, detail: "high" as const },
    }));

    // The catalog's current replacement for the retired vision model.
    const stream = await streamChatCompletion({
      model: "google/gemini-3.8-flash",
      messages: [
        { role: "system", content: CV_EXTRACTION_PROMPT },
        { role: "user", content: [{ type: "text", text: "Extract the CV as JSON. Check every provided page for the candidate's personal introduction, regardless of its heading." }, ...imageContent] },
      ],
      response_format: { type: "json_schema", json_schema: { name: "cv_extraction", strict: true, schema: CV_EXTRACTION_SCHEMA } },
      temperature: 0.1,
    });
    let rawContent = "";
    for await (const event of stream) {
      if ("choices" in event) {
        for (const choice of event.choices) {
          if (choice.delta.refusal) throw new Error("The CV could not be analyzed. Please review the document and try again.");
          if (choice.finish_reason && !["stop", "tool_calls"].includes(choice.finish_reason)) throw new Error("CV analysis did not finish. Please try again.");
          rawContent += choice.delta.content ?? "";
        }
      }
    }

    // Strip markdown code fences if present
    rawContent = rawContent.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    let extractedData;
    try {
      extractedData = normalizeCVExtraction(Extraction.parse(JSON.parse(rawContent)));
    } catch {
      console.error("CV response failed JSON/schema validation");
      throw new Error("AI returned invalid JSON");
    }

    console.log("CV extraction successful");

    // --- Cross-reference with existing profile for suggestions ---
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("*, professional_stage")
      .eq("user_id", userId)
      .maybeSingle();

    const { data: userAnswers } = await supabase
      .from("user_answers")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    const existingSkills: string[] = Array.isArray(userProfile?.skills)
      ? userProfile.skills
      : [];
    const skillMatches = (extractedData.skills ?? []).filter((s: string) =>
      existingSkills.some(
        (e: string) =>
          e.toLowerCase().includes(s.toLowerCase()) ||
          s.toLowerCase().includes(e.toLowerCase())
      )
    );

    const mismatchWarnings: string[] = [];
    const gapAnalysis: string[] = [];
    const improvements: string[] = [];

    const professionalStage = userProfile?.professional_stage;

    if (userAnswers) {
      const userCareerGoal =
        userAnswers.career_path || userAnswers.desired_outcome;
      const cvTitle = extractedData.personalInfo?.title?.toLowerCase();

      // Only warn about career goal mismatch if both exist and are meaningfully different
      if (
        userCareerGoal &&
        cvTitle &&
        !cvTitle.includes(userCareerGoal.toLowerCase()) &&
        !userCareerGoal.toLowerCase().includes(cvTitle)
      ) {
        if (professionalStage === 'working_professional') {
          mismatchWarnings.push(
            `Your CV title "${extractedData.personalInfo?.title}" differs from your stated career goal "${userCareerGoal}". Consider aligning them.`
          );
        } else if (professionalStage === 'student') {
          mismatchWarnings.push(
            `CV shows "${extractedData.personalInfo?.title}", make sure this aligns with your career intention as a student.`
          );
        }
      }

      // Only warn about extensive experience for actual students
      if (
        professionalStage === "student" &&
        (extractedData.experience?.length ?? 0) > 2
      ) {
        mismatchWarnings.push(
          'Your CV shows extensive work experience but you selected "Student" status. If you\'re now working, consider updating your professional stage.'
        );
      }

      if (
        userCareerGoal?.toLowerCase().includes("software") ||
        userCareerGoal?.toLowerCase().includes("developer")
      ) {
        if (
          !(extractedData.skills ?? []).some((s: string) =>
            s.toLowerCase().includes("cloud")
          )
        ) {
          gapAnalysis.push(
            "Cloud platforms (AWS/Azure/GCP) missing – essential for modern dev roles"
          );
        }
      }
    }

    const expText = (extractedData.experience ?? [])
      .map((e: { description: string }) => e.description.toLowerCase())
      .join(" ");

    if (expText.includes("responsible for")) {
      improvements.push(
        'Replace "responsible for" with stronger action verbs like "spearheaded" or "delivered"'
      );
    }
    if (!/\d+/.test(expText)) {
      improvements.push(
        'Add specific metrics to show measurable impact (e.g., "increased efficiency by 25%")'
      );
    }
    if (improvements.length === 0) {
      improvements.push(
        "Consider adding more specific technical details about tools used in each role"
      );
    }

    // Store metadata in user profile
    const cvMetadata = {
      originalFileName: fileName,
      uploadedAt: new Date().toISOString(),
      extractionConfidence: 85,
      sectionsFound: ["personalInfo", "skills", "experience", "education"],
      parsingSource: "lovable-ai",
    };

    await supabase.from("user_profiles").upsert({
      user_id: userId,
      cv_imported_at: new Date().toISOString(),
      cv_source_metadata: cvMetadata,
      cv_last_used: new Date().toISOString(),
    });

    const analysisResult = {
      extractedData,
      suggestions: {
        skillMatches: skillMatches.slice(0, 5),
        gapAnalysis,
        improvements,
        mismatchWarnings,
        confidence: 85,
      },
      metadata: cvMetadata,
    };

    console.log(`CV analysis completed for user: ${userId}`);

    return new Response(JSON.stringify(analysisResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    if (error instanceof GatewayError) {
      console.error("CV gateway failure", { code: error.code, ids: error.ids });
      const status = error.httpStatus === 402 ? 402 : error.httpStatus === 429 ? 429 : 502;
      const message = status === 402 ? "AI credits are unavailable. Please try again later." : status === 429 ? "CV analysis is busy. Please try again in a moment." : "CV analysis could not finish. Your profile has not been changed.";
      return new Response(JSON.stringify({ error: message }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in parse-cv function:", message);
    return new Response(
      JSON.stringify({ error: "Failed to parse CV", details: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
