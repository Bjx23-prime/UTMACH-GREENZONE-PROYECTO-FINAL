import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useUnlock } from "@/components/AchievementUnlockOverlay";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, X, Timer, RotateCcw, Sparkles, Droplet, Recycle, Zap, Leaf, TreePine, Flame } from "lucide-react";

export const Route = createFileRoute("/_authenticated/misiones")({
  head: () => ({ meta: [{ title: "Misiones Diarias — GreenZone" }] }),
  component: MisionesPage,
});

type Mission = {
  code: string;
  title: string;
  desc: string;
  emoji: string;
  reward: number;
  color: string;
  Icon: typeof Droplet;
};

const MISSIONS: Mission[] = [
  { code: "cubeta_agua", title: "Cubeta de Agua", desc: "Atrapa gotas antes de que caigan", emoji: "💧", reward: 50, color: "from-sky-400 to-blue-600", Icon: Droplet },
  { code: "clasificar_residuos", title: "Clasificar Residuos", desc: "Arrastra cada residuo a su tacho", emoji: "♻️", reward: 60, color: "from-emerald-400 to-teal-600", Icon: Recycle },
  { code: "eco_quiz", title: "Eco Quiz", desc: "Responde 5 preguntas de sostenibilidad", emoji: "🧠", reward: 70, color: "from-indigo-400 to-purple-600", Icon: Sparkles },
  { code: "ahorro_energia", title: "Ahorro de Energía", desc: "Apaga las luces innecesarias", emoji: "💡", reward: 45, color: "from-amber-400 to-orange-600", Icon: Zap },
  { code: "siembra", title: "Siembra Rápida", desc: "Planta semillas en 30 segundos", emoji: "🌱", reward: 55, color: "from-lime-400 to-green-600", Icon: Leaf },
  { code: "bosque", title: "Salva el Bosque", desc: "Apaga incendios antes de que crezcan", emoji: "🌳", reward: 65, color: "from-orange-400 to-red-600", Icon: Flame },
];

