import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { generateRewardCode } from "@/lib/reward-codes.functions";
import { Button } from "./ui/button";

const fields = [
  ["credits", "Story Mode credits"], ["lives", "Story Mode lives"],
  ["trophies", "Cosmetic shop trophies"], ["xp", "Level XP"],
] as const;

export default function GenerateCodePanel({ onClose }: { onClose: () => void }) {
  const generate = useServerFn(generateRewardCode);
  const generation = useMutation({ mutationFn: generate });
  const [rewards, setRewards] = useState({ credits: 0, lives: 0, trophies: 0, xp: 0 });
  const [result, setResult] = useState<Awaited<ReturnType<typeof generate>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
    <section role="dialog" aria-modal="true" aria-labelledby="generate-code-title" className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-accent bg-menu-background p-5 text-menu-ink shadow-2xl">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id="generate-code-title" className="font-display text-xl text-accent">Generate Code</h2>
        <Button variant="ghost" size="sm" aria-label="Close code generator" onClick={onClose} disabled={busy}>✕</Button>
      </header>
      <p className="mb-4 text-sm text-menu-muted">Choose the rewards. Leave unwanted rewards at 0. Each code can be redeemed once by any signed-in player.</p>
      <form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault(); if (busy) return;
        setBusy(true); setError(""); setCopied(false); setResult(null);
        try { setResult(await generation.mutateAsync({ data: rewards })); }
        catch (e) { setError(e instanceof Error ? e.message : "Couldn't generate a code."); }
        finally { setBusy(false); }
      }}>
        <div className="grid grid-cols-2 gap-3">{fields.map(([key, label]) => <label key={key} className="space-y-1 text-sm">
          <span>{label}</span>
          <input type="number" min="0" max="10000000000000" step="1" required disabled={busy} value={rewards[key]} onChange={(e) => setRewards((current) => ({ ...current, [key]: Number(e.target.value) }))} className="h-11 w-full rounded-md border border-accent/40 bg-black/30 px-3 text-menu-ink" />
        </label>)}</div>
        <p className="text-xs text-menu-muted">0–10,000,000,000,000 per reward. Generate as many codes as you need.</p>
        {error && <p role="alert" className="text-sm text-primary">{error}</p>}
        <Button variant="menuGold" type="submit" className="w-full" disabled={busy || !Object.values(rewards).some((v) => v > 0)}>{busy ? "Generating..." : "Generate Code"}</Button>
      </form>
      {result && <div role="status" className="mt-5 rounded-lg border border-accent/50 p-4 text-center">
        <p className="text-sm text-menu-muted">Your one-time code</p>
        <p className="my-3 select-all font-mono text-3xl tracking-[0.25em] text-accent">{result.code}</p>
        <p className="mb-3 text-sm">{fields.filter(([key]) => result[key] > 0).map(([key, label]) => `${result[key].toLocaleString()} ${label}`).join(" · ")}</p>
        <Button variant="menu" onClick={async () => { try { await navigator.clipboard.writeText(result.code); setCopied(true); } catch { setError("Select the code above to copy it manually."); } }}>{copied ? "Copied!" : "Copy Code"}</Button>
        <p className="mt-3 text-xs text-menu-muted">Save or copy this code before generating another. Creating another code won't cancel this one.</p>
      </div>}
    </section>
  </div>;
}