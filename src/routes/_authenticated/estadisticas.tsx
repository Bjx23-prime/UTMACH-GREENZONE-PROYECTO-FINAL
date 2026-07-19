import { createFileRoute } from "@tanstack/react-router";
import { useProfile } from "@/hooks/useProfile";

export const Route = createFileRoute("/_authenticated/estadisticas")({
  head: () => ({ meta: [{ title: "Estadísticas — GreenZone" }] }),
  component: EstadisticasPage,
});

function EstadisticasPage() {
  const { profile } = useProfile();
  const stats = [
    { label: "Puntos totales", v: profile?.points ?? 0, emoji: "🏆" },
    { label: "Nivel", v: profile?.level ?? 1, emoji: "⭐" },
    { label: "Experiencia", v: profile?.experience ?? 0, emoji: "✨" },
    { label: "Racha", v: `${profile?.streak ?? 0} días`, emoji: "🔥" },
  ];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-black">Estadísticas 📊</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-3xl bg-card border border-border p-5">
            <div className="text-3xl mb-2">{s.emoji}</div>
            <div className="text-3xl font-black font-display">{s.v}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
