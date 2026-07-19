import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useProfile } from "@/hooks/useProfile";
import { useUnlock } from "@/components/AchievementUnlockOverlay";
import { Flame, Target, Trophy, Gamepad2, Sparkles, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Inicio — GreenZone" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { profile } = useProfile();
  const unlock = useUnlock();

  // Trigger "primer_dia" on first visit
  useEffect(() => { void unlock("primer_dia"); }, [unlock]);

  const xpInLevel = (profile?.experience ?? 0) % 500;
  const xpPct = (xpInLevel / 500) * 100;

  return (
    <div className="space-y-6">
      {/* HERO */}
      <div className="rounded-3xl gradient-hero eco-glow p-6 sm:p-8 text-white relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 text-[10rem] opacity-20 animate-float">🌳</div>
        <div className="relative">
          <div className="text-sm font-semibold opacity-90">¡Bienvenido de vuelta, Guardián!</div>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-black">
            {profile?.full_name?.split(" ")[0] ?? profile?.username ?? "Eco Héroe"} 🌱
          </h1>
          <p className="mt-2 text-white/85 max-w-lg">
            Cada acción cuenta. Completa misiones diarias, sube en el ranking y desbloquea logros legendarios.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/misiones" className="rounded-full bg-white text-forest px-5 py-2.5 text-sm font-bold hover:scale-105 transition">
              Empezar misión diaria →
            </Link>
            <Link to="/limpieza" className="rounded-full bg-white/15 backdrop-blur border border-white/30 px-5 py-2.5 text-sm font-semibold hover:bg-white/25 transition">
              Limpiar una zona
            </Link>
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Trophy} label="Puntos" value={profile?.points ?? 0} tint="gradient-sun" />
        <StatCard icon={Sparkles} label="Nivel" value={profile?.level ?? 1} tint="gradient-hero" />
        <StatCard icon={Flame} label="Racha" value={`${profile?.streak ?? 0}d`} tint="bg-gradient-to-br from-orange-400 to-rose-500" />
        <StatCard icon={Target} label="Misiones" value={0} tint="bg-gradient-to-br from-sky-400 to-indigo-500" />
      </div>

      {/* XP BAR */}
      <div className="rounded-3xl bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-sm font-semibold">Progreso al Nivel {(profile?.level ?? 1) + 1}</div>
            <div className="text-xs text-muted-foreground">{xpInLevel} / 500 XP</div>
          </div>
          <span className="text-2xl">🎯</span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full gradient-hero eco-glow transition-all" style={{ width: `${xpPct}%` }}>
            <div className="h-full animate-shimmer" />
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="grid gap-4 md:grid-cols-3">
        <QuickCard to="/misiones" title="Misiones Diarias" desc="6 minijuegos ecológicos" icon={Target} emoji="🎯" />
        <QuickCard to="/limpieza" title="Limpieza de Zonas" desc="Recoge residuos contra reloj" icon={Sparkles} emoji="🧹" />
        <QuickCard to="/ranking" title="Ranking Global" desc="Compite por Guardián Supremo" icon={Trophy} emoji="👑" />
        <QuickCard to="/logros" title="Logros" desc="Desbloquea insignias únicas" icon={Trophy} emoji="🏆" />
        <QuickCard to="/minijuegos" title="Minijuegos" desc="Diversión con propósito" icon={Gamepad2} emoji="🎮" />
        <QuickCard to="/comunidad" title="Comunidad" desc="Conecta con Guardianes" icon={Sparkles} emoji="🌍" />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tint }: { icon: typeof Trophy; label: string; value: string | number; tint: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4 hover:eco-shadow transition">
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${tint} eco-shadow mb-3`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <div className="text-2xl font-black font-display">{value}</div>
      <div className="text-xs text-muted-foreground font-medium">{label}</div>
    </div>
  );
}

function QuickCard({ to, title, desc, emoji }: { to: string; title: string; desc: string; icon: typeof Target; emoji: string }) {
  return (
    <Link to={to as any} className="group rounded-3xl bg-card border border-border p-6 hover:eco-shadow transition-all hover:-translate-y-1 flex items-center gap-4">
      <div className="text-4xl">{emoji}</div>
      <div className="flex-1 min-w-0">
        <div className="font-bold">{title}</div>
        <div className="text-xs text-muted-foreground truncate">{desc}</div>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition" />
    </Link>
  );
}
