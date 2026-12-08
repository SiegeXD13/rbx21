import { useEffect, useRef, useState } from "react";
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
    ...sideMissionNames.slice(0, 50).map((name, index) => ({
      name,
      difficulty: (index % 2 === 0 ? "easy" : "medium") as Mission["difficulty"],
      x: 5 + (index % 10) * 10,
      y: 7 + Math.floor(index / 10) * 17,
    })),
    ...base.missions.slice(0, 4).map((mission, index) => ({
      ...mission,
      difficulty: "hard" as const,
      mainQuest: true,
      x: 15 + index * 23,
      y: 88,
    })),
    { ...base.missions[5]!, difficulty: "elite" as const, x: 50, y: 97, boss: true },
  ],
}));
const rewards = { easy: { xp: 100, trophies: 10, min: 10 }, medium: { xp: 250, trophies: 25, min: 50 }, hard: { xp: 500, trophies: 50, min: 150 }, elite: { xp: 1000, trophies: 100, min: 300 } };
const colors = { easy: "#42d477", medium: "#f1c84b", hard: "#ed514b", elite: "#a77aff" };
const loadNumber = (key: string, fallback: number) => { try { const n = Number(localStorage.getItem(key)); return Number.isFinite(n) && n >= 0 ? n : fallback; } catch { return fallback; } };

