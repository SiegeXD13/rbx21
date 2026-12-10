import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPlayerProgress, savePlayerProgress } from "../lib/progress.functions";
import { ArrowLeft, Lock, MapPin, Trophy, Coins, Shuffle } from "lucide-react";
import { Button } from "./ui/button";
import TwentyOne from "./TwentyOne";
import type { Difficulty } from "../lib/twentyone";

type Mission = { name: string; difficulty: "easy" | "medium" | "hard" | "elite"; x: number; y: number; boss?: boolean; mainQuest?: boolean };
type City = { name: string; region: string; tier: string; missions: Mission[] };
const baseCities: City[] = [
  { name: "Manhattan", region: "NEW YORK · USA", tier: "STARTER DISTRICT", missions: [
    { name: "The Velvet Ace", difficulty: "easy", x: 22, y: 30 }, { name: "Crown Street Casino", difficulty: "easy", x: 49, y: 19 },
    { name: "The Gilded Room", difficulty: "medium", x: 72, y: 38 }, { name: "Midnight Club", difficulty: "medium", x: 35, y: 66 },
    { name: "Empire Casino", difficulty: "hard", x: 76, y: 75 }, { name: "The Manhattan House", difficulty: "elite", x: 53, y: 49, boss: true },
  ] },
  { name: "Brooklyn", region: "NEW YORK · USA", tier: "STARTER DISTRICT", missions: [
    { name: "Harbor Lights", difficulty: "easy", x: 20, y: 28 }, { name: "Red Hook Casino", difficulty: "easy", x: 48, y: 17 },
    { name: "The Borough Room", difficulty: "medium", x: 76, y: 31 }, { name: "Kingsway Club", difficulty: "medium", x: 33, y: 69 },
    { name: "Atlantic House", difficulty: "hard", x: 72, y: 75 }, { name: "The Brooklyn Crown", difficulty: "elite", x: 52, y: 48, boss: true },
  ] },
  { name: "Las Vegas", region: "NEVADA · USA", tier: "THE NEON STRIP", missions: [
    { name: "Lucky 7", difficulty: "medium", x: 20, y: 25 }, { name: "The Mirage Room", difficulty: "medium", x: 49, y: 18 },
    { name: "Diamond Palace", difficulty: "hard", x: 76, y: 34 }, { name: "Neon Royale", difficulty: "hard", x: 31, y: 70 },
    { name: "High Roller", difficulty: "hard", x: 74, y: 74 }, { name: "The Vegas Syndicate", difficulty: "elite", x: 52, y: 48, boss: true },
  ] },
  { name: "London", region: "UNITED KINGDOM", tier: "INTERNATIONAL", missions: [
    { name: "The Old Crown", difficulty: "medium", x: 20, y: 25 }, { name: "Thames Club", difficulty: "hard", x: 49, y: 18 },
    { name: "Mayfair Rooms", difficulty: "hard", x: 76, y: 34 }, { name: "East End House", difficulty: "hard", x: 31, y: 70 },
    { name: "Kingsbridge Casino", difficulty: "hard", x: 74, y: 74 }, { name: "The London Circle", difficulty: "elite", x: 52, y: 48, boss: true },
  ] },
  { name: "Tokyo", region: "JAPAN", tier: "INTERNATIONAL", missions: [
    { name: "Neon Garden", difficulty: "hard", x: 20, y: 25 }, { name: "Shinjuku Ace", difficulty: "hard", x: 49, y: 18 },
    { name: "Silver Lantern", difficulty: "hard", x: 76, y: 34 }, { name: "Koi Club", difficulty: "hard", x: 31, y: 70 },
    { name: "Emperor's Table", difficulty: "hard", x: 74, y: 74 }, { name: "The Tokyo House", difficulty: "elite", x: 52, y: 48, boss: true },
  ] },
  { name: "Dubai", region: "UNITED ARAB EMIRATES", tier: "ELITE DISTRICT", missions: [
    { name: "Golden Dunes", difficulty: "hard", x: 20, y: 25 }, { name: "The Marina Vault", difficulty: "hard", x: 49, y: 18 },
    { name: "Skyline Palace", difficulty: "hard", x: 76, y: 34 }, { name: "Desert Crown", difficulty: "hard", x: 31, y: 70 },
    { name: "The Pearl Room", difficulty: "hard", x: 74, y: 74 }, { name: "The Dubai Throne", difficulty: "elite", x: 52, y: 48, boss: true },
  ] },
];
const sideMissionNames = [
"The Copper Lantern","Eastside Exchange","The Lucky Foundry","Ash & Ivory","The Blue Parlor","Station House",
"The Brass Key","Riverside Social","The Hidden Ace","Northstar Club","The Old Arcade","The Silver Fox",
"The Red Ledger","Garden District Room","The Clockwork Club","The Grand Terrace","The Night Market","The Glasshouse",
"The Painted Door","The Fortune Hall","The Black Orchid","The Marble Lounge","The Lantern Room","The King's Passage",
"The Golden Ticket","The Quiet Corner","The High Street Club","The Velvet Door","The Harbour Exchange","The Lucky Bridge",
"The Iron Gate","The Starlight Room","The Crescent Club","The Old Mill","The Crown & Clover","The Sapphire Lounge",
"The Secret Gallery","The West End Room","The Fortune Foundry","The Moonlight Club","The Royal Arcade","The Diamond Door",
"The Riverside Vault","The Grand Junction","The Midnight Exchange","The Scarlet Room","The Gilded Station","The Hidden Palace",
"The North Quarter","The Emerald Table","The Brass Ballroom","The Last Stop","The Golden Gallery","The District House"
];
const cities: City[] = baseCities.map((base) => ({
  ...base,
  missions: [
    ...sideMissionNames.slice(0, 15).map((name, index) => ({
      name,
      difficulty: (index % 2 === 0 ? "easy" : "medium") as Mission["difficulty"],
      x: [10, 30, 50, 70, 90][index % 5]!,
      y: [13, 43, 73][Math.floor(index / 5)]!,
    })),
    ...base.missions.slice(0, 4).map((mission, index) => ({
      ...mission,
      difficulty: "hard" as const,
      mainQuest: true,
      x: [50, 50, 22, 78][index]!,
      y: [28, 57, 88, 88][index]!,
    })),
    { ...base.missions[5]!, difficulty: "elite" as const, x: 50, y: 97, boss: true },
  ],
}));
const rewards = { easy: { xp: 50, trophies: 5, min: 10 }, medium: { xp: 100, trophies: 10, min: 50 }, hard: { xp: 200, trophies: 20, min: 150 }, elite: { xp: 500, trophies: 50, min: 300 } };
const xpThreshold = (level: number) => {
  const milestones = [[1,0],[2,150],[5,1000],[10,3000],[20,8000],[30,15000],[40,23000],[50,32000]] as const;
  const next = milestones.findIndex(([target]) => target >= level);
  if (next <= 0) return 0;
  const [lowLevel, lowXp] = milestones[next - 1]!;
  const [highLevel, highXp] = milestones[next]!;
  return Math.round(lowXp + (highXp - lowXp) * (level - lowLevel) / (highLevel - lowLevel));
};
const levelForXp = (total: number) => { let level = 1; for (let candidate = 2; candidate <= 50; candidate++) if (total >= xpThreshold(candidate)) level = candidate; else break; return level; };
const colors = { easy: "#42d477", medium: "#f1c84b", hard: "#ed514b", elite: "#a77aff" };
const loadNumber = (key: string, fallback: number) => { try { const n = Number(localStorage.getItem(key)); return Number.isFinite(n) && n >= 0 ? n : fallback; } catch { return fallback; } };

