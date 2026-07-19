import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Crown, Trophy, Medal } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ranking")({
  head: () => ({ meta: [{ title: "Ranking Global — GreenZone" }] }),
  component: RankingPage,
});

function RankingPage() {
  const { data: top } = useQuery({
    queryKey: ["ranking"],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, username, full_name, points, level, carrera, profile_frame")
        .order("points", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  const podium = top?.slice(0, 3) ?? [];
  const rest = top?.slice(3) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Ranking Global 👑</h1>
        <p className="text-muted-foreground">Los mejores Guardianes UTMACH GreenZone.</p>
      </div>

      {/* PODIUM */}
      <div className="grid grid-cols-3 gap-3 items-end">
        <PodiumSlot user={podium[1]} pos={2} color="from-slate-300 to-slate-500" icon={<Medal className="h-6 w-6 text-white" />} height="h-32" title="Guardián Legendario" />
        <PodiumSlot user={podium[0]} pos={1} color="from-amber-300 to-orange-500" icon={<Crown className="h-6 w-6 text-white" />} height="h-44" title="Guardián Supremo" isTop />
        <PodiumSlot user={podium[2]} pos={3} color="from-orange-400 to-rose-600" icon={<Trophy className="h-6 w-6 text-white" />} height="h-24" title="Eco Héroe" />
      </div>

      {/* LIST */}
      <div className="rounded-3xl bg-card border border-border overflow-hidden">
        {rest.length === 0 && <div className="p-8 text-center text-muted-foreground">Aún no hay más Guardianes.</div>}
        {rest.map((u, i) => (
          <div key={u.id} className="flex items-center gap-4 p-4 border-b border-border last:border-0 hover:bg-muted/40 transition">
            <div className="text-lg font-black w-8 text-muted-foreground">#{i + 4}</div>
            <div className="grid h-10 w-10 place-items-center rounded-full gradient-hero text-white font-black">
              {u.username?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate">{u.full_name || u.username}</div>
              <div className="text-xs text-muted-foreground truncate">{u.carrera || "—"} · Nivel {u.level}</div>
            </div>
            <div className="text-right">
              <div className="font-display font-black text-primary">{u.points}</div>
              <div className="text-xs text-muted-foreground">pts</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PodiumSlot({ user, pos, color, icon, height, title, isTop }: any) {
  if (!user) {
    return <div className={`rounded-t-3xl bg-muted ${height} grid place-items-center opacity-40`}><span className="text-3xl">?</span></div>;
  }
  return (
    <div className="text-center">
      <div className={`grid h-16 w-16 mx-auto place-items-center rounded-full bg-gradient-to-br ${color} eco-glow text-white font-black text-2xl mb-2 ${isTop ? "frame-mitico animate-float" : "frame-legendario"}`}>
        {user.username?.[0]?.toUpperCase()}
      </div>
      <div className="font-bold text-sm truncate px-1">{user.full_name || user.username}</div>
      <div className="text-xs text-muted-foreground mb-2">{user.points}pts</div>
      <div className={`rounded-t-3xl bg-gradient-to-t ${color} ${height} grid place-items-center relative eco-shadow`}>
        <div className="text-center text-white">
          {icon}
          <div className="font-black text-2xl mt-1">#{pos}</div>
          <div className="text-[10px] font-bold uppercase tracking-widest">{title}</div>
        </div>
      </div>
    </div>
  );
}
