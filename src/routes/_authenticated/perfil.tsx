import { createFileRoute } from "@tanstack/react-router";
import { useProfile } from "@/hooks/useProfile";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Trophy, Award, Flame, Star } from "lucide-react";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({ meta: [{ title: "Mi Perfil — GreenZone" }] }),
  component: PerfilPage,
});

const frames = [
  { code: "comun", name: "Eco Novato", req: "Nivel 1", cls: "frame-comun" },
  { code: "raro", name: "Eco Guardián", req: "Nivel 5", cls: "frame-raro" },
  { code: "epico", name: "Eco Héroe", req: "Nivel 10", cls: "frame-epico" },
  { code: "legendario", name: "Leyenda GreenZone", req: "Nivel 20", cls: "frame-legendario" },
  { code: "mitico", name: "Guardián Supremo", req: "Top #1", cls: "frame-mitico" },
];

function PerfilPage() {
  const { profile, update } = useProfile();
  const { data: unlocked } = useQuery({
    queryKey: ["user-achievements", profile?.id],
    queryFn: async () => {
      if (!profile) return [];
      const { data } = await supabase.from("user_achievements")
        .select("*, achievement:achievements(*)")
        .eq("user_id", profile.id);
      return data ?? [];
    },
    enabled: !!profile,
  });

  if (!profile) return <div className="text-center py-20">Cargando perfil...</div>;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl gradient-forest text-white p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 text-[10rem] opacity-15">🌿</div>
        <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className={`grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-leaf to-sky text-forest font-black text-4xl ${
            profile.profile_frame === "comun" ? "frame-comun" :
            profile.profile_frame === "raro" ? "frame-raro" :
            profile.profile_frame === "epico" ? "frame-epico" :
            profile.profile_frame === "legendario" ? "frame-legendario" : "frame-mitico"
          } animate-float`}>
            {profile.username?.[0]?.toUpperCase() ?? "G"}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="font-display text-3xl sm:text-4xl font-black">{profile.full_name || profile.username}</h1>
            <div className="text-white/80">@{profile.username}</div>
            <div className="mt-2 text-sm text-white/70">
              {profile.carrera} · {profile.facultad} · Paralelo {profile.paralelo}
            </div>
            <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2">
              <Badge icon={<Trophy className="h-3.5 w-3.5" />} text={`${profile.points} pts`} />
              <Badge icon={<Star className="h-3.5 w-3.5" />} text={`Nivel ${profile.level}`} />
              <Badge icon={<Flame className="h-3.5 w-3.5" />} text={`Racha ${profile.streak}d`} />
              <Badge icon={<Award className="h-3.5 w-3.5" />} text={`${unlocked?.length ?? 0} logros`} />
            </div>
          </div>
        </div>
      </div>

      {/* MARCOS */}
      <section>
        <h2 className="font-display text-2xl font-black mb-4">Marcos de Perfil</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {frames.map((f) => {
            const isActive = profile.profile_frame === f.code;
            const unlocked =
              f.code === "comun" ||
              (f.code === "raro" && profile.level >= 5) ||
              (f.code === "epico" && profile.level >= 10) ||
              (f.code === "legendario" && profile.level >= 20) ||
              (f.code === "mitico" && false); // top #1 - special
            return (
              <button
                key={f.code}
                disabled={!unlocked}
                onClick={() => update({ profile_frame: f.code })}
                className={`rounded-3xl p-4 bg-card text-center transition ${f.cls} ${isActive ? "ring-2 ring-primary" : ""} ${!unlocked ? "opacity-50 cursor-not-allowed" : "hover:-translate-y-1"}`}
              >
                <div className="text-4xl mb-2">{f.code === "mitico" ? "👑" : f.code === "legendario" ? "🏆" : f.code === "epico" ? "💎" : f.code === "raro" ? "🌿" : "🌱"}</div>
                <div className="font-bold text-sm">{f.name}</div>
                <div className="text-xs text-muted-foreground">{f.req}</div>
                {isActive && <div className="mt-1 text-xs font-bold text-primary">ACTIVO</div>}
              </button>
            );
          })}
        </div>
      </section>

      {/* Logros recientes */}
      <section>
        <h2 className="font-display text-2xl font-black mb-4">Logros Desbloqueados</h2>
        {(unlocked?.length ?? 0) === 0 ? (
          <div className="rounded-2xl bg-card border border-border p-8 text-center text-muted-foreground">
            Aún no has desbloqueado logros. ¡Empieza a jugar!
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {unlocked?.map((u: any) => (
              <div key={u.id} className={`rounded-2xl p-4 bg-card frame-${u.achievement.rarity}`}>
                <Trophy className="h-8 w-8 mx-auto mb-2 text-primary" />
                <div className="font-bold text-sm text-center">{u.achievement.name}</div>
                <div className="text-xs text-muted-foreground text-center">+{u.achievement.points}pts</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Badge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-semibold">
      {icon} {text}
    </span>
  );
}
