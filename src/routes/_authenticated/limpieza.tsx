import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useUnlock } from "@/components/AchievementUnlockOverlay";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Play, RotateCcw, Timer, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/limpieza")({
  head: () => ({ meta: [{ title: "Limpieza de Zonas — GreenZone" }] }),
  component: LimpiezaPage,
});

type TrashKind = "organica" | "plastico" | "papel" | "vidrio";
type Trash = { id: number; x: number; y: number; kind: TrashKind; emoji: string; pts: number; };

const TRASH_TYPES: { kind: TrashKind; emojis: string[]; pts: number; color: string; label: string }[] = [
  { kind: "organica", emojis: ["🍌", "🍎", "🥬"], pts: 10, color: "bg-amber-500", label: "Orgánica" },
  { kind: "plastico", emojis: ["🥤", "🧴", "🛍️"], pts: 20, color: "bg-yellow-500", label: "Plástico" },
  { kind: "papel", emojis: ["📄", "📰", "📦"], pts: 15, color: "bg-sky-500", label: "Papel" },
  { kind: "vidrio", emojis: ["🍾", "🥛", "🫙"], pts: 25, color: "bg-emerald-500", label: "Vidrio" },
];

const GAME_DURATION = 45;
const MAX_TRASH = 8;

type Zone = { id: string; name: string; code: string; cleanliness_pct: number; waste_pct: number; status: string };

