import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useUnlock } from "@/components/AchievementUnlockOverlay";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, X, Droplet, Recycle, Zap, Leaf, Flame, Sparkles } from "lucide-react";
import { MissionResult, type MissionResultData } from "@/components/MissionResult";
import { MissionHUD } from "@/components/MissionHUD";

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
  target: number;
  duration: number;
  objective: string;
  color: string;
  Icon: typeof Droplet;
};

const MISSIONS: Mission[] = [
  { code: "cubeta_agua", title: "Cubeta de Agua", desc: "Atrapa gotas limpias, evita las tóxicas", emoji: "💧", reward: 50, target: 100, duration: 25, objective: "Recolecta 100 pts de agua", color: "from-sky-400 to-blue-600", Icon: Droplet },
  { code: "clasificar_residuos", title: "Clasificar Residuos", desc: "Envía cada residuo al tacho correcto", emoji: "♻️", reward: 60, target: 120, duration: 40, objective: "Clasifica sin errores", color: "from-emerald-400 to-teal-600", Icon: Recycle },
  { code: "eco_quiz", title: "Eco Quiz", desc: "Responde 5 preguntas de sostenibilidad", emoji: "🧠", reward: 70, target: 60, duration: 60, objective: "3 respuestas correctas", color: "from-indigo-400 to-purple-600", Icon: Sparkles },
  { code: "ahorro_energia", title: "Ahorro de Energía", desc: "Apaga todas las luces a tiempo", emoji: "💡", reward: 45, target: 80, duration: 15, objective: "Apaga 10 de 12 luces", color: "from-amber-400 to-orange-600", Icon: Zap },
  { code: "siembra", title: "Siembra Rápida", desc: "Siembra, espera y cosecha", emoji: "🌱", reward: 55, target: 60, duration: 25, objective: "Cosecha 4 brotes", color: "from-lime-400 to-green-600", Icon: Leaf },
  { code: "bosque", title: "Salva el Bosque", desc: "Apaga incendios antes de que crezcan", emoji: "🌳", reward: 65, target: 10, duration: 25, objective: "Mantén 10+ árboles vivos", color: "from-orange-400 to-red-600", Icon: Flame },
];

function MisionesPage() {
  const { profile, addPoints } = useProfile();
  const unlock = useUnlock();
  const [active, setActive] = useState<Mission | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<MissionResultData | null>(null);

  useEffect(() => {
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

  async function finish(m: Mission, success: boolean, score: number, reason?: string) {
    setActive(null);
    if (!profile?.id) return;

    if (success && !completed.has(m.code)) {
      const totalPoints = m.reward + Math.max(0, score);
      await addPoints(totalPoints);
      try {
        await supabase.from("game_sessions").insert({
          user_id: profile.id,
          game_code: m.code,
          score: totalPoints,
          duration_seconds: m.duration,
          metadata: { success, raw_score: score },
        });
      } catch {}
      const next = new Set(completed);
      next.add(m.code);
      setCompleted(next);
      setResult({
        success: true,
        title: m.title,
        points: totalPoints,
        xp: totalPoints,
        rewards: [m.emoji + " " + m.title],
      });
      if (next.size >= MISSIONS.length) {
        await unlock("mision_diaria_completa");
      }
    } else {
      setResult({
        success: false,
        title: m.title,
        reason: reason ?? "No alcanzaste el objetivo mínimo.",
        points: 0,
        xp: 0,
      });
    }
  }

  const doneCount = completed.size;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Misiones Diarias 🎯</h1>
        <p className="text-muted-foreground">Completa las 6 misiones para maximizar tu XP diario.</p>
      </div>

      {/* Daily progress */}
      <div className="rounded-3xl bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-sm font-bold">Progreso diario</div>
            <div className="text-xs text-muted-foreground">{doneCount} de {MISSIONS.length} misiones completadas</div>
          </div>
          <div className="text-2xl">{doneCount === MISSIONS.length ? "🏆" : "🌱"}</div>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full gradient-hero transition-all" style={{ width: `${(doneCount / MISSIONS.length) * 100}%` }} />
        </div>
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
                <span className="text-xs font-bold text-primary">+{m.reward}pts base</span>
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

      {active && (
        <MinigameModal
          mission={active}
          onCancel={() => setActive(null)}
          onFinish={(success, score, reason) => finish(active, success, score, reason)}
        />
      )}

      {result && (
        <MissionResult
          result={result}
          onClose={() => setResult(null)}
        />
      )}
    </div>
  );
}

type FinishFn = (success: boolean, score: number, reason?: string) => void;

function MinigameModal({ mission, onCancel, onFinish }: { mission: Mission; onCancel: () => void; onFinish: FinishFn }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur">
      <div className="w-full max-w-2xl rounded-3xl bg-card border border-border overflow-hidden eco-shadow animate-pop-in">
        <div className={`bg-gradient-to-r ${mission.color} p-5 text-white flex items-center justify-between`}>
          <div>
            <div className="text-xs font-bold opacity-90 uppercase tracking-widest">Misión · +{mission.reward}pts</div>
            <h3 className="font-display text-2xl font-black">{mission.title}</h3>
          </div>
          <button onClick={onCancel} className="rounded-full bg-white/20 hover:bg-white/30 p-2"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">
          {mission.code === "cubeta_agua" && <WaterBucket mission={mission} onFinish={onFinish} />}
          {mission.code === "clasificar_residuos" && <SortWaste mission={mission} onFinish={onFinish} />}
          {mission.code === "eco_quiz" && <EcoQuiz mission={mission} onFinish={onFinish} />}
          {mission.code === "ahorro_energia" && <EnergySaver mission={mission} onFinish={onFinish} />}
          {mission.code === "siembra" && <QuickPlant mission={mission} onFinish={onFinish} />}
          {mission.code === "bosque" && <SaveForest mission={mission} onFinish={onFinish} />}
        </div>
      </div>
    </div>
  );
}

