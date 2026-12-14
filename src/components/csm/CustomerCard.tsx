import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";
import { compactMoney, pct } from "../../csm/format";
import type { ProfileUnit } from "../../csm/profileUnits";
import { cn } from "../../lib/utils";

export function CustomerCard({
  unit,
  className,
}: {
  unit: ProfileUnit;
  className?: string;
}) {
  const health =
    unit.outcomesAtRisk > 0 || unit.portfolio.client.CSM_Coverage_Status === "Unassigned"
      ? "watch"
      : unit.portfolio.renewalFlag
        ? "attention"
        : "steady";

  const subtitle =
    unit.kind === "program_area"
      ? `${unit.parentClientName} · ${unit.ministryName || "Ministry"}`
      : unit.kind === "ministry"
        ? `${unit.parentClientName} · ministry profile (no program area)`
        : `${unit.portfolio.client.Segment} · ${unit.portfolio.client.Industry}`;

  return (
    <Link
      to={unit.href}
      className={cn(
        "group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition",
        "hover:-translate-y-0.5 hover:border-teal-700/30 hover:shadow-md",
        health === "watch" && "border-rose-200/70",
        health === "attention" && "border-amber-200/80",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-base font-semibold tracking-tight text-foreground group-hover:text-teal-900">
            {unit.displayName}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
          {unit.kind !== "client" ? (
            <div className="mt-1 text-[11px] font-medium text-teal-800">
              Independent profile under {unit.parentClientName}
            </div>
          ) : null}
        </div>
        <StatusBadge status={unit.portfolio.client.CSM_Coverage_Status} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {unit.kind === "client" ? "Revenue" : "Parent T12M"}
          </div>
          <div className="text-sm font-semibold tabular-nums">
            {compactMoney(unit.portfolio.actualT12)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Variance</div>
          <div className="text-sm font-semibold tabular-nums">
            {pct(unit.portfolio.variancePct)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Outcomes</div>
          <div className="text-sm font-semibold tabular-nums">
            {unit.outcomesAtRisk > 0 ? (
              <span className="text-rose-700">{unit.outcomesAtRisk} at risk</span>
            ) : (
              <span className="text-emerald-700">On track</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {unit.platforms.length ? (
          unit.platforms.map((p) => (
            <span
              key={p}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {p}
            </span>
          ))
        ) : (
          <span className="text-[11px] text-muted-foreground">No active deployment</span>
        )}
      </div>

      <div className="mt-3 text-[11px] text-muted-foreground">
        CSM: {unit.csmNames.length ? unit.csmNames.join(", ") : "Unassigned"}
      </div>

      <div className="mt-3 flex items-center justify-between border-t pt-3 text-[11px] text-muted-foreground">
        <span>
          {unit.allocatedDays} CSM days · Financial · Ops · Outcomes
        </span>
        <span className="font-medium text-teal-800 opacity-0 transition group-hover:opacity-100">
          Open Client 360 →
        </span>
      </div>
    </Link>
  );
}
