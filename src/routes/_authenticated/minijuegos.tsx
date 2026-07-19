import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/minijuegos")({
  head: () => ({ meta: [{ title: "Minijuegos — GreenZone" }] }),
  component: MinijuegosPage,
});

function MinijuegosPage() {
  const games = [
    { to: "/limpieza", title: "Limpieza de Zonas", desc: "Recoge basura contra reloj", emoji: "🧹" },
    { to: "/misiones", title: "Misiones Diarias", desc: "6 minijuegos ecológicos", emoji: "🎯" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Minijuegos 🎮</h1>
        <p className="text-muted-foreground">Aprende jugando: cada minijuego suma puntos y desbloquea logros.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {games.map((g) => (
          <Link key={g.to} to={g.to as any} className="rounded-3xl bg-card border border-border p-6 hover:eco-shadow hover:-translate-y-1 transition flex items-center gap-4">
            <div className="text-5xl">{g.emoji}</div>
            <div>
              <div className="font-display font-black text-xl">{g.title}</div>
              <div className="text-sm text-muted-foreground">{g.desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
