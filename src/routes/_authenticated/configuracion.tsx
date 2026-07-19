import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";

export const Route = createFileRoute("/_authenticated/configuracion")({
  head: () => ({ meta: [{ title: "Configuración — GreenZone" }] }),
  component: ConfigPage,
});

function ConfigPage() {
  const { profile } = useProfile();
  const navigate = useNavigate();
  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-black">Configuración ⚙️</h1>
      <div className="rounded-3xl bg-card border border-border p-6 space-y-3">
        <Row k="Usuario" v={profile?.username ?? "—"} />
        <Row k="Nombre completo" v={profile?.full_name ?? "—"} />
        <Row k="Carrera" v={profile?.carrera ?? "—"} />
        <Row k="Facultad" v={profile?.facultad ?? "—"} />
        <Row k="Paralelo" v={profile?.paralelo ?? "—"} />
      </div>
      <button onClick={signOut} className="rounded-full bg-destructive text-destructive-foreground px-6 py-3 font-bold hover:opacity-90 transition">
        Cerrar sesión
      </button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between py-2 border-b border-border last:border-0"><span className="text-muted-foreground">{k}</span><span className="font-semibold">{v}</span></div>;
}