function LimpiezaPage() {
  const { profile, addPoints } = useProfile();
  const unlock = useUnlock();

  const [state, setState] = useState<"idle" | "playing" | "over">("idle");
  const [zones, setZones] = useState<Zone[]>([]);
  const [zone, setZone] = useState<Zone | null>(null);
  const [trash, setTrash] = useState<Trash[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [time, setTime] = useState(GAME_DURATION);
  const [collected, setCollected] = useState(0);
  const nextId = useRef(1);
  const arenaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.rpc("get_zone_stats").then(({ data }) => {
      if (data) setZones(data as any);
    });
  }, []);

  const spawnTrash = useCallback(() => {
    const type = TRASH_TYPES[Math.floor(Math.random() * TRASH_TYPES.length)]!;
    const emoji = type.emojis[Math.floor(Math.random() * type.emojis.length)]!;
    const t: Trash = {
      id: nextId.current++,
      x: 8 + Math.random() * 84,
      y: 12 + Math.random() * 78,
      kind: type.kind,
      emoji,
      pts: type.pts,
    };
    setTrash((prev) => (prev.length >= MAX_TRASH ? prev : [...prev, t]));
  }, []);

  // Timer
  useEffect(() => {
    if (state !== "playing") return;
    const iv = setInterval(() => setTime((t) => t - 1), 1000);
    return () => clearInterval(iv);
  }, [state]);

  // Spawn
  useEffect(() => {
    if (state !== "playing") return;
    const iv = setInterval(spawnTrash, 700);
    return () => clearInterval(iv);
  }, [state, spawnTrash]);

  // End
  useEffect(() => {
    if (state === "playing" && time <= 0) endGame();
  }, [time, state]);

  function startGame(z: Zone) {
    setZone(z);
    setState("playing"); setTrash([]); setScore(0); setCombo(0);
    setTime(GAME_DURATION); setCollected(0); nextId.current = 1;
    for (let i = 0; i < 4; i++) setTimeout(spawnTrash, i * 100);
  }

  async function endGame() {
    setState("over");
    if (score > 0 && profile?.id) {
      await addPoints(Math.floor(score));
      try {
        await supabase.from("game_sessions").insert({
          user_id: profile.id, game_code: "limpieza_zonas",
          score: Math.floor(score), duration_seconds: GAME_DURATION,
          metadata: { collected, zone: zone?.code },
        });
        if (zone?.id) {
          await supabase.from("zone_cleanups").insert({
            user_id: profile.id, zone_id: zone.id,
            score: Math.floor(score), duration_seconds: GAME_DURATION - time,
            waste_removed: collected,
          });
          supabase.rpc("get_zone_stats").then(({ data }) => { if (data) setZones(data as any); });
        }
      } catch {}
    }
    if (collected >= 1) await unlock("primera_limpieza");
    if (score >= 500 && time > 15) await unlock("limpieza_relampago");
    if ((profile?.points ?? 0) + score >= 5000) await unlock("heroe_ambiental");
  }

  function handleClick(t: Trash, e: React.MouseEvent) {
    e.stopPropagation();
    setTrash((prev) => prev.filter((x) => x.id !== t.id));
    setCombo((c) => c + 1);
    setCollected((c) => c + 1);
    setScore((s) => s + t.pts * (1 + Math.floor(combo / 5) * 0.5));

    // Burst particles
    const arena = arenaRef.current;
    if (arena) {
      for (let i = 0; i < 6; i++) {
        const el = document.createElement("span");
        el.className = "absolute pointer-events-none text-lg";
        el.textContent = "✨";
        el.style.left = `${t.x}%`;
        el.style.top = `${t.y}%`;
        const dx = (Math.random() - 0.5) * 120;
        const dy = (Math.random() - 0.5) * 120;
        el.style.setProperty("--dx", `${dx}px`);
        el.style.setProperty("--dy", `${dy}px`);
        el.style.animation = "particle-burst 0.7s ease-out forwards";
        arena.appendChild(el);
        setTimeout(() => el.remove(), 700);
      }
    }
  }

  function handleMiss() { setCombo(0); }

  const timePct = (time / GAME_DURATION) * 100;
  const comboMult = 1 + Math.floor(combo / 5) * 0.5;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Limpieza de Zonas 🧹</h1>
        <p className="text-muted-foreground">Haz clic sobre cada residuo para limpiar la zona. ¡Combos otorgan multiplicadores!</p>
      </div>

      {/* HUD */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Hud label="Puntaje" value={Math.floor(score)} accent />
        <Hud label="Combo" value={`x${combo}`} />
        <Hud label="Multiplicador" value={`${comboMult}×`} />
        <Hud label="Tiempo" value={`${time}s`} />
      </div>

      {/* TIME BAR */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full transition-all ${time < 10 ? "bg-destructive" : "gradient-hero"}`} style={{ width: `${timePct}%` }} />
      </div>

      {/* ARENA */}
      <div
        ref={arenaRef}
        onClick={handleMiss}
        className="relative rounded-3xl border-4 border-forest/20 overflow-hidden select-none"
        style={{
          height: "clamp(400px, 60vh, 640px)",
          backgroundImage: "linear-gradient(180deg, oklch(0.85 0.15 140) 0%, oklch(0.6 0.15 145) 40%, oklch(0.45 0.09 155) 100%)",
        }}
      >
        {/* Ground decoration */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-black/20" />
        <div className="absolute top-4 left-4 text-5xl opacity-70">🌳</div>
        <div className="absolute top-8 right-8 text-4xl opacity-70">🌲</div>
        <div className="absolute bottom-8 left-1/4 text-3xl opacity-70">🌿</div>
        <div className="absolute top-1/2 right-6 text-3xl opacity-70">🌱</div>

        {state === "idle" && (
          <Overlay>
            <div className="text-center w-full max-w-2xl">
              <div className="text-6xl mb-3">🧹</div>
              <h2 className="font-display text-3xl font-black text-white">Elige una zona para limpiar</h2>
              <p className="mt-1 text-white/85 text-sm">Tienes {GAME_DURATION}s por zona. ¡Registra intervenciones y sube en el ranking!</p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {zones.map((z) => (
                  <button key={z.id} onClick={() => startGame(z)}
                    className="rounded-2xl bg-white/15 backdrop-blur border border-white/30 p-3 text-left hover:bg-white/25 transition">
                    <div className="flex items-center justify-between">
                      <div className="font-black text-white">{z.name}</div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        z.status === "critica" ? "bg-red-500 text-white" :
                        z.status === "contaminada" ? "bg-orange-500 text-white" :
                        z.status === "limpia" ? "bg-emerald-500 text-white" : "bg-yellow-400 text-black"
                      }`}>{z.status}</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-white/20 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-400" style={{ width: `${z.cleanliness_pct}%` }} />
                    </div>
                    <div className="mt-1 text-[10px] text-white/80">Limpieza {Math.round(z.cleanliness_pct)}% · Residuos {Math.round(z.waste_pct)}%</div>
                  </button>
                ))}
              </div>
            </div>
          </Overlay>
        )}

        {state === "playing" && trash.map((t) => (
          <button
            key={t.id}
            onClick={(e) => handleClick(t, e)}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-4xl sm:text-5xl hover:scale-125 transition-transform animate-pop-in drop-shadow-lg"
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
          >
            {t.emoji}
          </button>
        ))}

        {state === "over" && (
          <Overlay>
            <div className="text-center">
              <div className="text-6xl mb-4">🌟</div>
              <h2 className="font-display text-4xl font-black text-white">¡Zona limpia!</h2>
              <div className="mt-6 grid grid-cols-2 gap-4 max-w-sm mx-auto">
                <ResultCard label="Puntos" value={Math.floor(score)} />
                <ResultCard label="Residuos" value={collected} />
              </div>
              <div className="mt-6 flex gap-3 justify-center">
                <button onClick={() => setState("idle")} className="inline-flex items-center gap-2 rounded-full bg-white text-forest px-6 py-3 font-black hover:scale-105 transition">
                  <RotateCcw className="h-4 w-4" /> Elegir otra zona
                </button>
              </div>
            </div>
          </Overlay>
        )}
      </div>
    </div>
  );
}

function Hud({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border border-border p-3 ${accent ? "gradient-hero text-white" : "bg-card"}`}>
      <div className="text-xs opacity-80 font-semibold">{label}</div>
      <div className="text-2xl font-black font-display">{value}</div>
    </div>
  );
}
function Overlay({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-sm p-6">{children}</div>;
}
function ResultCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/15 backdrop-blur p-3">
      <div className="text-xs text-white/80 font-semibold">{label}</div>
      <div className="text-3xl font-black font-display text-white">{value}</div>
    </div>
  );
}
