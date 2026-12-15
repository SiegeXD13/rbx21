import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CODE_OWNER_ID, hashRewardCode, randomRewardCode, rewardSchema } from "./reward-codes";

export const getCodeAdminAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (context.userId !== CODE_OWNER_ID) return false;
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) throw new Error("Couldn't check admin permissions. Please try again.");
    return data === true;
  });

export const generateRewardCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => rewardSchema.parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (context.userId !== CODE_OWNER_ID) throw new Error("Only the game owner can generate codes.");
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || role.data !== true) throw new Error("Only the game owner can generate codes.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = randomRewardCode();
      const { error } = await supabaseAdmin.from("reward_codes").insert({
        ...data, code_hash: await hashRewardCode(code), created_by: context.userId,
      });
      if (!error) return { code, ...data };
      if (error.code !== "23505") throw new Error("Couldn't generate a code. Please try again.");
    }
    throw new Error("Couldn't create a unique code. Please try again.");
  });