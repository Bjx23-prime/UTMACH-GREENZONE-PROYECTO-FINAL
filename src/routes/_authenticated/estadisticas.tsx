import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell,
  LineChart, Line, CartesianGrid, Legend,
} from "recharts";
import { Trophy, Flame, Target, Sparkles, TrendingUp, Users, Leaf, Award, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/estadisticas")({
  head: () => ({ meta: [{ title: "Estadísticas — GreenZone" }] }),
  component: EstadisticasPage,
});

/* =============================================================
 * Hooks — everything self-refreshes when a mission/cleanup/achievement fires
 * ============================================================= */
const REFRESH = 20_000;

function useGlobalStats() {
  return useQuery({
    queryKey: ["stats", "global"],
    queryFn: async () => (await supabase.rpc("get_global_stats")).data as any,
    refetchInterval: REFRESH,
  });
}
function useUserRanking() {
  return useQuery({
    queryKey: ["stats", "users"],
    queryFn: async () => (await supabase.rpc("get_user_stats_ranking")).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}
function useZoneStats() {
  return useQuery({
    queryKey: ["stats", "zones"],
    queryFn: async () => (await supabase.rpc("get_zone_stats")).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}
function useMissionStats() {
  return useQuery({
    queryKey: ["stats", "missions"],
    queryFn: async () => (await supabase.rpc("get_mission_stats")).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}
function useAchievementStats() {
  return useQuery({
    queryKey: ["stats", "achievements"],
    queryFn: async () => (await supabase.rpc("get_achievement_stats")).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}
function useWeeklyMatrix(weekStart: string) {
  return useQuery({
    queryKey: ["stats", "weekly", weekStart],
    queryFn: async () => (await supabase.rpc("get_weekly_cleanup_matrix", { _week_start: weekStart })).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}
function useMyActivity() {
  return useQuery({
    queryKey: ["stats", "activity"],
    queryFn: async () => (await supabase.rpc("get_my_activity", { _limit: 25 })).data as any[] ?? [],
    refetchInterval: REFRESH,
  });
}

/* =============================================================
 * Utilities
 * ============================================================= */
const COLORS = { success: "#22C55E", warn: "#FACC15", danger: "#EF4444", info: "#38BDF8", forest: "#065F46" };
const PIE = ["#22C55E", "#38BDF8", "#FACC15", "#F97316", "#A78BFA", "#EF4444"];
const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function statusColor(status: string) {
  return status === "critica" ? "bg-red-500 text-white"
    : status === "contaminada" ? "bg-orange-500 text-white"
    : status === "limpia" ? "bg-emerald-500 text-white"
    : "bg-yellow-400 text-black";
}
function priorityColor(p: string) {
  return p === "critica" ? "text-red-600"
    : p === "alta" ? "text-orange-600"
    : p === "media" ? "text-yellow-600"
    : "text-emerald-600";
}
function fmtDate(iso?: string | null) {
  if (!iso) return "Nunca";
  const d = new Date(iso);
  return d.toLocaleDateString("es-EC", { day: "2-digit", month: "short", year: "numeric" });
}
function mondayOf(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dow = (d.getUTCDay() + 6) % 7; // 0=Mon
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

/* =============================================================
 * Page
 * ============================================================= */
function EstadisticasPage() {
  const [tab, setTab] = useState<"resumen" | "usuarios" | "zonas" | "misiones" | "logros" | "semanal">("resumen");
  const qc = useQueryClient();

  function refreshAll() {
    qc.invalidateQueries({ queryKey: ["stats"] });
  }

  const tabs = [
    { id: "resumen", label: "Resumen", icon: TrendingUp },
    { id: "usuarios", label: "Usuarios", icon: Users },
    { id: "zonas", label: "Zonas", icon: Leaf },
    { id: "misiones", label: "Misiones", icon: Target },
    { id: "logros", label: "Logros", icon: Award },
    { id: "semanal", label: "Tabla semanal", icon: Sparkles },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-black">Estadísticas 📊</h1>
          <p className="text-muted-foreground text-sm">Panel completo del ecosistema GreenZone. Se actualiza en tiempo real.</p>
        </div>
        <button onClick={refreshAll} className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-bold eco-shadow hover:scale-105 transition">
          <RefreshCw className="h-4 w-4" /> Actualizar
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const active = tab === t.id;
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                active ? "gradient-hero text-white eco-shadow" : "bg-card border border-border hover:border-primary"
              }`}>
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "resumen"  && <ResumenTab />}
      {tab === "usuarios" && <UsuariosTab />}
      {tab === "zonas"    && <ZonasTab />}
      {tab === "misiones" && <MisionesTab />}
      {tab === "logros"   && <LogrosTab />}
      {tab === "semanal"  && <SemanalTab />}
    </div>
  );
}

/* =============================================================
 * Resumen — Global KPIs + activity feed
 * ============================================================= */
function ResumenTab() {
  const { data: g } = useGlobalStats();
  const { data: act = [] } = useMyActivity();
  const { profile } = useProfile();

  const kpis = [
    { label: "Usuarios", v: g?.total_users ?? 0, emoji: "👥", tint: "gradient-hero" },
    { label: "Puntos totales", v: (g?.total_points ?? 0).toLocaleString(), emoji: "🏆", tint: "gradient-sun" },
    { label: "Promedio pts/usuario", v: g?.avg_points ?? 0, emoji: "📈", tint: "bg-gradient-to-br from-sky-400 to-indigo-500" },
    { label: "Limpiezas totales", v: g?.total_cleanups ?? 0, emoji: "🧹", tint: "bg-gradient-to-br from-emerald-400 to-teal-600" },
    { label: "Residuos eliminados", v: g?.total_waste_removed ?? 0, emoji: "🗑️", tint: "bg-gradient-to-br from-amber-400 to-orange-600" },
    { label: "Misiones completadas", v: g?.total_missions_completed ?? 0, emoji: "🎯", tint: "bg-gradient-to-br from-indigo-400 to-purple-600" },
    { label: "Logros desbloqueados", v: `${g?.total_achievements_unlocked ?? 0}/${g?.total_achievements_available ?? 0}`, emoji: "🏅", tint: "bg-gradient-to-br from-rose-400 to-pink-600" },
    { label: "Limpieza del campus", v: `${g?.campus_cleanliness_pct ?? 0}%`, emoji: "🌍", tint: "bg-gradient-to-br from-lime-400 to-green-600" },
  ];

  const promedios = [
    { label: "Prom. limpiezas / día", v: g?.avg_cleanups_per_day ?? 0 },
    { label: "Prom. pts / limpieza", v: g?.avg_points_per_cleanup ?? 0 },
    { label: "Prom. tiempo (s)", v: g?.avg_cleanup_seconds ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl bg-card border border-border p-4">
            <div className={`grid h-10 w-10 place-items-center rounded-xl ${k.tint} eco-shadow mb-2 text-lg`}>{k.emoji}</div>
            <div className="text-2xl font-black font-display">{k.v}</div>
            <div className="text-xs text-muted-foreground font-medium">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {promedios.map((p) => (
          <div key={p.label} className="rounded-2xl bg-card border border-border p-5">
            <div className="text-xs text-muted-foreground font-semibold">{p.label}</div>
            <div className="text-3xl font-black font-display mt-1">{p.v}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-3"><TrendingUp className="h-4 w-4 text-primary" /><h3 className="font-black">Tu progreso</h3></div>
          <div className="grid grid-cols-2 gap-3">
            <MiniStat label="Nivel" value={profile?.level ?? 1} icon="⭐" />
            <MiniStat label="Puntos" value={profile?.points ?? 0} icon="🏆" />
            <MiniStat label="Racha" value={`${profile?.streak ?? 0}d`} icon="🔥" />
            <MiniStat label="XP" value={profile?.experience ?? 0} icon="✨" />
          </div>
        </div>

        <div className="rounded-3xl bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-3"><Sparkles className="h-4 w-4 text-primary" /><h3 className="font-black">Actividad reciente</h3></div>
          {act.length === 0 && <div className="text-sm text-muted-foreground">Aún no tienes actividad registrada.</div>}
          <ul className="space-y-2 max-h-80 overflow-auto">
            {act.map((a: any, i: number) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <span className="text-xl">{a.kind === "limpieza" ? "🧹" : a.kind === "mision" ? "🎯" : "🏆"}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{a.label}</div>
                  <div className="text-xs text-muted-foreground">{fmtDate(a.created_at)}</div>
                </div>
                <span className="text-sm font-black text-primary">+{a.score}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: React.ReactNode; icon: string }) {
  return (
    <div className="rounded-2xl bg-muted/50 p-3">
      <div className="text-xl">{icon}</div>
      <div className="text-2xl font-black font-display">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

/* =============================================================
 * Usuarios
 * ============================================================= */
function UsuariosTab() {
  const { data = [] } = useUserRanking();

  const winners = useMemo(() => {
    if (data.length === 0) return null;
    const byPoints    = [...data].sort((a: any, b: any) => b.points - a.points)[0];
    const byCleanups  = [...data].sort((a: any, b: any) => Number(b.cleanups_count) - Number(a.cleanups_count))[0];
    const byStreak    = [...data].sort((a: any, b: any) => b.streak - a.streak)[0];
    const byMissions  = [...data].sort((a: any, b: any) => Number(b.missions_count) - Number(a.missions_count))[0];
    return { byPoints, byCleanups, byStreak, byMissions };
  }, [data]);

  const chartData = data.slice(0, 8).map((u: any) => ({ name: u.username, puntos: u.points }));

  return (
    <div className="space-y-5">
      {winners && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <WinnerCard title="Más puntos" emoji="🏆" name={winners.byPoints.username} value={`${winners.byPoints.points} pts`} />
          <WinnerCard title="Más limpiezas" emoji="🧹" name={winners.byCleanups.username} value={`${winners.byCleanups.cleanups_count} limpiezas`} />
          <WinnerCard title="Mejor racha" emoji="🔥" name={winners.byStreak.username} value={`${winners.byStreak.streak} días`} />
          <WinnerCard title="Más misiones" emoji="🎯" name={winners.byMissions.username} value={`${winners.byMissions.missions_count} misiones`} />
        </div>
      )}

      <div className="rounded-3xl bg-card border border-border p-5">
        <h3 className="font-black mb-3">Top usuarios por puntos</h3>
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="puntos" fill={COLORS.success} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-3xl bg-card border border-border overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-black">Ranking completo · {data.length} usuarios</h3>
          <p className="text-xs text-muted-foreground">Participación calculada sobre el total de puntos acumulados.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">#</th>
                <th className="text-left px-4 py-3">Usuario</th>
                <th className="text-right px-4 py-3">Puntos</th>
                <th className="text-right px-4 py-3">Nivel</th>
                <th className="text-right px-4 py-3">Racha</th>
                <th className="text-right px-4 py-3">Limpiezas</th>
                <th className="text-right px-4 py-3">Misiones</th>
                <th className="text-right px-4 py-3">Logros</th>
                <th className="text-right px-4 py-3">Participación</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u: any, i: number) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="px-4 py-2 font-black">{i + 1}</td>
                  <td className="px-4 py-2 font-semibold">{u.username}<div className="text-xs text-muted-foreground">{u.full_name}</div></td>
                  <td className="px-4 py-2 text-right font-black text-primary">{u.points}</td>
                  <td className="px-4 py-2 text-right">{u.level}</td>
                  <td className="px-4 py-2 text-right">{u.streak}🔥</td>
                  <td className="px-4 py-2 text-right">{u.cleanups_count}</td>
                  <td className="px-4 py-2 text-right">{u.missions_count}</td>
                  <td className="px-4 py-2 text-right">{u.achievements_count}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${Math.min(100, Number(u.participation_pct))}%` }} />
                      </div>
                      <span className="text-xs font-bold">{u.participation_pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">Sin datos aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WinnerCard({ title, emoji, name, value }: { title: string; emoji: string; name: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">{emoji} {title}</div>
      <div className="mt-1 font-display font-black text-lg truncate">{name}</div>
      <div className="text-xs text-primary font-bold">{value}</div>
    </div>
  );
}

/* =============================================================
 * Zonas
 * ============================================================= */
function ZonasTab() {
  const { data = [] } = useZoneStats();
  const { data: g } = useGlobalStats();

  const highlights = useMemo(() => {
    if (data.length === 0) return null;
    const dirtiest    = [...data].sort((a: any, b: any) => b.waste_pct - a.waste_pct)[0];
    const cleanest    = [...data].sort((a: any, b: any) => b.cleanliness_pct - a.cleanliness_pct)[0];
    const mostInterv  = [...data].sort((a: any, b: any) => b.interventions_count - a.interventions_count)[0];
    const mostNeeded  = [...data].sort((a: any, b: any) =>
      (b.priority === "critica" ? 3 : b.priority === "alta" ? 2 : b.priority === "media" ? 1 : 0)
      - (a.priority === "critica" ? 3 : a.priority === "alta" ? 2 : a.priority === "media" ? 1 : 0))[0];
    return { dirtiest, cleanest, mostInterv, mostNeeded };
  }, [data]);

  const cleanlinessData = data.map((z: any) => ({ name: z.name, limpieza: Number(z.cleanliness_pct), residuos: Number(z.waste_pct) }));

  return (
    <div className="space-y-5">
      {highlights && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <WinnerCard title="Más contaminada" emoji="⚠️" name={highlights.dirtiest.name} value={`${Math.round(highlights.dirtiest.waste_pct)}% residuos`} />
          <WinnerCard title="Más limpia" emoji="✨" name={highlights.cleanest.name} value={`${Math.round(highlights.cleanest.cleanliness_pct)}% limpieza`} />
          <WinnerCard title="Más intervenida" emoji="🛠️" name={highlights.mostInterv.name} value={`${highlights.mostInterv.interventions_count} intervenciones`} />
          <WinnerCard title="Mayor necesidad" emoji="🚨" name={highlights.mostNeeded.name} value={`prioridad ${highlights.mostNeeded.priority}`} />
          <div className="rounded-2xl gradient-hero text-white p-4">
            <div className="text-xs opacity-90 font-semibold">🌍 Campus</div>
            <div className="mt-1 font-display font-black text-2xl">{g?.campus_cleanliness_pct ?? 0}%</div>
            <div className="text-xs opacity-90">limpieza global</div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-card border border-border p-5">
          <h3 className="font-black mb-3">Limpieza vs residuos por zona</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={cleanlinessData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="limpieza" fill={COLORS.success} radius={[6, 6, 0, 0]} />
                <Bar dataKey="residuos" fill={COLORS.danger} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-3xl bg-card border border-border p-5">
          <h3 className="font-black mb-3">Distribución de intervenciones</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.map((z: any) => ({ name: z.name, value: z.interventions_count || 0 }))}
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40} paddingAngle={3} dataKey="value" label>
                  {data.map((_: any, i: number) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.map((z: any) => (
          <div key={z.id} className="rounded-3xl bg-card border border-border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-black text-lg">{z.name}</h4>
                <div className={`text-xs font-bold ${priorityColor(z.priority)}`}>Prioridad: {z.priority}</div>
              </div>
              <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${statusColor(z.status)}`}>{z.status}</span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1"><span>Limpieza</span><span className="font-bold">{Math.round(z.cleanliness_pct)}%</span></div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${z.cleanliness_pct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs mb-1"><span>Residuos</span><span className="font-bold">{Math.round(z.waste_pct)}%</span></div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-red-500" style={{ width: `${z.waste_pct}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-muted/50 p-2"><div className="text-muted-foreground">Limpiezas</div><div className="font-black text-base">{z.cleanups_count}</div></div>
              <div className="rounded-xl bg-muted/50 p-2"><div className="text-muted-foreground">Intervenciones</div><div className="font-black text-base">{z.interventions_count}</div></div>
            </div>
            <div className="text-[11px] text-muted-foreground">Última limpieza: {fmtDate(z.last_cleaned_at)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =============================================================
 * Misiones
 * ============================================================= */
function MisionesTab() {
  const { data = [] } = useMissionStats();

  const totals = useMemo(() => {
    const plays     = data.reduce((s: number, m: any) => s + Number(m.plays), 0);
    const successes = data.reduce((s: number, m: any) => s + Number(m.successes), 0);
    const failures  = data.reduce((s: number, m: any) => s + Number(m.failures), 0);
    const avg       = data.length ? (data.reduce((s: number, m: any) => s + Number(m.avg_seconds), 0) / data.length).toFixed(1) : 0;
    const mostPlayed = [...data].sort((a: any, b: any) => Number(b.plays) - Number(a.plays))[0];
    const bestPct    = [...data].sort((a: any, b: any) => Number(b.success_pct) - Number(a.success_pct))[0];
    return { plays, successes, failures, avg, mostPlayed, bestPct, pct: plays ? Math.round((successes / plays) * 100) : 0 };
  }, [data]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="Completadas" value={totals.successes} icon="✅" />
        <MiniStat label="Fallidas" value={totals.failures} icon="❌" />
        <MiniStat label="Éxito" value={`${totals.pct}%`} icon="🎯" />
        <MiniStat label="Tiempo prom." value={`${totals.avg}s`} icon="⏱️" />
      </div>

      {totals.mostPlayed && (
        <div className="grid md:grid-cols-2 gap-3">
          <WinnerCard title="Minijuego más jugado" emoji="🎮" name={totals.mostPlayed.game_code} value={`${totals.mostPlayed.plays} partidas`} />
          <WinnerCard title="Mayor % éxito" emoji="🥇" name={totals.bestPct.game_code} value={`${totals.bestPct.success_pct}%`} />
        </div>
      )}

      <div className="rounded-3xl bg-card border border-border p-5">
        <h3 className="font-black mb-3">Desempeño por minijuego</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={data.map((m: any) => ({
              name: m.game_code, éxitos: Number(m.successes), fallidas: Number(m.failures),
            }))}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="éxitos" stackId="a" fill={COLORS.success} radius={[6, 6, 0, 0]} />
              <Bar dataKey="fallidas" stackId="a" fill={COLORS.danger} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-3xl bg-card border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Minijuego</th>
                <th className="text-right px-4 py-3">Jugadas</th>
                <th className="text-right px-4 py-3">Éxitos</th>
                <th className="text-right px-4 py-3">Fallidas</th>
                <th className="text-right px-4 py-3">% éxito</th>
                <th className="text-right px-4 py-3">Tiempo prom.</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m: any) => (
                <tr key={m.game_code} className="border-t border-border">
                  <td className="px-4 py-2 font-semibold">{m.game_code}</td>
                  <td className="px-4 py-2 text-right">{m.plays}</td>
                  <td className="px-4 py-2 text-right text-emerald-600 font-bold">{m.successes}</td>
                  <td className="px-4 py-2 text-right text-red-600 font-bold">{m.failures}</td>
                  <td className="px-4 py-2 text-right font-black">{m.success_pct}%</td>
                  <td className="px-4 py-2 text-right">{m.avg_seconds}s</td>
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Sin datos aún.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =============================================================
 * Logros
 * ============================================================= */
function LogrosTab() {
  const { data = [] } = useAchievementStats();

  const totals = useMemo(() => {
    const total = data.length;
    const unlocked = data.filter((a: any) => Number(a.unlocks) > 0).length;
    const hardest = [...data].filter((a: any) => Number(a.unlocks) > 0).sort((a: any, b: any) => Number(a.unlock_pct) - Number(b.unlock_pct))[0]
                 ?? [...data].sort((a: any, b: any) => Number(a.unlocks) - Number(b.unlocks))[0];
    return { total, unlocked, hardest };
  }, [data]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <MiniStat label="Disponibles" value={totals.total} icon="🏅" />
        <MiniStat label="Alguna vez desbloqueados" value={totals.unlocked} icon="🎉" />
        {totals.hardest && (
          <div className="rounded-2xl bg-card border border-border p-4">
            <div className="text-xs text-muted-foreground font-semibold">🔒 Logro más difícil</div>
            <div className="font-display font-black text-lg mt-1 truncate">{totals.hardest.name}</div>
            <div className="text-xs text-primary font-bold">{totals.hardest.unlock_pct}% de usuarios</div>
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-card border border-border p-5">
        <h3 className="font-black mb-3">% de desbloqueo por logro</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={data.map((a: any) => ({ name: a.name, pct: Number(a.unlock_pct) }))} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={100} />
              <Tooltip />
              <Bar dataKey="pct" fill={COLORS.info} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-3xl bg-card border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Logro</th>
                <th className="text-left px-4 py-3">Rareza</th>
                <th className="text-right px-4 py-3">Puntos</th>
                <th className="text-right px-4 py-3">Usuarios</th>
                <th className="text-right px-4 py-3">% desbloqueo</th>
              </tr>
            </thead>
            <tbody>
              {data.map((a: any) => (
                <tr key={a.id} className="border-t border-border">
                  <td className="px-4 py-2 font-semibold">{a.name}</td>
                  <td className="px-4 py-2"><span className="text-xs px-2 py-0.5 rounded-full bg-muted font-bold uppercase">{a.rarity}</span></td>
                  <td className="px-4 py-2 text-right">{a.points}</td>
                  <td className="px-4 py-2 text-right font-black">{a.unlocks}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${Math.min(100, Number(a.unlock_pct))}%` }} />
                      </div>
                      <span className="text-xs font-bold">{a.unlock_pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =============================================================
 * Tabla semanal
 * ============================================================= */
function SemanalTab() {
  const [offset, setOffset] = useState(0); // weeks from current
  const weekStart = useMemo(() => {
    const now = new Date();
    now.setDate(now.getDate() + offset * 7);
    return mondayOf(now);
  }, [offset]);

  const { data = [] } = useWeeklyMatrix(weekStart);

  // Reshape: zones × 7 days
  const zonesMap = useMemo(() => {
    const map = new Map<string, { name: string; days: number[] }>();
    for (const row of data as any[]) {
      const cur = map.get(row.zone_id) ?? { name: row.zone_name, days: Array(7).fill(0) };
      cur.days[row.day_offset] = Number(row.cleanups);
      map.set(row.zone_id, cur);
    }
    return Array.from(map.values());
  }, [data]);

  const totalCells = zonesMap.length * 7;
  const cleanedCells = zonesMap.reduce((s, z) => s + z.days.filter((n) => n > 0).length, 0);
  const compliance = totalCells ? Math.round((cleanedCells / totalCells) * 100) : 0;

  // Line chart of cleanups per day
  const perDay = DAYS.map((label, i) => ({
    day: label.slice(0, 3),
    limpiezas: zonesMap.reduce((s, z) => s + (z.days[i] ?? 0), 0),
  }));

  const wsDate = new Date(weekStart + "T00:00:00Z");
  const weDate = new Date(wsDate); weDate.setUTCDate(weDate.getUTCDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString("es-EC", { day: "2-digit", month: "short" });

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-card border border-border p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-black text-lg">Semana del {fmt(wsDate)} al {fmt(weDate)}</h3>
            <p className="text-xs text-muted-foreground">✅ zona limpiada ese día · ❌ zona no limpiada</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setOffset(offset - 1)} className="rounded-full bg-muted p-2 hover:bg-muted/70"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setOffset(0)} disabled={offset === 0}
              className={`rounded-full px-3 py-1 text-xs font-bold ${offset === 0 ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"}`}>Actual</button>
            <button onClick={() => setOffset(offset + 1)} disabled={offset >= 0}
              className="rounded-full bg-muted p-2 hover:bg-muted/70 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="text-left px-3 py-2 text-xs uppercase text-muted-foreground">Zona</th>
                {DAYS.map((d) => (
                  <th key={d} className="text-center px-3 py-2 text-xs uppercase text-muted-foreground">{d.slice(0, 3)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zonesMap.map((z, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2 font-bold">{z.name}</td>
                  {z.days.map((n, di) => (
                    <td key={di} className="text-center px-3 py-2">
                      <div className={`inline-flex flex-col items-center gap-0.5`}>
                        <span className="text-2xl">{n > 0 ? "✅" : "❌"}</span>
                        {n > 0 && <span className="text-[10px] font-bold text-primary">×{n}</span>}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
              {zonesMap.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">Sin zonas.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
            <div className={`h-full ${compliance >= 70 ? "bg-emerald-500" : compliance >= 40 ? "bg-yellow-500" : "bg-red-500"}`} style={{ width: `${compliance}%` }} />
          </div>
          <div className="text-sm font-black">Cumplimiento semanal: {compliance}%</div>
        </div>
      </div>

      <div className="rounded-3xl bg-card border border-border p-5">
        <h3 className="font-black mb-3">Limpiezas por día</h3>
        <div className="h-56">
          <ResponsiveContainer>
            <LineChart data={perDay}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="limpiezas" stroke={COLORS.forest} strokeWidth={3} dot={{ r: 5, fill: COLORS.success }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