export default function StoryMode({ onBack }: { onBack: () => void }) {
  const [cityIndex, setCityIndex] = useState(0);
  const [screen, setScreen] = useState<"cities" | "map" | "briefing" | "match">("cities");
  const [mission, setMission] = useState<Mission | null>(null);
  const [matchDifficulty, setMatchDifficulty] = useState<Difficulty>("easy");
  const [bet, setBet] = useState(10);
  const [chips, setChips] = useState(() => loadNumber("story-chips", 500));
  const [lives, setLives] = useState(() => loadNumber("story-lives", 3));
  const [xp, setXp] = useState(() => loadNumber("story-xp", 0));
  const [trophies, setTrophies] = useState(() => loadNumber("story-trophies", 0));
  const [completed, setCompleted] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("story-completed") || "[]"); } catch { return []; } });
  const [zoom, setZoom] = useState(0.08);
  const mapViewportRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);
  const pendingPinchFocus = useRef<{ mapX: number; mapY: number; screenX: number; screenY: number } | null>(null);
  useEffect(() => {
    const focus = pendingPinchFocus.current;
    const viewport = mapViewportRef.current;
    if (!focus || !viewport) return;
    viewport.scrollLeft = focus.mapX * zoom - focus.screenX;
    viewport.scrollTop = focus.mapY * zoom - focus.screenY;
    pendingPinchFocus.current = null;
  }, [zoom]);
  useEffect(() => {
    if (screen !== "map") return;
    const fitMap = () => {
      const viewport = mapViewportRef.current;
      if (!viewport) return;
      const fit = Math.min((viewport.clientWidth - 16) / 8500, (viewport.clientHeight - 16) / 6500);
      setZoom(Math.max(0.02, Math.min(1.7, fit)));
    };
    fitMap();
    const observer = new ResizeObserver(fitMap);
    if (mapViewportRef.current) observer.observe(mapViewportRef.current);
    return () => observer.disconnect();
  }, [screen, cityIndex]);
  const city = cities[cityIndex]!;
  const level = Math.floor(xp / 500) + 1;
  const difficulty = mission?.difficulty ?? "easy";
  const reward = rewards[difficulty];
  const missionKey = (m: Mission) => city.name + ":" + m.name;
  const unlocked = (index: number) => index === 0 || completed.includes(cities[index - 1]!.name + ":" + cities[index - 1]!.missions.find((m) => m.boss)!.name);
  const save = (key: string, value: number) => { try { localStorage.setItem(key, String(value)); } catch {} };
  const buyLife = () => { if (chips < 500) return; const nextChips = chips - 500; const nextLives = lives + 1; setChips(nextChips); setLives(nextLives); save("story-chips", nextChips); save("story-lives", nextLives); };
  const resetRun = () => { setChips(500); setLives(3); setXp(0); setTrophies(0); setCompleted([]); setCityIndex(0); setMission(null); save("story-chips", 500); save("story-lives", 3); save("story-xp", 0); save("story-trophies", 0); try { localStorage.setItem("story-completed", "[]"); } catch {} setScreen("cities"); };
  const normalMissions = city.missions.filter((m) => !m.mainQuest && !m.boss);
  const mainCasinos = city.missions.filter((m) => m.mainQuest);
  const completedNormalCount = normalMissions.filter((m) => completed.includes(missionKey(m))).length;
  const completedCasinoCount = mainCasinos.filter((m) => completed.includes(missionKey(m))).length;
  const allLevelsCleared = completedNormalCount === 50 && completedCasinoCount === 4;
  const canPlayMission = (m: Mission) => {
    if (m.boss) return allLevelsCleared;
    if (m.mainQuest) {
      const casinoIndex = mainCasinos.findIndex((casino) => casino.name === m.name);
      return completedNormalCount >= (casinoIndex + 1) * 10 &&
        (casinoIndex === 0 || completed.includes(missionKey(mainCasinos[casinoIndex - 1]!)));
    }
    const missionIndex = normalMissions.findIndex((normal) => normal.name === m.name);
    const batch = Math.floor(missionIndex / 10);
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
    const d = (["easy", "medium", "hard"] as const)[Math.floor(Math.random() * 3)];
    setMission({ name: "Street Match", difficulty: d, x: 50, y: 50 }); setMatchDifficulty(d); setBet(Math.max(rewards[d].min, Math.min(chips, rewards[d].min * 2))); setScreen("briefing");
  };
  const finishMatch = (won: boolean) => {
    const current = mission;
    const payout = won ? bet * 2 : 0;
    const nextChips = Math.max(0, chips + (won ? bet : -bet));
    setChips(nextChips); save("story-chips", nextChips);
    if (!won) {
      const nextLives = Math.max(0, lives - 1);
      if (nextLives === 0) {
        resetRun();
        window.alert("You lost your final life. Your Story Mode run has reset: 500 chips, 3 lives, and all city progress cleared.");
        return;
      }
      setLives(nextLives); save("story-lives", nextLives);
    }
    if (won && current) {
      const key = missionKey(current);
      const nextCompleted = current.name === "Street Match" ? completed : Array.from(new Set([...completed, key]));
      setCompleted(nextCompleted); try { localStorage.setItem("story-completed", JSON.stringify(nextCompleted)); } catch {}
      const nextXp = xp + rewards[current.difficulty].xp; const nextTrophies = trophies + rewards[current.difficulty].trophies;
      setXp(nextXp); setTrophies(nextTrophies); save("story-xp", nextXp); save("story-trophies", nextTrophies);
    }
    setScreen("map");
    window.alert(won ? `You won! Your opponent matched your ${bet.toLocaleString()} chip bet. You collected ${payout.toLocaleString()} chips. XP and trophies awarded!` : `You lost the match and your ${bet.toLocaleString()} chip bet. Better luck next time.`);
  };
  if (screen === "match") return <TwentyOne difficulty={matchDifficulty} onMenu={() => setScreen("map")} onStoryResult={finishMatch} />;
  return <main className="story-mode min-h-dvh bg-[#11130f] px-3 py-5 text-[#eadfc5] sm:px-6">
    <div className="mx-auto max-w-6xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#8b7548]/50 pb-4">
        <div className="flex items-center gap-3"><Button variant="ghost" onClick={screen === "cities" ? onBack : () => setScreen(screen === "briefing" ? "map" : "cities")}><ArrowLeft /> Back</Button><div><div className="text-xs tracking-[.3em] text-[#c2a66b]">TWENTY ONE · STORY MODE</div><h1 className="text-2xl tracking-widest text-[#e9c77f] sm:text-3xl">{screen === "cities" ? "CHOOSE YOUR CITY" : city.name.toUpperCase()}</h1></div></div>
        <div className="flex gap-3 text-sm"><span className="flex items-center gap-1"><Coins size={16} className="text-yellow-400"/> {chips.toLocaleString()}</span><span className="flex items-center gap-1 text-red-300">♥ {lives}</span><span className="flex items-center gap-1"><Trophy size={16} className="text-amber-300"/> {trophies}</span><span>LVL {level}</span></div>
      </header>
      {screen === "cities" ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cities.map((c, i) => <button key={c.name} disabled={!unlocked(i)} onClick={() => { setCityIndex(i); setScreen("map"); }} className="group relative overflow-hidden rounded-xl border border-[#9a7a43]/60 bg-gradient-to-br from-[#4b4937] via-[#24291f] to-[#11140f] p-5 text-left shadow-[0_12px_28px_#0009] transition hover:-translate-y-1 hover:border-[#e6c27b] disabled:opacity-45"><div className="absolute inset-0 opacity-30" style={{backgroundImage:"repeating-linear-gradient(35deg,transparent 0 18px,#d2b77818 19px 21px),repeating-linear-gradient(125deg,transparent 0 30px,#0008 31px 35px)"}}/><div className="relative"><div className="mb-8 flex justify-between"><MapPin className="text-[#d5b36c]"/>{unlocked(i) ? <span className="text-xs tracking-widest text-[#cbb27d]">{c.tier}</span> : <Lock/>}</div><h2 className="text-2xl tracking-widest">{c.name}</h2><p className="mt-1 text-xs tracking-[.2em] text-[#b8a77e]">{c.region}</p><p className="mt-5 text-sm text-[#d3c7aa]">{unlocked(i) ? "55 levels · 50 mini missions, 4 main casinos, 1 boss" : "Defeat the previous city's boss to unlock"}</p></div></button>)}</div> :
      screen === "map" ? <><div className="mb-3 flex flex-wrap items-center gap-3"><p className="mr-auto text-xs tracking-[.2em] text-[#b7a77e]">SELECT A CIRCLED MISSION · PINCH WITH TWO FINGERS TO ZOOM</p><Button variant="outline" size="sm" onClick={() => { const viewport = mapViewportRef.current; if (viewport) { const fit = Math.min((viewport.clientWidth - 16) / 8500, (viewport.clientHeight - 16) / 6500); setZoom(Math.max(.02, Math.min(1.7, fit))); viewport.scrollTo({left:0,top:0}); } }}>FIT WHOLE MAP</Button><span className="text-xs text-[#d8c69b]">{Math.round(zoom*100)}%</span></div>
        <div ref={mapViewportRef} onTouchStart={(event) => { if (event.touches.length === 2) { const a = event.touches[0]!; const b = event.touches[1]!; pinchRef.current = { distance: Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY), zoom }; } else { pinchRef.current = null; } }} onTouchMove={(event) => { if (event.touches.length !== 2 || !pinchRef.current) return; event.preventDefault(); const a = event.touches[0]!; const b = event.touches[1]!; const distance = Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY); const rect = event.currentTarget.getBoundingClientRect(); const screenX = (a.clientX+b.clientX)/2-rect.left; const screenY = (a.clientY+b.clientY)/2-rect.top; const oldZoom = zoom; const nextZoom = Math.max(.02,Math.min(1.7,pinchRef.current.zoom*distance/pinchRef.current.distance)); pendingPinchFocus.current = { mapX: (event.currentTarget.scrollLeft+screenX)/oldZoom, mapY: (event.currentTarget.scrollTop+screenY)/oldZoom, screenX, screenY }; setZoom(nextZoom); }} onTouchEnd={(event) => { if (event.touches.length < 2) pinchRef.current = null; }} onTouchCancel={() => { pinchRef.current = null; }} style={{touchAction:"none"}} className="relative h-[66vh] min-h-[430px] overflow-auto rounded-xl border border-[#88764d] bg-[#333b31] shadow-[inset_0_0_50px_#000b,0_18px_40px_#000b]">
          <div style={{width:8500*zoom,height:6500*zoom,position:"relative"}}><div className="relative origin-top-left transition-transform duration-200" style={{width:"8500px",height:"6500px",transform:"scale(" + zoom + ")",background:"linear-gradient(28deg,#354438,#52604a 45%,#344235)"}}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 720" preserveAspectRatio="none"><defs><pattern id="blocks" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M1 1h10v8H1z" fill="#85836a" stroke="#262c24" strokeWidth=".8"/><path d="M2 2h8v6H2z" fill="#a49b79" opacity=".6"/></pattern><filter id="roadshadow"><feGaussianBlur stdDeviation="9"/></filter></defs><path d="M-50 150L1050 510M150 -30L520 760M740 -30L370 760M-20 560L1020 120" stroke="#141a17" strokeWidth="90" opacity=".65" filter="url(#roadshadow)"/><path d="M-50 150L1050 510M150 -30L520 760M740 -30L370 760M-20 560L1020 120" stroke="#b6ae8b" strokeWidth="62"/><path d="M-50 150L1050 510M150 -30L520 760M740 -30L370 760M-20 560L1020 120" stroke="#4a5146" strokeWidth="48" strokeDasharray="3 18"/><path d="M0 0H1000V720H0z" fill="url(#blocks)" opacity=".72"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#253f48" strokeWidth="54"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#64818a" strokeWidth="37"/><path d="M0 350Q220 300 380 390T1000 330" fill="none" stroke="#b5c3b4" strokeWidth="2" strokeDasharray="12 12"/></svg>
            {Array.from({length:720},(_,i)=><div key={i} className="absolute rounded-sm border border-[#1d241d] bg-gradient-to-br from-[#b5a982] to-[#696c58] shadow-[5px_8px_7px_#0009]" style={{left:`${(i*37)%96+1}%`,top:`${(i*53)%91+2}%`,width:`${100+(i%4)*20}px`,height:`${80+(i%3)*20}px`,transform:`rotate(${i%2? "-8deg":"7deg"})`,opacity:.9}}><div className="m-1 h-full border border-[#e4d7aa]/20 bg-[repeating-linear-gradient(90deg,#d4c69b33_0_3px,transparent_3px_7px)]"/></div>)}
            {city.missions.map((m,i)=>{const done=completed.includes(missionKey(m));const available=canPlayMission(m);return <button key={m.name} disabled={!available} onClick={()=>begin(m)} className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition hover:scale-110" style={{left:`${m.x}%`,top:`${m.y}%`}}><span className={"relative flex items-center justify-center rounded-full border-[3px] text-sm font-black transition-all " + (m.boss ? "h-16 w-16 shadow-[0_0_0_7px_#a77aff55,0_0_28px_#a77aff]" : m.mainQuest ? "h-14 w-14 shadow-[0_0_0_6px_#e8c77f66,0_0_20px_#e8c77f]" : "h-11 w-11 shadow-[0_0_0_4px_#10140dbb,0_5px_14px_#000]")} style={{borderColor:colors[m.difficulty],background:done?"#33452f":m.mainQuest?"linear-gradient(145deg,#514326,#171a14)":"#181a16",color:colors[m.difficulty],outline:m.mainQuest?"2px solid #f4d58c":undefined,outlineOffset:m.mainQuest?"3px":undefined}}>{done?"✓":!available?"🔒":m.boss?"♛":m.mainQuest?"★":"•"}</span><span className="rounded bg-[#10130fe8] px-2 py-1 text-[10px] font-bold tracking-wide text-[#f1dfb8] shadow-lg">{m.boss?"BOSS CASINO":m.mainQuest?(available?m.name:m.name+" · CLEAR "+((mainCasinos.findIndex(q=>q.name===m.name)+1)*10)+" FIRST"):!available?m.name+" · LOCKED":m.name}</span></button>})}
            <div className="absolute bottom-5 left-5 z-20 rounded-lg border border-[#c0a66d]/50 bg-[#10140fe8] p-3 text-xs shadow-xl"><div className="mb-2 tracking-widest text-[#e2c78e]">MISSION KEY</div>{(["easy","medium","hard"] as const).map((k)=><div key={k} className="mb-1 flex items-center gap-2 capitalize"><span className="h-3 w-3 rounded-full border-2" style={{borderColor:colors[k]}}/>{k}</div>)}<div className="mt-1 flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2" style={{borderColor:colors.elite}}/>Boss casino</div></div>
          </div></div>
        </div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-[#a58a55]/70 bg-[#191c15] p-4 shadow-lg"><div className="mb-1 flex items-center justify-between"><strong className="tracking-widest text-[#e8c77f]">CITY SHOP</strong><span className="text-sm text-red-300">♥ {lives} lives</span></div><p className="mb-3 text-xs text-[#b9ad91]">Buy one extra life for 500 chips.</p><Button variant="menuGold" className="w-full" disabled={chips < 500} onClick={buyLife}>＋ 1 LIFE · 500 CHIPS</Button></div><div className="flex flex-col justify-center gap-3 rounded-xl border border-[#88764d]/50 bg-[#191c15] p-4"><p className="text-sm text-[#b9ad91]">{completedNormalCount}/50 mini missions · {completedCasinoCount}/4 main casinos · {allLevelsCleared?"Boss unlocked":"Complete each set of 10 mini missions, then its casino"}</p><Button variant="menuGold" onClick={startRandom}><Shuffle size={16}/> Random building match</Button></div></div>
      </> :
      <section className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-[#a58a55] bg-gradient-to-br from-[#393629] to-[#131510] shadow-[0_20px_60px_#000c]"><div className="relative border-b border-[#8c754b] bg-[radial-gradient(ellipse_at_50%_20%,#9a7445,#302b22_50%,#11130f)] p-8 text-center"><div className="text-xs tracking-[.4em] text-[#e5c783]">MISSION BRIEFING</div><h2 className="mt-3 text-3xl tracking-widest text-[#f2d89e]">{mission?.name}</h2><p className="mt-2 text-sm text-[#d4c4a0]">{city.name} · {mission?.boss?"BOSS CASINO":"CASINO CHALLENGE"}</p><div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#171811] to-transparent"/></div><div className="space-y-5 p-6"><div className="flex justify-between text-sm"><span>DIFFICULTY</span><strong style={{color:colors[difficulty]}}>{difficulty.toUpperCase()}</strong></div><div className="grid grid-cols-3 gap-2 text-center"><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.xp}</div><div className="text-[10px] text-[#b8aa8a]">XP</div></div><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.trophies}</div><div className="text-[10px] text-[#b8aa8a]">TROPHIES</div></div><div className="rounded bg-black/30 p-3"><div className="text-xl text-[#f0ce7d]">{reward.min}</div><div className="text-[10px] text-[#b8aa8a]">MIN BET</div></div></div><div><div className="mb-2 flex justify-between text-sm"><label htmlFor="story-bet">YOUR BET</label><strong className="text-yellow-300">{bet.toLocaleString()} chips</strong></div><input id="story-bet" type="range" min={Math.min(reward.min,chips)} max={Math.max(Math.min(reward.min,chips),chips)} step={Math.max(1,Math.floor(Math.max(chips,1)/100))} value={Math.min(bet,chips)} onChange={e=>setBet(Number(e.target.value))} disabled={chips<reward.min} className="w-full accent-yellow-400"/><div className="mt-1 flex justify-between text-xs text-[#b9ad91]"><span>Opponent matches your bet</span><span>Potential return: {(bet*2).toLocaleString()}</span></div></div>{chips<reward.min&&<p className="text-sm text-red-300">You need {reward.min} chips to enter. Try an easier match to build your balance.</p>}<Button variant="menuGold" className="w-full" disabled={chips<reward.min||bet<reward.min||bet>chips} onClick={()=>setScreen("match")}>START MATCH · BET {bet.toLocaleString()}</Button></div></section>}
    </div></main>;
}
