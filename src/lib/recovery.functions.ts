import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export const redeemRecoveryCode = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ code: z.string().trim().min(1).max(40) }).parse(input))
  .handler(async ({ data }) => {
    const request = getRequest();
    const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
    const auth = await authenticateRequest(request);
    const email = typeof auth?.claims["email"] === "string" ? auth.claims["email"].trim() : "";
    if (!auth || !email.includes("@")) throw new Error("Sign in with Google before redeeming a code.");
    setResponseHeader("Cache-Control", "private, no-store");
    const normalized = data.code.toUpperCase().replace(/\s/g, "");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
    const codeHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("redeem_recovery_code", { p_user_id: auth.userId, p_code_hash: codeHash });
    if (error) {
      if (error.message.includes("CODE_ALREADY_REDEEMED")) throw new Error("This code has already been used.");
      if (error.message.includes("INVALID_RECOVERY_CODE")) throw new Error("That code is not valid.");
      throw new Error("Could not redeem the code. Please try again.");
    }
    const redeemed = (result ?? {}) as { chips?: number; lives?: number; trophies?: number; reward_chips?: number; reward_lives?: number; reward_trophies?: number };
    return {
      chips: Number(redeemed.chips ?? 0),
      lives: Number(redeemed.lives ?? 0),
      trophies: Number(redeemed.trophies ?? 0),
      rewardChips: Number(redeemed.reward_chips ?? 0),
      rewardLives: Number(redeemed.reward_lives ?? 0),
      rewardTrophies: Number(redeemed.reward_trophies ?? 0),
    };
  });
