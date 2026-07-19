import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/recompensas")({
  head: () => ({ meta: [{ title: "Recompensas — GreenZone" }] }),
  component: () => (
    <div className="space-y-4">
      <h1 className="font-display text-3xl sm:text-4xl font-black">Recompensas 🎁</h1>
      <div className="rounded-3xl gradient-sun p-10 text-center text-white">
        <div className="text-6xl mb-3">🎁</div>
        <h2 className="font-display text-2xl font-black">Muy pronto</h2>
        <p className="text-white/85">Canjea tus puntos por recompensas reales de UTMACH.</p>
      </div>
    </div>
  ),
});
