import { Timer, Target, TrendingUp } from "lucide-react";

export function MissionHUD({
  time,
  totalTime,
  score,
  target,
  objective,
  status,
}: {
  time: number;
  totalTime: number;
  score: number;
  target: number;
  objective: string;
  status?: string;
}) {
  const timePct = Math.max(0, Math.min(100, (time / totalTime) * 100));
  const scorePct = Math.max(0, Math.min(100, (score / target) * 100));
  const winning = score >= target;

  return (
    <div className="rounded-2xl bg-card/80 backdrop-blur border border-border p-4 space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 text-forest"><Target className="h-3.5 w-3.5" /> {objective}</span>
        <span className={`inline-flex items-center gap-1 ${winning ? "text-emerald-600" : "text-muted-foreground"}`}>
          <TrendingUp className="h-3.5 w-3.5" /> {winning ? "¡Ganando!" : "En progreso"}
        </span>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="font-semibold">Progreso</span>
          <span className="tabular-nums">{Math.floor(score)} / {target} · {Math.floor(scorePct)}%</span>
        </div>
        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${winning ? "bg-emerald-500" : "gradient-hero"}`}
            style={{ width: `${scorePct}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="font-semibold inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5" /> Tiempo</span>
          <span className="tabular-nums">{time}s</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${time < totalTime * 0.25 ? "bg-destructive animate-pulse" : "bg-sky-500"}`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      {status && (
        <div className="text-xs text-center text-muted-foreground font-medium">{status}</div>
      )}
    </div>
  );
}
