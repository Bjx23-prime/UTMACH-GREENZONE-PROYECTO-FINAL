import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Home, User, Target, Gamepad2, Sparkles, Trophy, Award, Gift,
  BarChart3, Users2, Settings, LogOut, Leaf, Menu, X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { AchievementUnlockOverlay } from "./AchievementUnlockOverlay";

const menu = [
  { to: "/dashboard", label: "Inicio", icon: Home },
  { to: "/perfil", label: "Mi Perfil", icon: User },
  { to: "/misiones", label: "Misiones Diarias", icon: Target },
  { to: "/minijuegos", label: "Minijuegos", icon: Gamepad2 },
  { to: "/limpieza", label: "Limpieza de Zonas", icon: Sparkles },
  { to: "/ranking", label: "Ranking Global", icon: Trophy },
  { to: "/logros", label: "Logros", icon: Award },
  { to: "/recompensas", label: "Recompensas", icon: Gift },
  { to: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
  { to: "/comunidad", label: "Comunidad", icon: Users2 },
  { to: "/configuracion", label: "Configuración", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { profile } = useProfile();

  useEffect(() => { setOpen(false); }, [pathname]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen flex w-full">
      {/* SIDEBAR */}
      <aside
        className={`fixed md:sticky top-0 z-40 h-screen w-72 shrink-0 gradient-forest text-sidebar-foreground p-4 flex flex-col transition-transform ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="flex items-center justify-between mb-6">
          <Link to="/dashboard" className="flex items-center gap-2 font-display font-bold text-xl">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur eco-glow">
              <Leaf className="h-5 w-5" />
            </span>
            GreenZone
          </Link>
          <button className="md:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
        </div>

        {profile && (
          <div className="mb-4 rounded-2xl bg-white/10 backdrop-blur p-3 flex items-center gap-3">
            <div className={`grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-leaf to-sky text-forest font-bold frame-${profile.profile_frame}`}>
              {profile.username?.[0]?.toUpperCase() ?? "G"}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{profile.username}</div>
              <div className="text-xs text-white/70">Nivel {profile.level} · {profile.points} pts</div>
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {menu.map((m) => {
            const active = pathname === m.to;
            return (
              <Link
                key={m.to}
                to={m.to}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-white/20 backdrop-blur eco-glow" : "hover:bg-white/10"}`}
              >
                <m.icon className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">{m.label}</span>
              </Link>
            );
          })}
        </nav>

        <button
          onClick={signOut}
          className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-white/10 transition"
        >
          <LogOut className="h-4.5 w-4.5" /> Cerrar sesión
        </button>
      </aside>

      {open && <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setOpen(false)} />}

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 backdrop-blur-lg bg-background/70 border-b border-border/50 h-14 flex items-center px-4 md:hidden">
          <button onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          <span className="ml-3 font-display font-bold">GreenZone</span>
        </header>
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <AchievementUnlockOverlay />
    </div>
  );
}
