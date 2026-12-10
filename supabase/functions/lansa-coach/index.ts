import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.22";
import type {} from "../_shared/ai-gateway/models.d.ts";
import {
  COACH_REPLY_SCHEMA, DAILY_REPLY_LIMIT, MAX_MEMBER_MESSAGE, sanitizeReply, type CoachReply,
} from "./coachSpec.ts";
import { coachInstructions } from "./prompt.ts";
import {
  conversationDirective, conversationFocus, focusDirective, forwardMoveReply, recallForModel, replyNeedsCorrection,
  type CoachCorrection, type CoachHistoryMessage,
} from "./conversation.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), text: z.string().trim().min(1).max(MAX_MEMBER_MESSAGE) }),
  z.object({ action: z.literal("reset") }),
]);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : v ?? null);
const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);

const CORRECTIONS: Record<CoachCorrection, string> = {
  self_focus: "it talked about the coach, or asked whether the member meant the coach, when the member had not asked about you. The member is the candidate. Coach them on their own message in the light of the conversation; do not introduce yourself and do not offer options about your role",
  repeated: "it repeated an earlier reply. Use the member's latest answer and different wording",
  missing_practice_answer: "the member chose an interview question to practise and the draft had no \"answer\" block. Include one built from their profile, with brackets for any missing fact, and ask nothing first",
  clarification_limit: "the clarification limit is exhausted. Ask no question, leave quick_replies empty and include a concrete block",
  missing_next_step: "it gave no concrete block. Include one",
};

type ModelInput = { role: "user" | "assistant"; content: string }[];

