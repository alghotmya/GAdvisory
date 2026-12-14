import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClientFilterBar,
  clientProfileHref,
  emptyClientFilters,
  type ClientFilters,
} from "../../components/csm/ClientFilterBar";
import { MetricChip } from "../../components/csm/ExecWidget";
import { StatusBadge } from "../../components/csm/StatusBadge";
import { useCsm } from "../../csm/CsmContext";
import { compactMoney, metricDisplay } from "../../csm/format";
import { csmStore } from "../../csm/store";

export function OutcomesPage() {
  const csm = useCsm();
  const [filters, setFilters] = useState<ClientFilters>(emptyClientFilters);

  const programIdsForMinistry = useMemo(() => {
    if (!filters.clientId || !filters.ministryId) return null;
    return new Set(
      csmStore
        .programAreas(filters.clientId)
        .filter((p) => p.Ministry_ID === filters.ministryId)
        .map((p) => p.Program_Area_ID),
    );
  }, [filters.clientId, filters.ministryId]);

  const outcomes = useMemo(() => {
    return csm.outcomes().filter((o) => {
      if (filters.clientId && o.Client_ID !== filters.clientId) return false;
      const client = csm.client(o.Client_ID);
      if (filters.coverage && client?.CSM_Coverage_Status !== filters.coverage) return false;
      if (filters.programAreaId) {
        return o.Program_Area_ID === filters.programAreaId || !o.Program_Area_ID;
      }
      if (programIdsForMinistry) {
        return !o.Program_Area_ID || programIdsForMinistry.has(o.Program_Area_ID);
      }
      return true;
    });
  }, [csm, filters, programIdsForMinistry]);

  const outcomeIds = useMemo(() => new Set(outcomes.map((o) => o.Outcome_ID)), [outcomes]);

  const actions = useMemo(() => {
    return csm.actions().filter((a) => {
      if (filters.clientId && a.Client_ID !== filters.clientId) return false;
      const client = csm.client(a.Client_ID);
      if (filters.coverage && client?.CSM_Coverage_Status !== filters.coverage) return false;
      if (filters.programAreaId) {
        return a.Program_Area_ID === filters.programAreaId || !a.Program_Area_ID;
      }
      if (programIdsForMinistry) {
        return !a.Program_Area_ID || programIdsForMinistry.has(a.Program_Area_ID);
      }
      return true;
    });
  }, [csm, filters, programIdsForMinistry]);

  const insights = useMemo(() => {
    return csm.insights().filter((i) => {
      if (filters.clientId && i.Client_ID !== filters.clientId) return false;
      const client = csm.client(i.Client_ID);
      if (filters.coverage && client?.CSM_Coverage_Status !== filters.coverage) return false;
      if (i.Linked_Outcome_ID && outcomeIds.size && !outcomeIds.has(i.Linked_Outcome_ID)) {
        // still show insights for filtered client even if outcome link outside scope
        if (filters.programAreaId || filters.ministryId) {
          return outcomeIds.has(i.Linked_Outcome_ID) || !i.Linked_Outcome_ID;
        }
      }
      return true;
    });
  }, [csm, filters, outcomeIds]);

  const openActions = actions.filter(
    (a) => !["Completed", "Closed", "Cancelled"].includes(a.Action_Status),
  ).length;
  const atRisk = outcomes.filter((o) => /at risk/i.test(o.Outcome_Status)).length;
  const value = outcomes.reduce((s, o) => s + (o.Est_Financial_Value_CAD ?? 0), 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Layer 3 · CSM-entered
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Outcomes, Actions &amp; Context
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Filter by client. For Government of Ontario, narrow further by ministry and program area.
        </p>
      </header>

      <ClientFilterBar clients={csm.clients()} value={filters} onChange={setFilters} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricChip label="Outcomes" value={String(outcomes.length)} />
        <MetricChip label="At risk" value={String(atRisk)} />
        <MetricChip label="Open actions" value={String(openActions)} />
        <MetricChip label="Est. financial value" value={compactMoney(value)} />
      </div>

      <section className="space-y-3">
        {outcomes.map((o) => {
          const client = csm.client(o.Client_ID);
          const kpis = csm.outcomeKpis(o.Outcome_ID);
          const relatedActions = csm.actionsForOutcome(o.Outcome_ID);
          return (
            <article key={o.Outcome_ID} className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link
                    to={clientProfileHref(o.Client_ID, filters)}
                    className="text-xs font-medium text-sky-800 hover:underline"
                  >
                    {client?.Client_Name}
                    {o.Program_Area_ID
                      ? ` · ${csmStore.programName(o.Program_Area_ID)}`
                      : ""}
                  </Link>
                  <h2 className="text-base font-semibold">{o.Outcome_Name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{o.Outcome_Description}</p>
                </div>
                <StatusBadge status={o.Outcome_Status} />
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span>Raised by {o.Raised_By || "—"}</span>
                <span>Raised {o.Raised_Date || "—"}</span>
                <span>Measuring {o.Measuring || "—"}</span>
                <span>Priority {o.Strategic_Priority}</span>
                <span>Value {compactMoney(o.Est_Financial_Value_CAD)}</span>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-1 pr-3">Role</th>
                      <th className="py-1 pr-3">Metric</th>
                      <th className="py-1 pr-3">Direction</th>
                      <th className="py-1 pr-3">Baseline</th>
                      <th className="py-1 pr-3">Target</th>
                      <th className="py-1 pr-3">Current</th>
                      <th className="py-1">Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kpis.map((k) => {
                      const m = csmStore.metric(k.Metric_ID);
                      return (
                        <tr key={k.Outcome_KPI_ID} className="border-t">
                          <td className="py-1.5 pr-3">{k.KPI_Role}</td>
                          <td className="py-1.5 pr-3">{m?.Metric_Name}</td>
                          <td className="py-1.5 pr-3">{k.Desired_Direction}</td>
                          <td className="py-1.5 pr-3 tabular-nums">
                            {metricDisplay(k.Baseline_Value, m?.Unit ?? "")}
                          </td>
                          <td className="py-1.5 pr-3 tabular-nums">
                            {metricDisplay(k.Target_Value, m?.Unit ?? "")}
                          </td>
                          <td className="py-1.5 pr-3 tabular-nums">
                            {metricDisplay(k.Current_Value, m?.Unit ?? "")}
                          </td>
                          <td className="py-1.5">
                            <StatusBadge status={k.Status_Flag || "—"} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="mt-3 space-y-1 text-sm">
                {relatedActions.map((a) => (
                  <li key={a.Action_ID} className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.Action_Status} />
                    <span>{a.Action_Description}</span>
                    <span className="text-xs text-muted-foreground">
                      {a.Action_Owner} · due {a.Due_Date || "—"}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
        {!outcomes.length ? (
          <p className="text-sm text-muted-foreground">No outcomes match these filters.</p>
        ) : null}
      </section>

      <section className="rounded-lg border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Insight context · why the number moved</h2>
        <div className="mt-3 space-y-3">
          {insights.map((i) => (
            <div key={i.Insight_ID} className="rounded border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={i.Interpretation} />
                <Link
                  to={clientProfileHref(i.Client_ID, filters)}
                  className="text-xs text-sky-800 hover:underline"
                >
                  {csm.client(i.Client_ID)?.Client_Name}
                </Link>
              </div>
              <div className="mt-1 font-medium">{i.Observed_Change}</div>
              <p className="mt-1 text-muted-foreground">{i.Context_Explanation}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Linked outcome {i.Linked_Outcome_ID || "none"} · {i.Financial_Link}
              </p>
            </div>
          ))}
          {!insights.length ? (
            <p className="text-sm text-muted-foreground">No insights match these filters.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
