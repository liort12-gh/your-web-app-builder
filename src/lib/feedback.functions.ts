import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type FeedbackStatus = "new" | "question" | "approved" | "rejected";

export type FeedbackItem = {
  id: string;
  authorName: string | null;
  authorEmail: string;
  what: string;
  solves: string;
  context: string | null;
  status: FeedbackStatus;
  followUp: string | null;
  reply: string | null;
  ownerSeen: boolean;
  createdAt: string;
};

export type MyQuestion = { id: string; what: string; followUp: string; reply: string | null };

async function getMember(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("team_members")
    .select("email, full_name, is_owner, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data || data.status !== "approved") throw new Error("Geen toegang");
  return { db: supabaseAdmin, member: data };
}

async function getOwnerDb(userId: string) {
  const { db, member } = await getMember(userId);
  if (!member.is_owner) throw new Error("Geen toegang");
  return db;
}

export const submitFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { what: string; solves: string; context?: string | undefined }) =>
    z
      .object({
        what: z.string().trim().min(15).max(2000),
        solves: z.string().trim().min(15).max(2000),
        context: z.string().trim().max(100).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { db, member } = await getMember(context.userId);
    const { error } = await db.from("tool_feedback").insert({
      user_id: context.userId,
      author_name: member.full_name,
      author_email: member.email,
      what_text: data.what,
      solves_text: data.solves,
      context: data.context || null,
    });
    if (error) throw new Error("Versturen mislukt");
    return { ok: true };
  });

/** Open follow-up questions the owner asked this colleague. */
export const listMyQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyQuestion[]> => {
    const { db } = await getMember(context.userId);
    const { data } = await db
      .from("tool_feedback")
      .select("id, what_text, follow_up, reply")
      .eq("user_id", context.userId)
      .eq("status", "question")
      .is("reply", null)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: r.id,
      what: r.what_text,
      followUp: r.follow_up ?? "",
      reply: r.reply,
    }));
  });

export const answerQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; reply: string }) =>
    z.object({ id: z.string().uuid(), reply: z.string().trim().min(2).max(2000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { db } = await getMember(context.userId);
    const { error } = await db
      .from("tool_feedback")
      .update({ reply: data.reply, owner_seen: false })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Versturen mislukt");
    return { ok: true };
  });

export const countUnseenFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<number> => {
    const db = await getOwnerDb(context.userId);
    const { count } = await db
      .from("tool_feedback")
      .select("id", { count: "exact", head: true })
      .eq("owner_seen", false);
    return count ?? 0;
  });

export const listFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FeedbackItem[]> => {
    const db = await getOwnerDb(context.userId);
    const { data, error } = await db
      .from("tool_feedback")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Kon feedback niet laden");
    return (data ?? []).map((r) => ({
      id: r.id,
      authorName: r.author_name,
      authorEmail: r.author_email,
      what: r.what_text,
      solves: r.solves_text,
      context: r.context,
      status: r.status as FeedbackStatus,
      followUp: r.follow_up,
      reply: r.reply,
      ownerSeen: r.owner_seen,
      createdAt: r.created_at,
    }));
  });

export const reviewFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { id: string; action: "seen" | "approved" | "rejected" | "question"; followUp?: string | undefined }) =>
      z
        .object({
          id: z.string().uuid(),
          action: z.enum(["seen", "approved", "rejected", "question"]),
          followUp: z.string().trim().min(2).max(2000).optional(),
        })
        .refine((v) => v.action !== "question" || !!v.followUp)
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const db = await getOwnerDb(context.userId);
    const patch =
      data.action === "seen"
        ? { owner_seen: true }
        : data.action === "question"
          ? { status: "question", follow_up: data.followUp ?? null, reply: null, owner_seen: true }
          : { status: data.action, owner_seen: true };
    const { error } = await db.from("tool_feedback").update(patch).eq("id", data.id);
    if (error) throw new Error("Bijwerken mislukt");
    return { ok: true };
  });
