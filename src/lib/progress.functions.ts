import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const defaults = { xp: 0, trophies: 0, chips: 500, lives: 3, completed: [] as string[], cityIndex: 0 };
async function requirePlayer() {
  const request = getRequest();
  const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
  const auth = await authenticateRequest(request);
  const email = typeof auth?.claims["email"] === "string" ? auth.claims["email"].trim() : "";
  if (!auth || !email.includes("@")) throw new Error("Sign in with a valid email or Google account to save progress and earn XP and trophies.");
  setResponseHeader("Cache-Control", "private, no-store");
  return auth;
}
export const getPlayerProgress = createServerFn({ method: "GET" }).handler(async () => {
  const auth = await requirePlayer();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("player_progress").select("xp,trophies,chips,lives,completed,city_index").eq("user_id", auth.userId).maybeSingle();
  if (error) throw new Error("Couldn't load your saved progress. Please try again.");
  return data ? { xp: data.xp, trophies: data.trophies, chips: data.chips, lives: data.lives, completed: data.completed ?? [], cityIndex: data.city_index } : defaults;
});
export const savePlayerProgress = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    xp: z.number().int().min(0).max(10000000000000), trophies: z.number().int().min(0).max(10000000000000),
    chips: z.number().int().min(0).max(10000000000000), lives: z.number().int().min(0).max(10000000000000),
    completed: z.array(z.string().max(200)).max(500), cityIndex: z.number().int().min(0).max(5),
  }).parse(input))
  .handler(async ({ data }) => {
    const auth = await requirePlayer();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("player_progress").upsert({
      user_id: auth.userId, xp: data.xp, trophies: data.trophies, chips: data.chips,
      lives: data.lives, completed: data.completed, city_index: data.cityIndex, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) throw new Error("Couldn't save your progress. Please try again.");
    return { success: true };
  });
