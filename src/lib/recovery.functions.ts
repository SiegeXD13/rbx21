import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { hashRewardCode } from "./reward-codes";

export const redeemRecoveryCode = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ code: z.string().trim().min(1).max(40) }).parse(input))
  .handler(async ({ data }) => {
    const request = getRequest();
    const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
    const auth = await authenticateRequest(request);
    if (!auth) throw new Error("Sign in before redeeming a code.");
    setResponseHeader("Cache-Control", "private, no-store");
    const normalized = data.code.toUpperCase().replace(/\s/g, "");
    const codeHash = await hashRewardCode(normalized);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let { data: result, error } = await supabaseAdmin.rpc("redeem_reward_code", { p_user_id: auth.userId, p_code_hash: codeHash });
    // Preserve previously issued recovery codes without changing their rewards.
    if (error?.message.includes("INVALID_RECOVERY_CODE")) {
      const legacy = await supabaseAdmin.rpc("redeem_recovery_code", { p_user_id: auth.userId, p_code_hash: codeHash });
      result = legacy.data; error = legacy.error;
      if (!error) {
        const latest = await supabaseAdmin.from("player_progress").select("chips,lives,trophies,xp").eq("user_id", auth.userId).single();
        if (latest.error) throw new Error("Code redeemed, but your balance couldn't refresh. Reopen Story Mode to load it.");
        result = { ...latest.data, reward_chips: 300000000, reward_lives: 5 };
      }
    }
    if (error) {
      if (error.message.includes("CODE_ALREADY_REDEEMED")) throw new Error("This code has already been used.");
      if (error.message.includes("INVALID_RECOVERY_CODE")) throw new Error("That code is not valid.");
      throw new Error("Could not redeem the code. Please try again.");
    }
    const redeemed = (result ?? {}) as { chips?: number; lives?: number; trophies?: number; xp?: number; reward_chips?: number; reward_lives?: number; reward_trophies?: number; reward_xp?: number };
    return {
      chips: Number(redeemed.chips ?? 0),
      lives: Number(redeemed.lives ?? 0),
      trophies: Number(redeemed.trophies ?? 0),
      xp: Number(redeemed.xp ?? 0),
      rewardChips: Number(redeemed.reward_chips ?? 0),
      rewardLives: Number(redeemed.reward_lives ?? 0),
      rewardTrophies: Number(redeemed.reward_trophies ?? 0),
      rewardXp: Number(redeemed.reward_xp ?? 0),
    };
  });