function MisionesPage() {
  const { profile, addPoints } = useProfile();
  const unlock = useUnlock();
  const [active, setActive] = useState<Mission | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Load today's completions
    if (!profile?.id) return;
    const today = new Date().toISOString().slice(0, 10);
    supabase.from("game_sessions")
      .select("game_code, created_at")
      .eq("user_id", profile.id)
      .gte("created_at", `${today}T00:00:00Z`)
      .then(({ data }) => {
        if (data) setCompleted(new Set(data.map((d: any) => d.game_code)));
      });
  }, [profile?.id]);

  async function onWin(m: Mission, score: number) {
    if (!profile?.id) return;
    await addPoints(m.reward + score);
    try {
      await supabase.from("game_sessions").insert({
        user_id: profile.id, game_code: m.code, score: m.reward + score, duration_seconds: 30,
      });
    } catch {}
    setCompleted((s) => new Set(s).add(m.code));
    setActive(null);
    // Check "all daily missions" achievement
    const nowSize = completed.size + (completed.has(m.code) ? 0 : 1);
    if (nowSize >= MISSIONS.length) await unlock("mision_diaria_completa");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Misiones Diarias 🎯</h1>
        <p className="text-muted-foreground">Completa las 6 misiones para maximizar tu XP diario.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {MISSIONS.map((m) => {
          const done = completed.has(m.code);
          return (
            <button
              key={m.code}
              onClick={() => !done && setActive(m)}
              disabled={done}
              className={`relative rounded-3xl p-5 text-left transition ${done ? "opacity-60" : "hover:-translate-y-1 hover:eco-shadow"} bg-card border border-border`}
            >
              <div className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${m.color} eco-shadow mb-3 text-3xl`}>{m.emoji}</div>
              <div className="font-display font-black text-lg">{m.title}</div>
              <div className="text-xs text-muted-foreground mt-1">{m.desc}</div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-bold text-primary">+{m.reward}pts</span>
                {done ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary"><CheckCircle2 className="h-4 w-4" /> Completada</span>
                ) : (
                  <span className="text-xs font-semibold text-forest">Jugar →</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {active && <MinigameModal mission={active} onClose={() => setActive(null)} onWin={(score) => onWin(active, score)} />}
    </div>
  );
}

/* ============================================================ MODAL ============================================================ */
function MinigameModal({ mission, onClose, onWin }: { mission: Mission; onClose: () => void; onWin: (score: number) => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur">
      <div className="w-full max-w-2xl rounded-3xl bg-card border border-border overflow-hidden eco-shadow animate-pop-in">
        <div className={`bg-gradient-to-r ${mission.color} p-5 text-white flex items-center justify-between`}>
          <div>
            <div className="text-xs font-bold opacity-90 uppercase tracking-widest">Misión · +{mission.reward}pts</div>
            <h3 className="font-display text-2xl font-black">{mission.title}</h3>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/20 hover:bg-white/30 p-2"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">
          {mission.code === "cubeta_agua" && <WaterBucket onWin={onWin} />}
          {mission.code === "clasificar_residuos" && <SortWaste onWin={onWin} />}
          {mission.code === "eco_quiz" && <EcoQuiz onWin={onWin} />}
          {mission.code === "ahorro_energia" && <EnergySaver onWin={onWin} />}
          {mission.code === "siembra" && <QuickPlant onWin={onWin} />}
          {mission.code === "bosque" && <SaveForest onWin={onWin} />}
        </div>
      </div>
    </div>
  );
}

/* ---------- 1. CUBETA DE AGUA (catch falling drops) ---------- */
function WaterBucket({ onWin }: { onWin: (score: number) => void }) {
  const [x, setX] = useState(50);
  const [drops, setDrops] = useState<{ id: number; x: number; y: number; kind: "water" | "poison" }[]>([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(20);
  const [over, setOver] = useState(false);
  const id = useRef(1);
  useEffect(() => {
    if (over) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    const spawn = setInterval(() => {
      setDrops((d) => [...d, { id: id.current++, x: Math.random() * 90 + 5, y: 0, kind: Math.random() < 0.85 ? "water" : "poison" }]);
    }, 500);
    const fall = setInterval(() => {
      setDrops((d) => d.map((x) => ({ ...x, y: x.y + 4 })).filter((x) => x.y < 100));
    }, 50);
    return () => { clearInterval(iv); clearInterval(spawn); clearInterval(fall); };
  }, [over]);
  useEffect(() => {
    setDrops((prev) => {
      const kept = [];
      let s = 0;
      for (const d of prev) {
        if (d.y > 85 && Math.abs(d.x - x) < 10) {
          s += d.kind === "water" ? 10 : -20;
        } else kept.push(d);
      }
      if (s) setScore((v) => Math.max(0, v + s));
      return kept;
    });
  }, [drops.length]);
  useEffect(() => { if (time <= 0 && !over) { setOver(true); onWin(score); } }, [time]);

  return (
    <div>
      <div className="flex justify-between text-sm mb-2"><span>💧 {score}pts</span><span>⏱ {time}s</span></div>
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setX(((e.clientX - rect.left) / rect.width) * 100);
        }}
        className="relative h-80 rounded-2xl bg-gradient-to-b from-sky-200 to-blue-400 overflow-hidden cursor-none"
      >
        {drops.map((d) => (
          <div key={d.id} className="absolute text-2xl -translate-x-1/2" style={{ left: `${d.x}%`, top: `${d.y}%` }}>
            {d.kind === "water" ? "💧" : "☠️"}
          </div>
        ))}
        <div className="absolute bottom-2 -translate-x-1/2 text-4xl" style={{ left: `${x}%` }}>🪣</div>
      </div>
    </div>
  );
}

/* ---------- 2. CLASIFICAR RESIDUOS ---------- */
function SortWaste({ onWin }: { onWin: (score: number) => void }) {
  const items = [
    { emoji: "🍌", bin: "organico" }, { emoji: "🥤", bin: "plastico" }, { emoji: "📄", bin: "papel" },
    { emoji: "🍾", bin: "vidrio" }, { emoji: "🥬", bin: "organico" }, { emoji: "🛍️", bin: "plastico" },
    { emoji: "📰", bin: "papel" }, { emoji: "🫙", bin: "vidrio" },
  ];
  const [remaining, setRemaining] = useState(items);
  const [score, setScore] = useState(0);
  const current = remaining[0];
  const bins = [
    { key: "organico", label: "Orgánico", color: "bg-amber-500", emoji: "🍎" },
    { key: "plastico", label: "Plástico", color: "bg-yellow-500", emoji: "♻️" },
    { key: "papel", label: "Papel", color: "bg-sky-500", emoji: "📄" },
    { key: "vidrio", label: "Vidrio", color: "bg-emerald-500", emoji: "🍾" },
  ];
  function pick(binKey: string) {
    if (!current) return;
    const ok = binKey === current.bin;
    setScore((s) => s + (ok ? 25 : -5));
    setRemaining((r) => r.slice(1));
    if (remaining.length === 1) setTimeout(() => onWin(Math.max(0, score + (ok ? 25 : -5))), 400);
  }
  return (
    <div className="text-center">
      <div className="text-sm text-muted-foreground mb-3">Puntos: {score}pts · Faltan: {remaining.length}</div>
      <div className="grid place-items-center h-32 rounded-2xl bg-muted mb-4">
        <div className="text-6xl animate-pop-in" key={current?.emoji}>{current?.emoji ?? "✅"}</div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {bins.map((b) => (
          <button key={b.key} onClick={() => pick(b.key)} className={`${b.color} rounded-2xl p-3 text-white hover:scale-105 transition`}>
            <div className="text-3xl">{b.emoji}</div>
            <div className="text-xs font-bold">{b.label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3. ECO QUIZ ---------- */
function EcoQuiz({ onWin }: { onWin: (score: number) => void }) {
  const questions = [
    { q: "¿Cuánto tarda una botella plástica en degradarse?", opts: ["10 años", "100 años", "450 años", "1000 años"], a: 2 },
    { q: "¿Qué porcentaje del agua dulce es potable?", opts: ["<1%", "5%", "25%", "50%"], a: 0 },
    { q: "¿Qué gas contribuye más al efecto invernadero?", opts: ["Oxígeno", "CO₂", "Nitrógeno", "Argón"], a: 1 },
    { q: "¿Un árbol adulto cuánto CO₂ absorbe al año?", opts: ["2 kg", "22 kg", "220 kg", "2200 kg"], a: 1 },
    { q: "¿Qué NO se recicla en el contenedor amarillo?", opts: ["Botellas plásticas", "Latas", "Vidrio", "Bricks"], a: 2 },
  ];
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const q = questions[i]!;
  function pick(idx: number) {
    const s = score + (idx === q.a ? 20 : 0);
    setScore(s);
    if (i === questions.length - 1) setTimeout(() => onWin(s), 300);
    else setI(i + 1);
  }
  return (
    <div>
      <div className="text-sm text-muted-foreground mb-3">Pregunta {i + 1}/5 · {score}pts</div>
      <div className="rounded-2xl bg-muted p-5 mb-4"><div className="font-display font-black text-xl">{q.q}</div></div>
      <div className="grid grid-cols-2 gap-2">
        {q.opts.map((o, idx) => (
          <button key={idx} onClick={() => pick(idx)} className="rounded-2xl bg-card border border-border p-3 text-left hover:eco-shadow hover:border-primary transition font-semibold">
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 4. AHORRO DE ENERGÍA ---------- */
function EnergySaver({ onWin }: { onWin: (score: number) => void }) {
  const [lights, setLights] = useState<boolean[]>(() => Array.from({ length: 12 }, () => Math.random() < 0.7));
  const [time, setTime] = useState(15);
  const [over, setOver] = useState(false);
  useEffect(() => { if (over) return; const iv = setInterval(() => setTime((t) => t - 1), 1000); return () => clearInterval(iv); }, [over]);
  useEffect(() => {
    if (time <= 0 || lights.every((l) => !l)) {
      if (!over) { setOver(true); const remaining = lights.filter((l) => l).length; onWin(Math.max(0, (12 - remaining) * 8)); }
    }
  }, [time, lights]);
  return (
    <div>
      <div className="flex justify-between text-sm mb-3"><span>💡 {lights.filter((l) => l).length} encendidas</span><span>⏱ {time}s</span></div>
      <div className="grid grid-cols-4 gap-3">
        {lights.map((on, i) => (
          <button key={i} onClick={() => setLights((L) => L.map((v, j) => j === i ? false : v))}
            className={`aspect-square rounded-2xl grid place-items-center text-4xl transition ${on ? "bg-yellow-300 eco-glow" : "bg-slate-700 text-slate-500"}`}>
            {on ? "💡" : "🔌"}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 5. SIEMBRA RAPIDA ---------- */
function QuickPlant({ onWin }: { onWin: (score: number) => void }) {
  const [plots, setPlots] = useState<(null | "seed" | "sprout")[]>(Array.from({ length: 12 }, () => null));
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(20);
  useEffect(() => {
    if (time <= 0) { onWin(score); return; }
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, [time]);
  useEffect(() => {
    const iv = setInterval(() => {
      setPlots((p) => p.map((v) => v === "seed" && Math.random() < 0.4 ? "sprout" : v));
    }, 900);
    return () => clearInterval(iv);
  }, []);
  function tap(i: number) {
    setPlots((p) => {
      const c = [...p];
      if (c[i] === null) c[i] = "seed";
      else if (c[i] === "sprout") { c[i] = null; setScore((s) => s + 15); }
      return c;
    });
  }
  return (
    <div>
      <div className="flex justify-between text-sm mb-3"><span>🌱 {score}pts</span><span>⏱ {time}s</span></div>
      <div className="grid grid-cols-4 gap-2 bg-amber-900/30 p-3 rounded-2xl">
        {plots.map((v, i) => (
          <button key={i} onClick={() => tap(i)} className="aspect-square rounded-xl bg-amber-800/60 grid place-items-center text-4xl hover:bg-amber-700/60 transition">
            {v === "sprout" ? "🌿" : v === "seed" ? "🌱" : "·"}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-2 text-center">Toca para sembrar 🌱, cosecha cuando sea 🌿</p>
    </div>
  );
}

/* ---------- 6. SALVA EL BOSQUE ---------- */
function SaveForest({ onWin }: { onWin: (score: number) => void }) {
  const [trees, setTrees] = useState<("tree" | "fire" | "ash")[]>(Array.from({ length: 16 }, () => "tree"));
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(25);
  useEffect(() => {
    if (time <= 0) { onWin(score + trees.filter((t) => t === "tree").length * 5); return; }
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, [time]);
  useEffect(() => {
    const iv = setInterval(() => {
      setTrees((T) => T.map((v) => v === "tree" && Math.random() < 0.15 ? "fire" : v === "fire" && Math.random() < 0.2 ? "ash" : v));
    }, 1200);
    return () => clearInterval(iv);
  }, []);
  function tap(i: number) {
    setTrees((T) => {
      const c = [...T];
      if (c[i] === "fire") { c[i] = "tree"; setScore((s) => s + 12); }
      return c;
    });
  }
  return (
    <div>
      <div className="flex justify-between text-sm mb-3"><span>🌳 {trees.filter((t) => t === "tree").length}/16</span><span>⏱ {time}s</span></div>
      <div className="grid grid-cols-4 gap-2 bg-green-900/30 p-3 rounded-2xl">
        {trees.map((v, i) => (
          <button key={i} onClick={() => tap(i)} className="aspect-square rounded-xl bg-green-800/40 grid place-items-center text-4xl hover:scale-110 transition">
            {v === "tree" ? "🌳" : v === "fire" ? "🔥" : "💀"}
          </button>
        ))}
      </div>
    </div>
  );
}
