import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.22";
import type {} from "../_shared/ai-gateway/models.d.ts";
import {
  COACH_REPLY_SCHEMA, DAILY_REPLY_LIMIT, MAX_MEMBER_MESSAGE, sanitizeReply, type CoachBlock,
} from "./coachSpec.ts";
import { coachInstructions } from "./prompt.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), text: z.string().trim().min(1).max(MAX_MEMBER_MESSAGE) }),
  z.object({ action: z.literal("reset") }),
]);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : v ?? null);
const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);

/** What the model keeps of an earlier coach turn: its text plus a short note of the cards it offered. */
function recall(content: string, blocks: CoachBlock[]): string {
  const notes = (blocks ?? []).map((b) =>
    b.type === "profile_field" ? `[suggested ${b.field}: ${b.value}]`
      : b.type === "action" ? `[offered button: ${b.action}]` : `[tip: ${b.title}]`);
  return [content, ...notes].join("\n");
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
      admin.from("ai_coach_messages").select("role, content, blocks").eq("user_id", userId)
        .is("archived_at", null).order("created_at", { ascending: false }).limit(16),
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
    };
    const totals = new Map<string, number>();
    for (const t of topics.data ?? []) totals.set(t.topic, (totals.get(t.topic) ?? 0) + t.mentions);
    const themes = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t.replace(/_/g, " "));

    const demand = new Map<string, number>();
    for (const j of openJobs.data ?? []) {
      const c = typeof j.category === "string" ? j.category.trim().slice(0, 40) : "";
      if (c) demand.set(c, (demand.get(c) ?? 0) + 1);
    }
    const hiring = [...demand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c]) => c);

    const earlier = (history.data ?? []).reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.role === "assistant" ? recall(m.content, m.blocks as CoachBlock[]) : m.content,
    }));

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: coachInstructions(snapshot, themes, hiring),
      input: [...earlier, { role: "user", content: parsed.data.text }],
      text: { format: { type: "json_schema", name: "coach_reply", schema: COACH_REPLY_SCHEMA, strict: true } },
    });
    let out = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") out += event.delta;
    }
    let reply = null;
    try { reply = sanitizeReply(JSON.parse(out)); } catch { reply = null; }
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
