import { createFileRoute, Link } from "@tanstack/react-router";
import { Leaf, Sparkles, Trophy, Users, Gamepad2, Recycle } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UTMACH GreenZone — Guardianes de las Áreas Verdes" },
      { name: "description", content: "Únete a la aventura ecológica: misiones, minijuegos, logros y ranking global en la UTMACH." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen">
      {/* NAV */}
      <header className="sticky top-0 z-40 backdrop-blur-lg bg-background/70 border-b border-border/50">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl">
            <span className="grid h-10 w-10 place-items-center rounded-xl gradient-hero eco-shadow">
              <Leaf className="h-5 w-5 text-white" />
            </span>
            <span>GreenZone</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/auth" className="text-sm font-medium hover:text-primary transition">Iniciar sesión</Link>
            <Link to="/auth" search={{ mode: "signup" }} className="rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold eco-shadow hover:opacity-90 transition">
              Empezar
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 text-center relative">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-forest mb-6">
          <Sparkles className="h-3.5 w-3.5" /> UTMACH · Universidad Técnica de Machala
        </div>
        <h1 className="font-display text-5xl sm:text-7xl font-black leading-[1.05] max-w-4xl mx-auto">
          Sé un <span className="text-gradient-hero">Guardián Verde</span><br />del campus universitario
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          Convierte el cuidado del ambiente en una aventura gamificada. Completa misiones, juega minijuegos ecológicos, desbloquea logros y compite en el ranking global.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link to="/auth" search={{ mode: "signup" }} className="rounded-full gradient-hero text-white px-8 py-3.5 font-bold eco-glow hover:scale-105 transition">
            🌱 Unirme a GreenZone
          </Link>
          <Link to="/auth" className="rounded-full border-2 border-forest/20 bg-card px-8 py-3.5 font-semibold hover:border-primary transition">
            Ya tengo cuenta
          </Link>
        </div>

        {/* Floating leaves decor */}
        <div className="pointer-events-none absolute -top-6 left-8 text-6xl animate-float opacity-40">🌿</div>
        <div className="pointer-events-none absolute top-24 right-12 text-5xl animate-float opacity-40" style={{ animationDelay: "0.8s" }}>🍃</div>
        <div className="pointer-events-none absolute bottom-10 left-20 text-5xl animate-float opacity-30" style={{ animationDelay: "1.5s" }}>🌱</div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-6 pb-24 grid gap-4 md:grid-cols-3">
        {[
          { icon: Gamepad2, title: "7 Minijuegos", desc: "Limpieza de zonas, riego, clasificación de residuos y más." },
          { icon: Trophy, title: "20+ Logros", desc: "Desbloquea insignias con animaciones tipo videojuego." },
          { icon: Users, title: "Ranking Global", desc: "Compite por el título de Guardián Supremo." },
          { icon: Recycle, title: "Educación Real", desc: "Aprende buenas prácticas ambientales jugando." },
          { icon: Sparkles, title: "Marcos Épicos", desc: "5 rareza: Común, Raro, Épico, Legendario, Mítico." },
          { icon: Leaf, title: "Impacto UTMACH", desc: "Protege las áreas verdes de tu universidad." },
        ].map((f, i) => (
          <div key={i} className="rounded-3xl border border-border/60 bg-card p-6 hover:eco-shadow transition-all hover:-translate-y-1">
            <div className="grid h-12 w-12 place-items-center rounded-2xl gradient-hero eco-shadow mb-4">
              <f.icon className="h-6 w-6 text-white" />
            </div>
            <h3 className="font-bold text-lg mb-1">{f.title}</h3>
            <p className="text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        UTMACH GreenZone · Cuidando nuestras áreas verdes 🌳
      </footer>
    </div>
  );
}