/* ---------- 1. CUBETA DE AGUA ---------- */
function WaterBucket({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const [x, setX] = useState(50);
  const [drops, setDrops] = useState<{ id: number; x: number; y: number; kind: "water" | "poison" }[]>([]);
  const [score, setScore] = useState(0);
  const [poisonHits, setPoisonHits] = useState(0);
  const [time, setTime] = useState(mission.duration);
  const overRef = useRef(false);
  const id = useRef(1);
  const xRef = useRef(50);
  useEffect(() => { xRef.current = x; }, [x]);

  useEffect(() => {
    if (overRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    const spawn = setInterval(() => {
      setDrops((d) => [...d, { id: id.current++, x: Math.random() * 90 + 5, y: 0, kind: Math.random() < 0.8 ? "water" : "poison" }]);
    }, 550);
    const fall = setInterval(() => {
      setDrops((prev) => {
        const kept: typeof prev = [];
        let addScore = 0;
        let addPoison = 0;
        for (const d of prev) {
          const ny = d.y + 4;
          if (ny > 85 && Math.abs(d.x - xRef.current) < 12) {
            if (d.kind === "water") addScore += 10;
            else { addScore -= 15; addPoison += 1; }
          } else if (ny < 100) {
            kept.push({ ...d, y: ny });
          }
        }
        if (addScore) setScore((v) => Math.max(0, v + addScore));
        if (addPoison) setPoisonHits((p) => p + addPoison);
        return kept;
      });
    }, 50);
    return () => { clearInterval(iv); clearInterval(spawn); clearInterval(fall); };
  }, []);

  useEffect(() => {
    if (overRef.current) return;
    if (poisonHits >= 3) {
      overRef.current = true;
      onFinish(false, score, "Se excedió el límite de agua tóxica capturada (3 gotas ☠️).");
    } else if (time <= 0) {
      overRef.current = true;
      const success = score >= mission.target;
      onFinish(success, score, success ? undefined : `Se terminó el tiempo. Necesitabas ${mission.target}pts y obtuviste ${score}.`);
    }
  }, [time, poisonHits, score]);

  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={score} target={mission.target}
        objective={mission.objective} status={`💧 ${score}pts · ☠️ ${poisonHits}/3`} />
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setX(((e.clientX - rect.left) / rect.width) * 100);
        }}
        onTouchMove={(e) => {
          const t = e.touches[0]; if (!t) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setX(((t.clientX - rect.left) / rect.width) * 100);
        }}
        className="relative h-72 rounded-2xl bg-gradient-to-b from-sky-200 to-blue-400 overflow-hidden cursor-none touch-none"
      >
        {drops.map((d) => (
          <div key={d.id} className="absolute text-2xl -translate-x-1/2" style={{ left: `${d.x}%`, top: `${d.y}%` }}>
            {d.kind === "water" ? "💧" : "☠️"}
          </div>
        ))}
        <div className="absolute bottom-2 -translate-x-1/2 text-4xl transition-none" style={{ left: `${x}%` }}>🪣</div>
      </div>
    </div>
  );
}

