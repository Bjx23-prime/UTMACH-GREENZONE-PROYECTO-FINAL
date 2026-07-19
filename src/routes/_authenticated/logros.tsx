import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { Trophy, Lock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/logros")({
  head: () => ({ meta: [{ title: "Logros — GreenZone" }] }),
  component: LogrosPage,
});

function LogrosPage() {
  const { profile } = useProfile();
  const { data: all } = useQuery({
    queryKey: ["achievements"],
    queryFn: async () => (await supabase.from("achievements").select("*").order("points")).data ?? [],
  });
  const { data: mine } = useQuery({
    queryKey: ["user-achievements", profile?.id],
    queryFn: async () => {
      if (!profile) return [];
      return (await supabase.from("user_achievements").select("achievement_id").eq("user_id", profile.id)).data ?? [];
    },
    enabled: !!profile,
  });
  const unlockedSet = new Set(mine?.map((m: any) => m.achievement_id) ?? []);

  const byRarity: Record<string, any[]> = { mitico: [], legendario: [], epico: [], raro: [], comun: [] };
  (all ?? []).forEach((a: any) => byRarity[a.rarity]?.push(a));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Logros 🏆</h1>
        <p className="text-muted-foreground">{unlockedSet.size} de {all?.length ?? 0} desbloqueados</p>
      </div>

      {(["mitico", "legendario", "epico", "raro", "comun"] as const).map((r) => {
        const list = byRarity[r] ?? [];
        if (!list.length) return null;
        return (
          <section key={r}>
            <h2 className="font-display text-2xl font-black uppercase tracking-wide mb-4">{r}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {list.map((a: any) => {
                const unlocked = unlockedSet.has(a.id);
                return (
                  <div key={a.id} className={`rounded-3xl p-4 bg-card frame-${r} text-center transition ${unlocked ? "hover:-translate-y-1" : "opacity-50 grayscale"}`}>
                    <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-primary/30 to-secondary/30 mb-2">
                      {unlocked ? <Trophy className="h-8 w-8 text-primary" /> : <Lock className="h-6 w-6 text-muted-foreground" />}
                    </div>
                    <div className="font-bold text-sm">{a.name}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{a.description}</div>
                    <div className="mt-2 text-xs font-black text-primary">+{a.points}pts</div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