async function generateCoachReply(instructions: string, input: ModelInput): Promise<CoachReply | null> {
  const stream = await streamResponse({
    model: "openai/gpt-6.2-astra",
    instructions,
    input,
    reasoning: { effort: "high" },
    text: { format: { type: "json_schema", name: "coach_reply", schema: COACH_REPLY_SCHEMA, strict: true } },
  });
  let out = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") out += event.delta;
  }
  try { return sanitizeReply(JSON.parse(out)); } catch { return null; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in to use the coach." }, 401);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth?.user) return json({ error: "Sign in to use the coach." }, 401);
  const userId = auth.user.id;

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

  // The coach is a seeker tool; every read below is bound to the caller's own id.
  const { data: answers } = await admin.from("user_answers").select("user_type").eq("user_id", userId).maybeSingle();
  if (answers?.user_type !== "job_seeker") return json({ ok: false, reason: "not_available" });

  if (parsed.data.action === "reset") {
    const { error } = await admin.from("ai_coach_messages")
      .update({ archived_at: new Date().toISOString() }).eq("user_id", userId).is("archived_at", null);
    if (error) { console.error("coach reset failed", error.message); return json({ ok: false, reason: "unavailable" }); }
    return json({ ok: true });
  }

  const { data: used, error: claimError } = await admin.rpc("coach_claim_reply", { p_user: userId, p_limit: DAILY_REPLY_LIMIT });
  if (claimError) { console.error("coach claim failed", claimError.message); return json({ ok: false, reason: "unavailable" }); }
  if (used === -1) return json({ ok: false, reason: "limit", used: DAILY_REPLY_LIMIT, limit: DAILY_REPLY_LIMIT });
  const refund = async () => {
    const { error } = await admin.rpc("coach_refund_reply", { p_user: userId });
    if (error) console.error("coach refund failed", error.message);
  };

  try {
    const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const [profile, certs, history, topics, openJobs] = await Promise.all([
      admin.from("user_profiles").select(
        "name, title, about_text, skills, experiences, education, languages, location, professional_goal, biggest_challenge, professional_stage, current_industry, work_experience_years, still_studying, field_of_study, is_public, visible_to_employers, profile_image",
      ).eq("user_id", userId).maybeSingle(),
      admin.from("cert_certifications").select("sector, level, date_issued").eq("user_id", userId),
      admin.from("ai_coach_messages").select("role, content, blocks, quick_replies").eq("user_id", userId)
        .is("archived_at", null).order("created_at", { ascending: false }).limit(24),
      admin.from("ai_coach_topic_stats").select("topic, mentions").gte("usage_date", since),
      admin.from("job_listings_v2").select("category").eq("is_active", true).limit(200),
    ]);
    const p = profile.data ?? ({} as Record<string, unknown>);
    const snapshot = {
      first_name: typeof p.name === "string" ? p.name.split(" ")[0] : null,
      headline: clip(p.title, 160),
      about: clip(p.about_text, 1500),
      skills: list(p.skills, 30),
      experience: list(p.experiences, 8),
      education: list(p.education, 6),
      languages: list(p.languages, 8),
      location: clip(p.location, 80),
      professional_goal: clip(p.professional_goal, 500),
      working_on: clip(p.biggest_challenge, 300),
      stage: p.professional_stage ?? null,
      industry: p.current_industry ?? null,
      years_of_experience: p.work_experience_years ?? null,
      still_studying: p.still_studying ?? null,
      field_of_study: p.field_of_study ?? null,
      has_photo: !!p.profile_image,
      profile_is_public: !!p.is_public,
      visible_to_employers: !!p.visible_to_employers,
      lansa_certifications: (certs.data ?? []).map((c) => ({ sector: c.sector, level: c.level })),
      profile_gaps: [] as string[],
    };
    // Computed here so the coach starts from the facts instead of spending a reply discovering them.
    snapshot.profile_gaps = [
      !snapshot.headline && "no headline",
      !snapshot.about && "About me is empty",
      snapshot.skills.length < 3 && "fewer than 3 skills listed",
      snapshot.experience.length === 0 && "no experience listed",
      snapshot.languages.length === 0 && "no languages listed",
      !snapshot.professional_goal && "no professional goal",
      !snapshot.has_photo && "no photo",
      snapshot.lansa_certifications.length === 0 && "no LANSA certification yet (needed to appear to employers)",
      !snapshot.visible_to_employers && "not visible to employers",
    ].filter((gap): gap is string => typeof gap === "string");
    const totals = new Map<string, number>();
    for (const t of topics.data ?? []) totals.set(t.topic, (totals.get(t.topic) ?? 0) + t.mentions);
    const themes = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t.replace(/_/g, " "));

    const demand = new Map<string, number>();
    for (const j of openJobs.data ?? []) {
      const c = typeof j.category === "string" ? j.category.trim().slice(0, 40) : "";
      if (c) demand.set(c, (demand.get(c) ?? 0) + 1);
    }
    const hiring = [...demand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c]) => c);

    // The query is newest-first; all conversation logic below uses chronological order.
    const historyMessages = ([...((history.data ?? []) as CoachHistoryMessage[])]).reverse();
    const earlier = historyMessages.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? recallForModel(m.content, m.blocks ?? [], m.quick_replies ?? []) : m.content,
    }));
    const modelInput: ModelInput = [...earlier, { role: "user", content: parsed.data.text }];
    const focus = conversationFocus(historyMessages, parsed.data.text);
    const repliesLeftAfterThis = Math.max(0, DAILY_REPLY_LIMIT - Number(used ?? 0));
    const instructions = coachInstructions(snapshot, themes, hiring,
      `${conversationDirective(historyMessages)}\n${focusDirective(focus, repliesLeftAfterThis)}`);
    let reply = await generateCoachReply(instructions, modelInput);
    if (reply) {
      const correction = replyNeedsCorrection(reply, historyMessages, focus);
      if (correction) {
        // One changed, bounded correction is allowed; never keep generating in a loop.
        console.warn("coach loop prevented", correction);
        const rejected = reply;
        const correctiveInstructions = `${instructions}\n\nCORRECTION REQUIRED\nYour previous draft was rejected because ${CORRECTIONS[correction]}. Return a new reply that follows CURRENT CONVERSATION PROGRESS exactly and does not repeat any earlier wording.`;
        const corrected = await generateCoachReply(correctiveInstructions, modelInput);
        const rejectedHistory: CoachHistoryMessage[] = [...historyMessages, {
          role: "assistant", content: rejected.message, blocks: rejected.blocks, quick_replies: rejected.quick_replies,
        }];
        reply = corrected && !replyNeedsCorrection(corrected, rejectedHistory, focus) ? corrected : forwardMoveReply(rejected.topic, focus);
      }
    }
    if (!reply) {
      console.error("coach reply did not match the contract");
      await refund();
      return json({ ok: false, reason: "unavailable" });
    }

    const now = Date.now();
    const { data: saved, error: saveError } = await admin.from("ai_coach_messages").insert([
      { user_id: userId, role: "user", content: parsed.data.text, created_at: new Date(now - 1).toISOString() },
      { user_id: userId, role: "assistant", content: reply.message, blocks: reply.blocks, quick_replies: reply.quick_replies, created_at: new Date(now).toISOString() },
    ]).select("id, role, content, blocks, quick_replies, created_at");
    if (saveError) console.error("coach save failed", saveError.message);
    const { error: topicError } = await admin.rpc("coach_note_topic", { p_topic: reply.topic });
    if (topicError) console.error("coach topic failed", topicError.message);
    // Only fixed labels leave the conversation; the member's words stay in their own chat.
    if (reply.signals.length) {
      const { error: signalError } = await admin.rpc("coach_note_signals", { p_user: userId, p_signals: reply.signals });
      if (signalError) console.error("coach signals failed", signalError.message);
    }

    const fallback = (role: string, content: string, at: number) =>
      ({ id: crypto.randomUUID(), role, content, blocks: [], quick_replies: [], created_at: new Date(at).toISOString() });
    return json({
      ok: true,
      used,
      limit: DAILY_REPLY_LIMIT,
      saved: !saveError,
      messages: saved?.length === 2 ? [...saved].sort((a, b) => a.created_at.localeCompare(b.created_at)) : [
        fallback("user", parsed.data.text, now - 1),
        { ...fallback("assistant", reply.message, now), blocks: reply.blocks, quick_replies: reply.quick_replies },
      ],
    });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("coach gateway error", error.code, error.httpStatus, JSON.stringify(error.ids ?? {}));
      // An unknown outcome may already be billed, but the member got nothing: give the reply back.
    } else {
      console.error("coach failed", error instanceof Error ? error.message : String(error));
    }
    await refund();
    return json({ ok: false, reason: "unavailable" });
  }
});