/* ---------- 2. CLASIFICAR RESIDUOS ---------- */
function SortWaste({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const initial = [
    { emoji: "🍌", bin: "organico" }, { emoji: "🥤", bin: "plastico" }, { emoji: "📄", bin: "papel" },
    { emoji: "🍾", bin: "vidrio" }, { emoji: "🥬", bin: "organico" }, { emoji: "🛍️", bin: "plastico" },
    { emoji: "📰", bin: "papel" }, { emoji: "🫙", bin: "vidrio" },
  ];
  const [remaining, setRemaining] = useState(initial);
  const [score, setScore] = useState(0);
  const [errors, setErrors] = useState(0);
  const [time, setTime] = useState(mission.duration);
  const doneRef = useRef(false);
  const bins = [
    { key: "organico", label: "Orgánico", color: "bg-amber-500", emoji: "🍎" },
    { key: "plastico", label: "Plástico", color: "bg-yellow-500", emoji: "♻️" },
    { key: "papel", label: "Papel", color: "bg-sky-500", emoji: "📄" },
    { key: "vidrio", label: "Vidrio", color: "bg-emerald-500", emoji: "🍾" },
  ];

  useEffect(() => {
    if (doneRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (doneRef.current) return;
    if (time <= 0) {
      doneRef.current = true;
      onFinish(false, score, "Se terminó el tiempo antes de clasificar todos los residuos.");
    } else if (errors >= 3) {
      doneRef.current = true;
      onFinish(false, score, "Clasificaste 3 residuos incorrectamente.");
    } else if (remaining.length === 0) {
      doneRef.current = true;
      const success = score >= mission.target;
      onFinish(success, score, success ? undefined : `No alcanzaste el objetivo de ${mission.target}pts.`);
    }
  }, [time, errors, remaining.length, score]);

  function pick(binKey: string) {
    if (doneRef.current) return;
    const current = remaining[0];
    if (!current) return;
    const ok = binKey === current.bin;
    setScore((s) => Math.max(0, s + (ok ? 20 : -5)));
    if (!ok) setErrors((e) => e + 1);
    setRemaining((r) => r.slice(1));
  }

  const current = remaining[0];
  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={score} target={mission.target}
        objective={mission.objective} status={`❌ Errores: ${errors}/3 · Restantes: ${remaining.length}`} />
      <div className="grid place-items-center h-28 rounded-2xl bg-muted">
        <div className="text-6xl animate-pop-in" key={current?.emoji ?? "done"}>{current?.emoji ?? "✅"}</div>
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
function EcoQuiz({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const questions = [
    { q: "¿Cuánto tarda una botella plástica en degradarse?", opts: ["10 años", "100 años", "450 años", "1000 años"], a: 2 },
    { q: "¿Qué porcentaje del agua dulce es potable?", opts: ["<1%", "5%", "25%", "50%"], a: 0 },
    { q: "¿Qué gas contribuye más al efecto invernadero?", opts: ["Oxígeno", "CO₂", "Nitrógeno", "Argón"], a: 1 },
    { q: "¿Un árbol adulto cuánto CO₂ absorbe al año?", opts: ["2 kg", "22 kg", "220 kg", "2200 kg"], a: 1 },
    { q: "¿Qué NO se recicla en el contenedor amarillo?", opts: ["Botellas plásticas", "Latas", "Vidrio", "Bricks"], a: 2 },
  ];
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [time, setTime] = useState(mission.duration);
  const doneRef = useRef(false);

  useEffect(() => {
    if (doneRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (doneRef.current || time > 0) return;
    doneRef.current = true;
    onFinish(false, score, "Se acabó el tiempo del quiz.");
  }, [time]);

  const q = questions[i]!;
  function pick(idx: number) {
    if (doneRef.current) return;
    const ok = idx === q.a;
    const s = score + (ok ? 20 : 0);
    const c = correct + (ok ? 1 : 0);
    setScore(s); setCorrect(c);
    if (i === questions.length - 1) {
      doneRef.current = true;
      const success = c >= 3;
      setTimeout(() => onFinish(success, s, success ? undefined : `Solo acertaste ${c} de 5. Necesitas al menos 3.`), 250);
    } else {
      setI(i + 1);
    }
  }
  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={score} target={mission.target}
        objective={mission.objective} status={`Pregunta ${i + 1}/5 · ✅ ${correct}`} />
      <div className="rounded-2xl bg-muted p-5 mb-2"><div className="font-display font-black text-xl">{q.q}</div></div>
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
function EnergySaver({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const [lights, setLights] = useState<boolean[]>(() => Array.from({ length: 12 }, () => true));
  const [time, setTime] = useState(mission.duration);
  const doneRef = useRef(false);

  useEffect(() => {
    if (doneRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (doneRef.current) return;
    const on = lights.filter((l) => l).length;
    const off = 12 - on;
    const score = off * 8;
    if (on === 0) {
      doneRef.current = true;
      onFinish(true, score);
    } else if (time <= 0) {
      doneRef.current = true;
      const success = off >= 10;
      onFinish(success, score, success ? undefined : `Se terminó el tiempo con ${on} luces encendidas. Necesitabas apagar al menos 10.`);
    }
  }, [time, lights]);

  const off = 12 - lights.filter((l) => l).length;
  const score = off * 8;

  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={score} target={mission.target}
        objective={mission.objective} status={`💡 ${lights.filter((l) => l).length} encendidas`} />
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
function QuickPlant({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const [plots, setPlots] = useState<(null | "seed" | "sprout")[]>(Array.from({ length: 12 }, () => null));
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(mission.duration);
  const doneRef = useRef(false);

  useEffect(() => {
    if (doneRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (doneRef.current || time > 0) return;
    doneRef.current = true;
    const success = score >= mission.target;
    onFinish(success, score, success ? undefined : `No alcanzaste ${mission.target}pts. Obtuviste ${score}.`);
  }, [time]);

  useEffect(() => {
    const iv = setInterval(() => {
      setPlots((p) => p.map((v) => v === "seed" && Math.random() < 0.4 ? "sprout" : v));
    }, 900);
    return () => clearInterval(iv);
  }, []);

  function tap(i: number) {
    if (doneRef.current) return;
    setPlots((p) => {
      const c = [...p];
      if (c[i] === null) c[i] = "seed";
      else if (c[i] === "sprout") { c[i] = null; setScore((s) => s + 15); }
      return c;
    });
  }
  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={score} target={mission.target}
        objective={mission.objective} status="Toca para sembrar 🌱, cosecha cuando sea 🌿" />
      <div className="grid grid-cols-4 gap-2 bg-amber-900/30 p-3 rounded-2xl">
        {plots.map((v, i) => (
          <button key={i} onClick={() => tap(i)} className="aspect-square rounded-xl bg-amber-800/60 grid place-items-center text-4xl hover:bg-amber-700/60 transition">
            {v === "sprout" ? "🌿" : v === "seed" ? "🌱" : "·"}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 6. SALVA EL BOSQUE ---------- */
function SaveForest({ mission, onFinish }: { mission: Mission; onFinish: FinishFn }) {
  const [trees, setTrees] = useState<("tree" | "fire" | "ash")[]>(Array.from({ length: 16 }, () => "tree"));
  const [time, setTime] = useState(mission.duration);
  const doneRef = useRef(false);

  useEffect(() => {
    if (doneRef.current) return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      setTrees((T) => T.map((v) => v === "tree" && Math.random() < 0.15 ? "fire" : v === "fire" && Math.random() < 0.2 ? "ash" : v));
    }, 1200);
    return () => clearInterval(iv);
  }, []);

  const alive = trees.filter((t) => t === "tree").length;

  useEffect(() => {
    if (doneRef.current) return;
    if (alive < mission.target && trees.filter((t) => t !== "ash").length < mission.target) {
      doneRef.current = true;
      onFinish(false, alive, `Demasiados árboles se quemaron. Solo quedan ${alive} vivos.`);
      return;
    }
    if (time <= 0) {
      doneRef.current = true;
      const success = alive >= mission.target;
      onFinish(success, alive, success ? undefined : `Solo quedaron ${alive} árboles vivos. Necesitabas ${mission.target}.`);
    }
  }, [time, alive]);

  function tap(i: number) {
    if (doneRef.current) return;
    setTrees((T) => {
      const c = [...T];
      if (c[i] === "fire") c[i] = "tree";
      return c;
    });
  }

  return (
    <div className="space-y-3">
      <MissionHUD time={time} totalTime={mission.duration} score={alive} target={mission.target}
        objective={mission.objective} status={`🌳 Vivos: ${alive}/16 · 🔥 Toca los incendios`} />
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
