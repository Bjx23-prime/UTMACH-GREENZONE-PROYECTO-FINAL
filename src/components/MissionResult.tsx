import { CheckCircle2, XCircle, Trophy, Sparkles, RotateCcw, X } from "lucide-react";

export type MissionResultData = {
  success: boolean;
  title: string;
  reason?: string;
  points: number;
  xp: number;
  rewards?: string[];
};

export function MissionResult({
  result,
  onClose,
  onRetry,
}: {
  result: MissionResultData;
  onClose: () => void;
  onRetry?: () => void;
}) {
  const ok = result.success;
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4 bg-black/70 backdrop-blur-sm animate-pop-in">
      {ok && (
        <>
          {Array.from({ length: 50 }).map((_, i) => {
            const colors = ["#22C55E", "#FACC15", "#38BDF8", "#10B981", "#F59E0B"];
            return (
              <span
                key={i}
                className="pointer-events-none absolute top-0 h-2 w-2 rounded-sm"
                style={{
                  left: `${Math.random() * 100}%`,
                  backgroundColor: colors[i % colors.length],
                  animation: `confetti-fall ${2 + Math.random() * 1.5}s ${Math.random() * 0.4}s ease-in forwards`,
                }}
              />
            );
          })}
        </>
      )}
      <div className={`relative w-full max-w-md rounded-3xl overflow-hidden eco-glow ${ok ? "bg-gradient-to-br from-emerald-400 to-green-600" : "bg-gradient-to-br from-rose-500 to-red-700"}`}>
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 rounded-full bg-white/20 hover:bg-white/30 p-2 text-white transition"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-8 text-center text-white">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-white/20 backdrop-blur mb-4">
            {ok ? (
              <CheckCircle2 className="h-14 w-14 animate-pop-in" />
            ) : (
              <XCircle className="h-14 w-14 animate-pop-in" />
            )}
          </div>
          <div className="text-xs font-black uppercase tracking-widest opacity-90">
            {ok ? "✅ Misión completada" : "❌ Misión fallida"}
          </div>
          <h3 className="mt-2 font-display text-3xl font-black">{result.title}</h3>
          {result.reason && (
            <p className="mt-2 text-white/90 text-sm">{result.reason}</p>
          )}
        </div>

        <div className="bg-background p-6 space-y-4">
          {ok ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <RewardCell icon={<Trophy className="h-5 w-5" />} label="Puntos" value={`+${result.points}`} />
                <RewardCell icon={<Sparkles className="h-5 w-5" />} label="Experiencia" value={`+${result.xp} XP`} />
              </div>
              {result.rewards && result.rewards.length > 0 && (
                <div className="rounded-2xl bg-primary/10 p-4 text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-forest mb-2">🎉 Recompensas</div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {result.rewards.map((r) => (
                      <span key={r} className="rounded-full bg-card px-3 py-1 text-sm font-semibold">{r}</span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-destructive/10 p-4 text-center text-sm text-destructive font-semibold">
              No se otorgan recompensas. ¡Vuelve a intentarlo!
            </div>
          )}

          <div className="flex gap-2 pt-1">
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-card border-2 border-border px-4 py-2.5 font-bold hover:border-primary transition"
              >
                <RotateCcw className="h-4 w-4" /> Reintentar
              </button>
            )}
            <button
              onClick={onClose}
              className="flex-1 rounded-full gradient-hero text-white px-4 py-2.5 font-bold hover:scale-[1.02] transition"
            >
              Continuar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RewardCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-3 text-center">
      <div className="mx-auto mb-1 grid h-9 w-9 place-items-center rounded-xl gradient-hero text-white">{icon}</div>
      <div className="text-lg font-black font-display">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
    </div>
  );
}
