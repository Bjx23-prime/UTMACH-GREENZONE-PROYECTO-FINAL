import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Trophy } from "lucide-react";

type AchievementInfo = {
  code: string;
  name: string;
  description: string;
  rarity: string;
  points: number;
};

// --- Simple module-level event bus ---
const listeners = new Set<(a: AchievementInfo) => void>();
function emit(a: AchievementInfo) { listeners.forEach((l) => l(a)); }
function subscribe(l: (a: AchievementInfo) => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export async function unlockAchievement(code: string) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  const { data: ach } = await supabase.from("achievements").select("*").eq("code", code).maybeSingle();
  if (!ach) return;
  const { data: existing } = await supabase
    .from("user_achievements").select("id")
    .eq("user_id", userData.user.id).eq("achievement_id", ach.id).maybeSingle();
  if (existing) return;
  const { error } = await supabase.from("user_achievements").insert({ user_id: userData.user.id, achievement_id: ach.id });
  if (error) return;
  const { data: profile } = await supabase.from("profiles").select("points, experience").eq("id", userData.user.id).maybeSingle();
  if (profile) {
    await supabase.from("profiles")
      .update({ points: profile.points + ach.points, experience: profile.experience + ach.points })
      .eq("id", userData.user.id);
  }
  emit({ code: ach.code, name: ach.name, description: ach.description, rarity: ach.rarity, points: ach.points });
}

export function useUnlock() {
  const qc = useQueryClient();
  return async (code: string) => {
    await unlockAchievement(code);
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["user-achievements"] });
  };
}

const rarityGrad: Record<string, string> = {
  comun: "from-slate-400 to-slate-600",
  raro: "from-sky-400 to-blue-600",
  epico: "from-fuchsia-500 to-purple-700",
  legendario: "from-amber-400 to-orange-600",
  mitico: "from-rose-500 via-orange-500 to-yellow-400",
};

export function AchievementUnlockOverlay() {
  const [queue, setQueue] = useState<AchievementInfo[]>([]);
  const current = queue[0];

  useEffect(() => subscribe((a) => setQueue((q) => [...q, a])), []);

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 4500);
    return () => clearTimeout(t);
  }, [current]);

  if (!current) return null;
  const grad = rarityGrad[current.rarity] ?? rarityGrad.comun;
  const confetti = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      {confetti.map((i) => {
        const colors = ["#22C55E", "#FACC15", "#38BDF8", "#10B981", "#F59E0B"];
        const color = colors[i % colors.length];
        const left = Math.random() * 100;
        const delay = Math.random() * 0.6;
        const duration = 2 + Math.random() * 1.5;
        return (
          <span
            key={`${current.code}-${i}`}
            className="absolute top-0 h-2.5 w-2.5 rounded-sm"
            style={{
              left: `${left}%`, backgroundColor: color,
              animation: `confetti-fall ${duration}s ${delay}s ease-in forwards`,
            }}
          />
        );
      })}
      <div className="relative animate-achievement pointer-events-auto">
        <div className={`bg-gradient-to-br ${grad} p-1 rounded-3xl eco-glow`}>
          <div className="bg-background rounded-3xl px-10 py-8 text-center min-w-[320px] max-w-md">
            <div className="text-xs font-black tracking-widest text-primary uppercase mb-2">🏆 Logro Desbloqueado</div>
            <div className={`mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br ${grad} eco-glow mb-4 relative`}>
              <Trophy className="h-12 w-12 text-white" />
              <div className="absolute inset-0 rounded-full animate-pulse-glow" />
            </div>
            <h3 className="font-display font-black text-2xl">{current.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{current.description}</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-bold text-forest">
              +{current.points} pts · {current.rarity.toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
