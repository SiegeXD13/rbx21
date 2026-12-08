import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const ADMIN_EMAIL = "SiegeXD13@gmail.com".toLowerCase();

async function requireAdmin() {
  const request = getRequest();
  const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
  const auth = await authenticateRequest(request);
  const email = typeof auth?.claims["email"] === "string" ? auth.claims["email"].toLowerCase() : "";
  if (!auth || email !== ADMIN_EMAIL) throw new Error("You do not have permission to view admin reports.");
  setResponseHeader("Cache-Control", "private, no-store");
  return auth;
}

async function submitterHash() {
  const request = getRequest();
  const raw = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    type: z.enum(["Bug report", "Recommendation"]),
    message: z.string().trim().min(8).max(2000),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sender = await submitterHash();
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count, error: countError } = await supabaseAdmin
      .from("feedback_reports")
      .select("id", { count: "exact", head: true })
      .eq("submitter_hash", sender)
      .gte("created_at", since);
    if (countError) throw new Error("Feedback is temporarily unavailable. Please try again later.");
    if ((count ?? 0) >= 5) throw new Error("You've sent several reports recently. Please try again later.");
    const { error } = await supabaseAdmin.from("feedback_reports").insert({
      report_type: data.type,
      message: data.message.trim(),
      submitter_hash: sender,
    });
    if (error) {
      console.error("[Feedback] Could not save report:", error.message);
      throw new Error("Couldn't save your report. Please try again.");
    }
    return { success: true };
  });

export const getAdminFeedback = createServerFn({ method: "GET" })
  .handler(async () => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("feedback_reports")
      .select("id, report_type, message, status, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("Couldn't load reports. Check that the feedback database migration has been applied.");
    return data ?? [];
  });

export const updateFeedbackStatus = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    id: z.string().uuid(),
    status: z.enum(["New", "Reviewed", "Fixed"]),
  }).parse(input))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("feedback_reports")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Couldn't update this report.");
    return { success: true };
  });
