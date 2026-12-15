import { z } from "zod";

export const CODE_OWNER_ID = "dc468345-4cae-4ec7-9c9f-d28806cdf39a";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const rewardSchema = z.object({
  credits: z.number().int().min(0).max(10000000000000),
  lives: z.number().int().min(0).max(10000000000000),
  trophies: z.number().int().min(0).max(10000000000000),
  xp: z.number().int().min(0).max(10000000000000),
}).refine((r) => r.credits + r.lives + r.trophies + r.xp > 0, "Choose at least one reward.");

export function randomRewardCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export async function hashRewardCode(code: string) {
  const normalized = code.toUpperCase().replace(/\s/g, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}