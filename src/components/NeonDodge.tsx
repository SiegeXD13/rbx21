import { useEffect, useRef, useState } from "react";

type Orb = { x: number; y: number; r: number; vy: number; vx: number; kind: "bad" | "gem" };
type Phase = "menu" | "play" | "over";

export default function NeonDodge() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const phaseRef = useRef<Phase>("menu");
  phaseRef.current = phase;

  useEffect(() => {
    setBest(Number(localStorage.getItem("neon-dodge-best") ?? 0));
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const W = () => canvas.clientWidth;
    const H = () => canvas.clientHeight;
    const player = { x: W() / 2, y: H() - 80, tx: W() / 2 };
    const keys = new Set<string>();
    let orbs: Orb[] = [];
    let t = 0, spawn = 0, pts = 0, last = performance.now(), raf = 0;

    const move = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      player.tx = e.clientX - rect.left;
    };
    const kd = (e: KeyboardEvent) => keys.add(e.key);
    const ku = (e: KeyboardEvent) => keys.delete(e.key);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now; t += dt;
      if (keys.has("ArrowLeft") || keys.has("a")) player.tx -= 600 * dt;
      if (keys.has("ArrowRight") || keys.has("d")) player.tx += 600 * dt;
      player.tx = Math.max(16, Math.min(W() - 16, player.tx));
      player.x += (player.tx - player.x) * Math.min(1, dt * 14);
      player.y = H() - 80;

      spawn -= dt;
      if (spawn <= 0) {
        spawn = Math.max(0.18, 0.7 - t * 0.012);
        const gem = Math.random() < 0.15;
        orbs.push({
          x: Math.random() * W(), y: -20, r: gem ? 9 : 10 + Math.random() * 16,
          vy: 160 + t * 6 + Math.random() * 120, vx: (Math.random() - 0.5) * 60,
          kind: gem ? "gem" : "bad",
        });
      }
      pts += dt * 10;
      let dead = false;
      orbs = orbs.filter((o) => {
        o.y += o.vy * dt; o.x += o.vx * dt;
        const d = Math.hypot(o.x - player.x, o.y - player.y);
        if (d < o.r + 13) {
          if (o.kind === "gem") { pts += 25; return false; }
          dead = true;
        }
        return o.y < H() + 40;
      });

      ctx.fillStyle = "rgba(10,6,25,0.35)";
      ctx.fillRect(0, 0, W(), H());
      for (const o of orbs) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = o.kind === "gem" ? "#3ff7c4" : "#ff3d8b";
        ctx.fillStyle = ctx.shadowColor;
        ctx.beginPath();
        if (o.kind === "gem") {
          ctx.moveTo(o.x, o.y - o.r); ctx.lineTo(o.x + o.r, o.y);
          ctx.lineTo(o.x, o.y + o.r); ctx.lineTo(o.x - o.r, o.y);
        } else ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowColor = "#7ecbff"; ctx.fillStyle = "#e8f6ff";
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 16); ctx.lineTo(player.x + 13, player.y + 12);
      ctx.lineTo(player.x - 13, player.y + 12); ctx.fill();
      ctx.shadowBlur = 0;
      setScore(Math.floor(pts));

      if (dead) {
        const s = Math.floor(pts);
        const b = Math.max(s, Number(localStorage.getItem("neon-dodge-best") ?? 0));
        localStorage.setItem("neon-dodge-best", String(b));
        setBest(b); setPhase("over");
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    ctx.fillStyle = "#0a0619"; ctx.fillRect(0, 0, W(), H());
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
    };
  }, [phase]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#0a0619] font-mono text-white select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div className="pointer-events-none absolute top-4 left-0 right-0 flex justify-between px-5 text-sm tracking-widest">
        <span>SCORE {score}</span><span className="text-[#3ff7c4]">BEST {best}</span>
      </div>
      {phase !== "play" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/50 px-6 text-center">
          <h1 className="text-5xl font-black tracking-tight text-[#ff3d8b] drop-shadow-[0_0_20px_#ff3d8b]">
            {phase === "over" ? "GAME OVER" : "NEON DODGE"}
          </h1>
          <p className="max-w-xs text-sm text-white/70">
            {phase === "over"
              ? `You scored ${score}.`
              : "Drag or use ← → to dodge pink orbs. Grab green gems for +25."}
          </p>
          <button
            onClick={() => { setScore(0); setPhase("play"); }}
            className="rounded-full border-2 border-[#3ff7c4] px-8 py-3 text-lg font-bold text-[#3ff7c4] shadow-[0_0_20px_#3ff7c4] transition hover:bg-[#3ff7c4] hover:text-black"
          >
            {phase === "over" ? "PLAY AGAIN" : "PLAY"}
          </button>
        </div>
      )}
    </div>
  );
}
