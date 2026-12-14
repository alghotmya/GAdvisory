import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function ExecWidget({
  title,
  eyebrow,
  action,
  children,
  className,
  tone = "default",
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "default" | "emphasis" | "alert" | "calm";
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border bg-card shadow-[0_1px_0_rgba(15,23,42,0.04)]",
        tone === "emphasis" && "border-slate-800/20 bg-slate-900 text-white",
        tone === "alert" && "border-rose-200/80 bg-rose-50/40",
        tone === "calm" && "border-teal-200/70 bg-teal-50/30",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-inherit/60 px-4 py-3">
        <div>
          {eyebrow ? (
            <p
              className={cn(
                "text-[10px] font-semibold uppercase tracking-[0.16em]",
                tone === "emphasis" ? "text-teal-200/80" : "text-muted-foreground",
              )}
            >
              {eyebrow}
            </p>
          ) : null}
          <h2
            className={cn(
              "text-sm font-semibold tracking-tight",
              tone === "emphasis" ? "text-white" : "text-foreground",
            )}
          >
            {title}
          </h2>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

export function MetricChip({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-border/80 bg-background/80 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums tracking-tight">{value}</div>
      {hint ? <div className="text-[11px] text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export function ProgressRail({
  value,
  label,
}: {
  value: number | null | undefined;
  label?: string;
}) {
  const pct = value == null || Number.isNaN(value) ? 0 : Math.max(0, Math.min(1, value));
  return (
    <div>
      {label ? (
        <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
          <span>{label}</span>
          <span className="tabular-nums">{`${Math.round(pct * 100)}%`}</span>
        </div>
      ) : null}
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80">
        <div
          className="h-full rounded-full bg-teal-700 transition-[width] duration-500"
          style={{ width: `${pct * 100}%` }}
        />
      </div>
    </div>
  );
}
