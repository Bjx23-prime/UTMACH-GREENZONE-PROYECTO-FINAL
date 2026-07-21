import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { deleteMyAccount } from "@/lib/account.functions";
import { AlertTriangle, Trash2, X, ShieldAlert, Loader2, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/configuracion")({
  head: () => ({ meta: [{ title: "Configuración — GreenZone" }] }),
  component: ConfigPage,
});

function ConfigPage() {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const [showDelete, setShowDelete] = useState(false);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-black">Configuración ⚙️</h1>

      <section className="rounded-3xl bg-card border border-border p-6 space-y-3">
        <h2 className="font-display font-black text-xl mb-2">Cuenta</h2>
        <Row k="Usuario" v={profile?.username ?? "—"} />
        <Row k="Nombre completo" v={profile?.full_name ?? "—"} />
        <Row k="Carrera" v={profile?.carrera ?? "—"} />
        <Row k="Facultad" v={profile?.facultad ?? "—"} />
        <Row k="Paralelo" v={profile?.paralelo ?? "—"} />
      </section>

      <div className="flex flex-wrap gap-3">
        <button onClick={signOut} className="rounded-full bg-muted text-foreground px-6 py-3 font-bold hover:opacity-90 transition">
          Cerrar sesión
        </button>
      </div>

      {/* DANGER ZONE */}
      <section className="rounded-3xl border-2 border-destructive/40 bg-destructive/5 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-destructive/15 text-destructive">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display font-black text-xl text-destructive">Zona de peligro</h2>
            <p className="text-xs text-muted-foreground">Acciones irreversibles sobre tu cuenta.</p>
          </div>
        </div>

        <button
          onClick={() => setShowDelete(true)}
          className="inline-flex items-center gap-2 rounded-full bg-destructive text-destructive-foreground px-5 py-2.5 font-bold hover:opacity-90 transition shadow-lg shadow-destructive/30"
        >
          <Trash2 className="h-4 w-4" /> 🗑️ Eliminar Cuenta
        </button>
      </section>

      {showDelete && profile && (
        <DeleteAccountModal
          username={profile.username}
          onClose={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-semibold">{v}</span>
    </div>
  );
}

function DeleteAccountModal({ username, onClose }: { username: string; onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [typedWord, setTypedWord] = useState("");
  const [typedUsername, setTypedUsername] = useState("");
  const [countdown, setCountdown] = useState(5);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const deleteFn = useServerFn(deleteMyAccount);

  // Countdown for step 4
  useEffect(() => {
    if (step !== 4) return;
    setCountdown(5);
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [step]);

  function cancelAndClose(msg?: string) {
    if (msg) toast.error(msg);
    onClose();
  }

  async function confirmFinal() {
    if (countdown > 0) return;
    setLoading(true);
    try {
      await deleteFn({ data: { username: typedUsername } });
      toast.success("✅ Cuenta eliminada correctamente.");
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      navigate({ to: "/", replace: true });
    } catch (err: any) {
      const msg = err?.message ?? "";
      if (msg.includes("401") || msg.toLowerCase().includes("usuario")) {
        toast.error("❌ El nombre de usuario no coincide. Cuenta no eliminada.");
      } else {
        toast.error("No se pudo eliminar la cuenta. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center p-4 bg-black/70 backdrop-blur animate-pop-in">
      <div className="w-full max-w-md rounded-3xl bg-card border-2 border-destructive/40 overflow-hidden eco-shadow">
        <div className="bg-gradient-to-r from-rose-500 to-red-700 p-5 text-white flex items-start justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6" />
            <div>
              <div className="text-xs uppercase tracking-widest font-bold opacity-90">Paso {step} de 4</div>
              <h3 className="font-display text-xl font-black">Eliminar cuenta</h3>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/20 hover:bg-white/30 p-2" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress dots */}
        <div className="flex gap-1.5 px-6 pt-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition ${n <= step ? "bg-destructive" : "bg-muted"}`}
            />
          ))}
        </div>

        <div className="p-6 space-y-4">
          {step === 1 && (
            <>
              <p className="text-sm font-semibold">⚠️ Estás a punto de eliminar tu cuenta.</p>
              <p className="text-sm text-muted-foreground">
                Esta acción es <strong>permanente</strong> y eliminará:
              </p>
              <ul className="text-sm grid grid-cols-2 gap-1 text-muted-foreground">
                {["Perfil", "Puntos", "Logros", "Insignias", "Marcos de perfil", "Historial", "Estadísticas", "Progreso de misiones", "Posición en rankings"].map((x) => (
                  <li key={x} className="inline-flex items-center gap-1.5">• {x}</li>
                ))}
              </ul>
              <div className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive font-bold">
                Esta acción NO se puede deshacer.
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={onClose} className="flex-1 rounded-full bg-muted px-4 py-2.5 font-bold hover:opacity-90 transition">
                  Cancelar
                </button>
                <button onClick={() => setStep(2)} className="flex-1 rounded-full bg-destructive text-destructive-foreground px-4 py-2.5 font-bold hover:opacity-90 transition">
                  Continuar
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm">Para evitar eliminaciones accidentales, escribe la palabra:</p>
              <div className="rounded-xl bg-muted p-3 text-center font-mono font-black text-destructive tracking-widest">
                ELIMINAR
              </div>
              <input
                value={typedWord}
                onChange={(e) => setTypedWord(e.target.value)}
                placeholder="Escribe ELIMINAR"
                className="w-full rounded-xl border-2 border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-destructive transition font-mono"
                autoFocus
              />
              <div className="flex gap-2 pt-1">
                <button onClick={onClose} className="flex-1 rounded-full bg-muted px-4 py-2.5 font-bold">
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    if (typedWord.trim() !== "ELIMINAR") {
                      cancelAndClose("❌ Eliminación cancelada. La palabra no coincide.");
                      return;
                    }
                    setStep(3);
                  }}
                  className="flex-1 rounded-full bg-destructive text-destructive-foreground px-4 py-2.5 font-bold"
                >
                  Continuar
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p className="text-sm">
                Escribe tu <strong>nombre de usuario</strong> para confirmar la eliminación de la cuenta.
              </p>
              <div className="rounded-xl bg-muted p-3 text-center font-mono font-black text-foreground tracking-wider">
                {username}
              </div>
              <input
                value={typedUsername}
                onChange={(e) => setTypedUsername(e.target.value)}
                placeholder="Tu nombre de usuario"
                className="w-full rounded-xl border-2 border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-destructive transition font-mono"
                autoFocus
                autoComplete="off"
              />
              <div className="flex gap-2 pt-1">
                <button onClick={onClose} className="flex-1 rounded-full bg-muted px-4 py-2.5 font-bold">
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    if (typedUsername.trim() !== username) {
                      cancelAndClose("❌ Eliminación cancelada. El nombre de usuario no coincide.");
                      return;
                    }
                    setStep(4);
                  }}
                  className="flex-1 rounded-full bg-destructive text-destructive-foreground px-4 py-2.5 font-bold"
                >
                  Continuar
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <p className="text-sm">
                Confirmación final. Al presionar <strong>Eliminar</strong>, tu cuenta y todos tus datos se eliminarán inmediatamente.
              </p>
              <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-4 flex items-center gap-3">
                {countdown > 0 ? (
                  <>
                    <Clock className="h-5 w-5 text-destructive animate-pulse" />
                    <div>
                      <div className="font-black text-destructive">⏳ Espera {countdown} segundo{countdown === 1 ? "" : "s"} para confirmar.</div>
                      <div className="text-xs text-muted-foreground">El botón se habilitará al terminar la cuenta regresiva.</div>
                    </div>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-destructive" />
                    <div className="font-black text-destructive">Ya puedes confirmar la eliminación.</div>
                  </>
                )}
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={onClose} disabled={loading} className="flex-1 rounded-full bg-muted px-4 py-2.5 font-bold disabled:opacity-60">
                  Cancelar
                </button>
                <button
                  onClick={confirmFinal}
                  disabled={loading || countdown > 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-destructive text-destructive-foreground px-4 py-2.5 font-bold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Eliminando...</>
                  ) : countdown > 0 ? (
                    <>⏳ {countdown}s</>
                  ) : (
                    <><Trash2 className="h-4 w-4" /> Eliminar</>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
