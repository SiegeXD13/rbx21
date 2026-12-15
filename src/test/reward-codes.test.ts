import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { CODE_OWNER_ID, hashRewardCode, randomRewardCode, rewardSchema } from "../lib/reward-codes";

const mocks = vi.hoisted(() => ({
  userId: "", allowed: true, auth: true,
  role: vi.fn(), insert: vi.fn(), rpc: vi.fn(), from: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (validator: typeof validate) => { validate = validator; return chain; },
      handler: (handler: (arg: unknown) => unknown) => (input?: { data: unknown }) => handler({
        data: validate(input?.data), context: { userId: mocks.userId, supabase: { rpc: mocks.role } },
      }),
    };
    return chain;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => new Request("https://game.example"), setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/auth-factory.server", () => ({ authenticateRequest: async () => mocks.auth ? { userId: mocks.userId, claims: {} } : null }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from, rpc: mocks.rpc } }));

import { generateRewardCode, getCodeAdminAccess } from "../lib/reward-codes.functions";
import { redeemRecoveryCode } from "../lib/recovery.functions";

beforeEach(() => {
  vi.clearAllMocks(); vi.stubGlobal("crypto", webcrypto);
  mocks.userId = CODE_OWNER_ID; mocks.auth = true;
  mocks.role.mockResolvedValue({ data: true, error: null });
  mocks.insert.mockResolvedValue({ error: null });
  mocks.from.mockReturnValue({ insert: mocks.insert });
});

describe("owner reward codes", () => {
  it("always generates exactly five readable characters", () => {
    for (let i = 0; i < 100; i++) expect(randomRewardCode()).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
  });
  it("requires at least one positive integer reward", () => {
    expect(rewardSchema.safeParse({ credits: 0, lives: 0, trophies: 0, xp: 0 }).success).toBe(false);
    for (const key of ["credits", "lives", "trophies", "xp"]) {
      const rewards = { credits: 0, lives: 0, trophies: 0, xp: 0, [key]: 1 };
      expect(rewardSchema.safeParse(rewards).success).toBe(true);
      expect(rewardSchema.safeParse({ ...rewards, [key]: -1 }).success).toBe(false);
      expect(rewardSchema.safeParse({ ...rewards, [key]: 1.5 }).success).toBe(false);
    }
  });
  it("normalizes lowercase and spaces before matching", async () => {
    expect(await hashRewardCode(" aB 2Cd ")).toBe(await hashRewardCode("AB2CD"));
  });
  it("stores the chosen rewards privately and supports repeated generation", async () => {
    const rewards = { credits: 12, lives: 3, trophies: 45, xp: 67 };
    for (let i = 0; i < 2; i++) {
      const result = await generateRewardCode({ data: rewards });
      expect(result).toEqual({ code: expect.stringMatching(/^[A-HJ-NP-Z2-9]{5}$/), ...rewards });
      expect(mocks.insert).toHaveBeenLastCalledWith({ ...rewards, code_hash: await hashRewardCode(result.code), created_by: CODE_OWNER_ID });
    }
    expect(mocks.insert).toHaveBeenCalledTimes(2);
  });
  it("retries a code collision without overwriting a previous code", async () => {
    mocks.insert.mockResolvedValueOnce({ error: { code: "23505" } });
    await generateRewardCode({ data: { credits: 1, lives: 0, trophies: 0, xp: 0 } });
    expect(mocks.insert).toHaveBeenCalledTimes(2);
  });
  it("rejects any other account even with an admin role", async () => {
    mocks.userId = "another-player";
    expect(await getCodeAdminAccess()).toBe(false);
    await expect(generateRewardCode({ data: { credits: 1, lives: 0, trophies: 0, xp: 0 } })).rejects.toThrow("Only the game owner");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("rejects the owner if their protected role is missing", async () => {
    mocks.role.mockResolvedValue({ data: false, error: null });
    await expect(generateRewardCode({ data: { credits: 1, lives: 0, trophies: 0, xp: 0 } })).rejects.toThrow("Only the game owner");
    expect(mocks.from).not.toHaveBeenCalled();
  });
});

describe("redemption", () => {
  it("returns all four saved balances and rewards to any signed-in account", async () => {
    mocks.userId = "another-player";
    mocks.rpc.mockResolvedValue({ data: { chips: 512, lives: 6, trophies: 45, xp: 67, reward_chips: 12, reward_lives: 3, reward_trophies: 45, reward_xp: 67 }, error: null });
    expect(await redeemRecoveryCode({ data: { code: "ab2cd" } })).toEqual({ chips: 512, lives: 6, trophies: 45, xp: 67, rewardChips: 12, rewardLives: 3, rewardTrophies: 45, rewardXp: 67 });
    expect(mocks.rpc).toHaveBeenCalledWith("redeem_reward_code", { p_user_id: "another-player", p_code_hash: await hashRewardCode("AB2CD") });
  });
  it("rejects an already redeemed code without falling back or returning rewards", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "CODE_ALREADY_REDEEMED" } });
    await expect(redeemRecoveryCode({ data: { code: "AB2CD" } })).rejects.toThrow("already been used");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  it("rejects signed-out redemption before accessing code storage", async () => {
    mocks.auth = false;
    await expect(redeemRecoveryCode({ data: { code: "AB2CD" } })).rejects.toThrow("Sign in");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});