export default function StoryMode({ onBack, isSignedIn }: { onBack: () => void; isSignedIn: boolean }) {
  const loadProgress = useServerFn(getPlayerProgress);
  const saveProgress = useServerFn(savePlayerProgress);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [cityIndex, setCityIndex] = useState(0);
  const [screen, setScreen] = useState<"cities" | "map" | "briefing" | "match" | "runOver">("cities");
  const [runStats, setRunStats] = useState({ miniWon: 0, miniLost: 0, casinoWon: 0, casinoLost: 0, bossWon: 0, bossLost: 0, chipsWon: 0 });
  const [runEndReason, setRunEndReason] = useState<"lives" | "credits">("lives");
  const [restartConfirm, setRestartConfirm] = useState(false);
  const [mission, setMission] = useState<Mission | null>(null);
  const [matchDifficulty, setMatchDifficulty] = useState<Difficulty>("easy");
  const [bet, setBet] = useState(10);
  const [chips, setChips] = useState(() => {
    const saved = loadNumber("story-chips", 500);
    if (saved > 0) return saved;
    try { localStorage.setItem("story-chips", "500"); localStorage.setItem("story-lives", "3"); localStorage.setItem("story-xp", "0"); localStorage.setItem("story-trophies", "0"); localStorage.setItem("story-completed", "[]"); } catch {}
    return 500;
  });
  const [lives, setLives] = useState(() => loadNumber("story-chips", 500) > 0 ? loadNumber("story-lives", 3) : 3);
  const [lifePurchases, setLifePurchases] = useState(() => loadNumber("story-life-purchases", 0));
  const [xp, setXp] = useState(() => loadNumber("story-chips", 500) > 0 ? loadNumber("story-xp", 0) : 0);
  const [trophies, setTrophies] = useState(() => loadNumber("story-chips", 500) > 0 ? loadNumber("story-trophies", 0) : 0);
  const [completed, setCompleted] = useState<string[]>(() => { if (loadNumber("story-chips", 500) <= 0) return []; try { return JSON.parse(localStorage.getItem("story-completed") || "[]"); } catch { return []; } });
  useEffect(() => {
    let cancelled = false;
    if (!isSignedIn) { setXp(0); setTrophies(0); setProgressLoaded(true); return; }
    setProgressLoaded(false);
    void loadProgress().then((progress) => {
      if (cancelled) return;
      setXp(progress.xp); setTrophies(progress.trophies); setChips(progress.chips); setLives(progress.lives);
      setCompleted(progress.completed); setCityIndex(Math.min(progress.cityIndex, cities.length - 1));
      try {
        localStorage.setItem("story-chips", String(progress.chips)); localStorage.setItem("story-lives", String(progress.lives));
        localStorage.setItem("story-xp", String(progress.xp)); localStorage.setItem("story-trophies", String(progress.trophies));
        localStorage.setItem("story-completed", JSON.stringify(progress.completed));
      } catch {}
      setProgressLoaded(true);
    }).catch((error) => { if (!cancelled) console.error("Could not load saved player progress:", error); });
    return () => { cancelled = true; };
  }, [isSignedIn, loadProgress]);
  useEffect(() => {
    if (!isSignedIn || !progressLoaded) return;
    const timer = window.setTimeout(() => {
      void saveProgress({ data: { xp, trophies, chips, lives, completed, cityIndex } }).catch((error) => console.error("Could not save player progress:", error));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [isSignedIn, progressLoaded, xp, trophies, chips, lives, completed, cityIndex, saveProgress]);
  const city = cities[cityIndex]!;
  const level = isSignedIn ? levelForXp(xp) : 1;
  const difficulty = mission?.difficulty ?? "easy";
  const reward = rewards[difficulty];
  const missionKey = (m: Mission) => city.name + ":" + m.name;
  const unlocked = (index: number) => index === 0 || completed.includes(cities[index - 1]!.name + ":" + cities[index - 1]!.missions.find((m) => m.boss)!.name);
  const save = (key: string, value: number) => { try { localStorage.setItem(key, String(value)); } catch {} };
  const lifePrice = Math.min(Number.MAX_SAFE_INTEGER, 2_000_000 * 2 ** lifePurchases);
  const buyLife = () => { if (chips < lifePrice) return; const nextChips = chips - lifePrice; if (nextChips === 0) { endRun("credits"); return; } const nextLives = lives + 1; const nextPurchases = lifePurchases + 1; setChips(nextChips); setLives(nextLives); setLifePurchases(nextPurchases); save("story-chips", nextChips); save("story-lives", nextLives); save("story-life-purchases", nextPurchases); };
  const resetRun = () => { setRunStats({ miniWon: 0, miniLost: 0, casinoWon: 0, casinoLost: 0, bossWon: 0, bossLost: 0, chipsWon: 0 }); setChips(500); setLives(3); setLifePurchases(0); setCompleted([]); setCityIndex(0); setMission(null); save("story-chips", 500); save("story-lives", 3); save("story-life-purchases", 0); try { localStorage.setItem("story-completed", "[]"); } catch {} setRestartConfirm(false); setScreen("cities"); };
  const endRun = (reason: "lives" | "credits") => { setRunEndReason(reason); setScreen("runOver"); };
  const missionStatKey = (m: Mission | null) => m?.boss ? "boss" : m?.mainQuest ? "casino" : "mini";
  const normalMissions = city.missions.filter((m) => !m.mainQuest && !m.boss);
  const mainCasinos = city.missions.filter((m) => m.mainQuest);
  const completedNormalCount = normalMissions.filter((m) => completed.includes(missionKey(m))).length;
  const completedCasinoCount = mainCasinos.filter((m) => completed.includes(missionKey(m))).length;
  const allLevelsCleared = completedNormalCount === 15 && completedCasinoCount === 4;
  const canPlayMission = (m: Mission) => {
    if (m.boss) return allLevelsCleared;
    if (m.mainQuest) {
      const casinoIndex = mainCasinos.findIndex((casino) => casino.name === m.name);
      return completedNormalCount >= Math.min((casinoIndex + 1) * 5, 15) &&
        (casinoIndex === 0 || completed.includes(missionKey(mainCasinos[casinoIndex - 1]!)));
    }
    const missionIndex = normalMissions.findIndex((normal) => normal.name === m.name);
    const batch = Math.floor(missionIndex / 5);
    if (batch === 0) return true;
    return completedCasinoCount >= batch &&
      completed.includes(missionKey(mainCasinos[batch - 1]!));
  };
  const begin = (m: Mission) => {
    if (!canPlayMission(m)) return;
    setMission(m);
    setMatchDifficulty(m.difficulty === "easy" ? "easy" : m.difficulty === "medium" ? "medium" : "hard");
    setBet(Math.max(rewards[m.difficulty].min, Math.min(chips, rewards[m.difficulty].min * 2)));
    setScreen("briefing");
  };
  const startRandom = () => {
    const d = (["easy", "medium", "hard"] as const)[Math.floor(Math.random() * 3)] ?? "easy";
    setMission({ name: "Street Match", difficulty: d, x: 50, y: 50 }); setMatchDifficulty(d); setBet(Math.max(rewards[d].min, Math.min(chips, rewards[d].min * 2))); setScreen("briefing");
  };
  const finishMatch = (won: boolean) => {
    const current = mission;
    const payout = won ? bet * 2 : 0;
    const kind = missionStatKey(current);
    const nextStats = { ...runStats, chipsWon: runStats.chipsWon + (won ? payout : 0),
      ...(kind === "boss" ? (won ? { bossWon: runStats.bossWon + 1 } : { bossLost: runStats.bossLost + 1 }) :
        kind === "casino" ? (won ? { casinoWon: runStats.casinoWon + 1 } : { casinoLost: runStats.casinoLost + 1 }) :
        (won ? { miniWon: runStats.miniWon + 1 } : { miniLost: runStats.miniLost + 1 })) };
    setRunStats(nextStats);
    const nextChips = Math.max(0, chips + (won ? bet : -bet));
    if (nextChips === 0) { endRun("credits"); return; }
    setChips(nextChips); save("story-chips", nextChips);
    if (!won) {
      const nextLives = Math.max(0, lives - 1);
      if (nextLives === 0) { endRun("lives"); return; }
      setLives(nextLives); save("story-lives", nextLives);
    }
    if (won && current) {
      const key = missionKey(current);
      const nextCompleted = current.name === "Street Match" ? completed : Array.from(new Set([...completed, key]));
      setCompleted(nextCompleted); try { localStorage.setItem("story-completed", JSON.stringify(nextCompleted)); } catch {}
      const nextXp = isSignedIn ? xp + rewards[current.difficulty].xp : xp; const nextTrophies = isSignedIn ? trophies + rewards[current.difficulty].trophies : trophies;
      setXp(nextXp); setTrophies(nextTrophies); save("story-xp", nextXp); save("story-trophies", nextTrophies);
    }
    setScreen("map");
    window.alert(won ? `You won! Your opponent matched your ${bet.toLocaleString()} chip bet. You collected ${payout.toLocaleString()} chips.${isSignedIn ? " XP and trophies awarded!" : " Sign in to earn XP and trophies."}` : `You lost the match and your ${bet.toLocaleString()} chip bet. Better luck next time.`);
  };
  const forfeitStoryMatch = () => {
    const remaining = Math.max(0, chips - bet);
    const kind = missionStatKey(mission);
    setRunStats((stats) => ({ ...stats,
      ...(kind === "boss" ? { bossLost: stats.bossLost + 1 } :
        kind === "casino" ? { casinoLost: stats.casinoLost + 1 } : { miniLost: stats.miniLost + 1 })
    }));
    if (remaining === 0) { endRun("credits"); return; }
    setChips(remaining);
    save("story-chips", remaining);
    setScreen("map");
    window.alert(`You left the match and lost your ${bet.toLocaleString()} credit bet. ${remaining.toLocaleString()} credits remain.`);
  };
  if (screen === "match") return <TwentyOne difficulty={matchDifficulty} onMenu={() => setScreen("map")} onStoryResult={finishMatch} onStoryForfeit={forfeitStoryMatch} />;
  if (screen === "runOver") return <main className="ending-cinematic fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black px-4 py-8 text-[#eadfc5]" role="dialog" aria-modal="true" aria-label="Story Mode run complete">
    <div className="ending-flicker pointer-events-none absolute inset-0" aria-hidden="true" />
    <section className="ending-title relative z-10 my-auto w-full max-w-2xl text-center">
      <div className="ending-title-main mb-3">You lost everything</div>
      <p className="mb-6 text-sm uppercase tracking-[.25em] text-[#c7b995]">{runEndReason === "lives" ? "You ran out of lives" : "You ran out of credits"} · STORY MODE RUN ENDED</p>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#8b7548]/60 bg-[#11130f]/90 p-4 text-left sm:grid-cols-3">
        {[
          ["Mini missions won", runStats.miniWon], ["Mini missions lost", runStats.miniLost],
          ["Casinos won", runStats.casinoWon], ["Casinos lost", runStats.casinoLost],
          ["Bosses defeated", runStats.bossWon], ["Bosses lost", runStats.bossLost],
          ["Total chips collected", runStats.chipsWon.toLocaleString()],
        ].map(([label, value]) => <div key={label} className="rounded-lg bg-white/5 p-3"><div className="text-xl font-bold text-[#e8c77f]">{value}</div><div className="mt-1 text-[10px] uppercase tracking-wider text-[#b9ad91]">{label}</div></div>)}
      </div>
      <p className="mt-4 text-xs text-[#b9ad91]">Your next run starts fresh with 500 credits and 3 lives.</p>
      <Button variant="menuGold" className="mt-5 w-full" onClick={resetRun}>START A NEW RUN</Button>
    </section>
  </main>;
  return <main className={"story-mode min-h-dvh bg-[#11130f] text-[#eadfc5] " + (screen === "map" ? "p-0" : "px-3 py-5 sm:px-6")}>
    <div className={screen === "map" ? "w-full" : "mx-auto max-w-6xl"}>
      {!isSignedIn && <div className="mx-3 mb-3 rounded-lg border border-[#a58a55]/60 bg-[#191c15] px-4 py-3 text-center text-xs text-[#e2c78e]">Sign in with your email or Google account to earn XP and trophies and save your Story Mode progress.</div>}
      {isSignedIn && !progressLoaded && <div className="px-4 py-8 text-center text-sm text-[#e2c78e]">Loading your saved progress…</div>}
      <header className={"flex flex-wrap items-center justify-between gap-3 border-b border-[#8b7548]/50 " + (screen === "map" ? "mb-2 px-3 pb-2 pt-3" : "mb-5 pb-4")}>
        <div className="flex items-center gap-3"><Button variant="ghost" onClick={screen === "cities" ? onBack : () => setScreen(screen === "briefing" ? "map" : "cities")}><ArrowLeft /> Back</Button><div><div className="text-xs tracking-[.3em] text-[#c2a66b]">TWENTY ONE · STORY MODE</div><h1 className="text-2xl tracking-widest text-[#e9c77f] sm:text-3xl">{screen === "cities" ? "CHOOSE YOUR CITY" : city.name.toUpperCase()}</h1></div></div>
        <div className="flex gap-3 text-sm"><span className="flex items-center gap-1"><Coins size={16} className="text-yellow-400"/> {chips.toLocaleString()}</span><span className="flex items-center gap-1 text-red-300">♥ {lives}</span><span className="flex items-center gap-1"><Trophy size={16} className="text-amber-300"/> {trophies}</span><span>LVL {level}</span></div>
      </header>
      {screen === "cities" ? <><div className="mb-4 flex justify-end"><Button variant="menuGold" onClick={() => setRestartConfirm(true)}>RESTART RUN</Button></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cities.map((c, i) => <button key={c.name} disabled={!unlocked(i)} onClick={() => { setCityIndex(i); setScreen("map"); }} className="group relative overflow-hidden rounded-xl border border-[#9a7a43]/60 bg-gradient-to-br from-[#4b4937] via-[#24291f] to-[#11140f] p-5 text-left shadow-[0_12px_28px_#0009] transition hover:-translate-y-1 hover:border-[#e6c27b] disabled:opacity-45"><div className="absolute inset-0 opacity-30" style={{backgroundImage:"repeating-linear-gradient(35deg,transparent 0 18px,#d2b77818 19px 21px),repeating-linear-gradient(125deg,transparent 0 30px,#0008 31px 35px)"}}/><div className="relative"><div className="mb-8 flex justify-between"><MapPin className="text-[#d5b36c]"/>{unlocked(i) ? <span className="text-xs tracking-widest text-[#cbb27d]">{c.tier}</span> : <Lock/>}</div><h2 className="text-2xl tracking-widest">{c.name}</h2><p className="mt-1 text-xs tracking-[.2em] text-[#b8a77e]">{c.region}</p><p className="mt-5 text-sm text-[#d3c7aa]">{unlocked(i) ? "20 levels · 15 mini missions, 4 casinos, 1 boss" : "Defeat the previous city's boss to unlock"}</p></div></button>)}</div>{restartConfirm && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="restart-run-title" className="w-full max-w-md rounded-xl border border-[#b99a5c] bg-[#171411] p-6 text-center shadow-2xl"><h2 id="restart-run-title" className="mb-3 text-xl tracking-widest text-[#e8c77f]">RESTART RUN?</h2><p className="mb-6 text-sm text-[#eadfc5]">Are you sure you want to restart your run? Your mission progress, lives and chips will reset. Your trophies and level will be kept.</p><div className="flex gap-3"><Button variant="ghost" className="flex-1" onClick={() => setRestartConfirm(false)}>NO</Button><Button variant="menuGold" className="flex-1" onClick={resetRun}>YES</Button></div></section></div>}</> :
      screen === "map" ? <><div className="mb-1 px-3 text-xs tracking-[.2em] text-[#b7a77e]">SELECT A CIRCLED MISSION · FULL CITY MAP</div>
        <div className="relative h-[calc(100dvh-112px)] min-h-[320px] w-full overflow-hidden rounded-none border-0 bg-[#333b31] shadow-none">
          <div className="relative h-full w-full overflow-hidden" style={{background:"linear-gradient(28deg,#354438,#52604a 45%,#344235)"}}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 720" preserveAspectRatio="none"><defs><pattern id="blocks" width="24" height="18" patternUnits="userSpaceOnUse"><path d="M2 2h20v14H2z" fill="#85836a" stroke="#262c24" strokeWidth=".8"/><path d="M4 4h16v10H4z" fill="#a49b79" opacity=".6"/></pattern></defs><path d="M-50 150L1050 510M150 -30L520 760M740 -30L370 760M-20 560L1020 120" stroke="#b6ae8b" strokeWidth="62"/><path d="M-50 150L1050 510M150 -30L520 760M740 -30L370 760M-20 560L1020 120" stroke="#4a5146" strokeWidth="48" strokeDasharray="3 18"/><path d="M0 0H1000V720H0z" fill="url(#blocks)" opacity=".72"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#253f48" strokeWidth="54"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#64818a" strokeWidth="37"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#b5c3b4" strokeWidth="2" strokeDasharray="12 12"/></svg>
            
            {city.missions.map((m,i)=>{const done=completed.includes(missionKey(m));const available=canPlayMission(m);return <button key={m.name} disabled={!available} onClick={()=>begin(m)} className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition hover:scale-110" style={{left:`${m.x}%`,top:`${m.y}%`}}><span className={"relative flex items-center justify-center rounded-full border-[3px] text-sm font-black transition-all " + (m.boss ? "h-16 w-16 shadow-[0_0_0_7px_#a77aff55,0_0_28px_#a77aff]" : m.mainQuest ? "h-14 w-14 shadow-[0_0_0_6px_#e8c77f66,0_0_20px_#e8c77f]" : "h-11 w-11 shadow-[0_0_0_4px_#10140dbb,0_5px_14px_#000]")} style={{borderColor:colors[m.difficulty],background:done?"#33452f":m.mainQuest?"linear-gradient(145deg,#514326,#171a14)":"#181a16",color:colors[m.difficulty],outline:m.mainQuest?"2px solid #f4d58c":undefined,outlineOffset:m.mainQuest?"3px":undefined}}>{done?"✓":!available?"🔒":m.boss?"♛":m.mainQuest?"★":"•"}</span><span className="rounded bg-[#10130fe8] px-2 py-1 text-[10px] font-bold tracking-wide text-[#f1dfb8] shadow-lg">{m.boss?(available?"BOSS CASINO":"BOSS CASINO · CLEAR "+(normalMissions.length+mainCasinos.length)+" FIRST"):m.mainQuest?(available?m.name:m.name+" · CLEAR "+Math.min((mainCasinos.findIndex(q=>q.name===m.name)+1)*5,normalMissions.length)+" FIRST"):!available?m.name+" · LOCKED":m.name}</span></button>})}
            <div className="absolute bottom-5 left-5 z-20 rounded-lg border border-[#c0a66d]/50 bg-[#10140fe8] p-3 text-xs shadow-xl"><div className="mb-2 tracking-widest text-[#e2c78e]">MISSION KEY</div>{(["easy","medium","hard"] as const).map((k)=><div key={k} className="mb-1 flex items-center gap-2 capitalize"><span className="h-3 w-3 rounded-full border-2" style={{borderColor:colors[k]}}/>{k}</div>)}<div className="mt-1 flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2" style={{borderColor:colors.elite}}/>Boss casino</div></div>
          </div>
        </div><div className="mt-4 grid gap-3 px-3 pb-4 sm:grid-cols-2"><div className="rounded-xl border border-[#a58a55]/70 bg-[#191c15] p-4 shadow-lg"><div className="mb-1 flex items-center justify-between"><strong className="tracking-widest text-[#e8c77f]">CITY SHOP</strong><span className="text-sm text-red-300">♥ {lives} lives</span></div><p className="mb-3 text-xs text-[#b9ad91]">Buy an extra life. The first costs 2,000,000 credits, and each purchase doubles the next price.</p><Button variant="menuGold" className="w-full" disabled={chips < lifePrice} onClick={buyLife}>＋ 1 LIFE · {lifePrice.toLocaleString()} CREDITS</Button></div><div className="flex flex-col justify-center gap-3 rounded-xl border border-[#88764d]/50 bg-[#191c15] p-4"><p className="text-sm text-[#b9ad91]">{completedNormalCount}/15 mini missions · {completedCasinoCount}/4 main casinos · {allLevelsCleared?"Boss unlocked":"Complete 5 mini missions for each casino, then defeat the final casino to unlock the boss"}</p><Button variant="menuGold" onClick={startRandom}><Shuffle size={16}/> Random building match</Button></div></div>
      </> :
      <section className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-[#a58a55] bg-gradient-to-br from-[#393629] to-[#131510] shadow-[0_20px_60px_#000c]"><div className="relative border-b border-[#8c754b] bg-[radial-gradient(ellipse_at_50%_20%,#9a7445,#302b22_50%,#11130f)] p-8 text-center"><div className="text-xs tracking-[.4em] text-[#e5c783]">MISSION BRIEFING</div><h2 className="mt-3 text-3xl tracking-widest text-[#f2d89e]">{mission?.name}</h2><p className="mt-2 text-sm text-[#d4c4a0]">{city.name} · {mission?.boss?"BOSS CASINO":"CASINO CHALLENGE"}</p><div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#171811] to-transparent"/></div><div className="space-y-5 p-6"><div className="flex justify-between text-sm"><span>DIFFICULTY</span><strong style={{color:colors[difficulty]}}>{difficulty.toUpperCase()}</strong></div><div className="grid grid-cols-3 gap-2 text-center"><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.xp}</div><div className="text-[10px] text-[#b8aa8a]">XP</div></div><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.trophies}</div><div className="text-[10px] text-[#b8aa8a]">TROPHIES</div></div><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.min}</div><div className="text-[10px] text-[#b8aa8a]">MIN BET</div></div></div><div><div className="mb-2 flex justify-between text-sm"><label htmlFor="story-bet">YOUR BET</label><strong className="text-yellow-300">{bet.toLocaleString()} chips</strong></div><input id="story-bet" type="range" min={Math.min(reward.min,chips)} max={Math.max(Math.min(reward.min,chips),chips)} step={Math.max(1,Math.floor(Math.max(chips,1)/100))} value={Math.min(bet,chips)} onChange={e=>setBet(Number(e.target.value))} disabled={chips<reward.min} className="w-full accent-yellow-400"/><div className="mt-1 flex justify-between text-xs text-[#b9ad91]"><span>Opponent matches your bet</span><span>Potential return: {(bet*2).toLocaleString()}</span></div></div>{chips<reward.min&&<p className="text-sm text-red-300">You need {reward.min} chips to enter. Try an easier match to build your balance.</p>}<Button variant="menuGold" className="w-full" disabled={chips<reward.min||bet<reward.min||bet>chips} onClick={()=>setScreen("match")}>START MATCH · BET {bet.toLocaleString()}</Button></div></section>}
    </div></main>;
}
