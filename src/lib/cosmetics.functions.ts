import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const prices = { "royal-blue": 20, green: 20, "stained-glass": 400, "black-silver-gold": 3000 } as const;
type SkinId = keyof typeof prices;

async function requirePlayer() {
  const request = getRequest();
  const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
  const auth = await authenticateRequest(request);
  const email = typeof auth?.claims["email"] === "string" ? auth.claims["email"].trim() : "";
  if (!auth || !email.includes("@")) throw new Error("Sign in to buy and equip card skins.");
  setResponseHeader("Cache-Control", "private, no-store");
  return auth;
}

export const getCardCosmetics = createServerFn({ method: "GET" }).handler(async () => {
  const auth = await requirePlayer();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [{ data: cosmetics, error: cosmeticsError }, { data: progress, error: progressError }] = await Promise.all([
    supabaseAdmin.from("player_card_skins").select("owned_skins,equipped_skin").eq("user_id", auth.userId).maybeSingle(),
    supabaseAdmin.from("player_progress").select("trophies").eq("user_id", auth.userId).maybeSingle(),
  ]);
  if (cosmeticsError || progressError) throw new Error("Couldn't load your card collection. Please try again.");
  return {
    ownedSkins: cosmetics?.owned_skins ?? ["classic"],
    equippedSkin: cosmetics?.equipped_skin ?? "classic",
    trophies: progress?.trophies ?? 0,
  };
});

export const purchaseCardSkin = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ skinId: z.enum(["royal-blue", "green", "stained-glass", "black-silver-gold"]) }).parse(input))
  .handler(async ({ data }) => {
    const auth = await requirePlayer();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("purchase_player_card_skin", {
      p_user_id: auth.userId, p_skin_id: data.skinId, p_price: prices[data.skinId],
    });
    if (error) {
      if (error.message.includes("NOT_ENOUGH_TROPHIES")) throw new Error("You don't have enough trophies for that card skin.");
      console.error("[Card cosmetics] purchase_card_skin RPC failed:", { code: error.code, message: error.message, details: error.details, hint: error.hint });
      throw new Error(`Card shop database error (${error.code ?? "unknown"}): ${error.message}`);
    }
    const purchased = result as { trophies: number; owned_skins: string[]; already_owned: boolean };
    return { trophies: purchased.trophies, ownedSkins: purchased.owned_skins, alreadyOwned: purchased.already_owned };
  });

export const equipCardSkin = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ skinId: z.enum(["classic", "royal-blue", "green", "stained-glass", "black-silver-gold"]) }).parse(input))
  .handler(async ({ data }) => {
    const auth = await requirePlayer();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("equip_player_card_skin", {
      p_user_id: auth.userId, p_skin_id: data.skinId,
    });
    if (error) {
      if (error.message.includes("SKIN_NOT_OWNED")) throw new Error("You need to buy that card skin first.");
      throw new Error("Couldn't equip that card skin. Please try again.");
    }
    return { equippedSkin: String(result) };
  });
