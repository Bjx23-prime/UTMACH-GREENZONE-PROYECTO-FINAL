import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/comunidad")({
  head: () => ({ meta: [{ title: "Comunidad — GreenZone" }] }),
  component: ComunidadPage,
});

function ComunidadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-black">Comunidad 🌍</h1>
        <p className="text-muted-foreground">Conecta con otros Guardianes de UTMACH GreenZone.</p>
      </div>
      <div className="rounded-3xl gradient-forest text-white p-10 text-center">
        <div className="text-6xl mb-4">🌱</div>
        <h2 className="font-display text-2xl font-black">Muy pronto</h2>
        <p className="text-white/85 mt-2">Foros, retos comunitarios, eventos y mucho más.</p>
      </div>
    </div>
  );
}
