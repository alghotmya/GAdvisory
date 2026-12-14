import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ActionTracker,
  EditableInsights,
  EditableOutcomes,
} from "../../components/csm/OutcomeEditor";
import {
  EditableClientProfile,
  EditableClientRelatedData,
  EditableFinancials,
} from "../../components/csm/ClientProfileEditors";
import { ExecWidget, MetricChip } from "../../components/csm/ExecWidget";
import { StatusBadge } from "../../components/csm/StatusBadge";
import { SimpleBars } from "../../components/csm/SimpleBars";
import { useCsm } from "../../csm/CsmContext";
import { compactMoney, metricDisplay, money, pct } from "../../csm/format";
import { csmStore } from "../../csm/store";
import { Button } from "@/components/ui/button";

export function Client360Page() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const ministryFilter = params.get("ministry") || "";
  const programFilter = params.get("program") || "";
  const csm = useCsm();
  const client = csm.client(id);
  if (!client) {
    return (
      <p className="text-sm text-muted-foreground">
        Client not found. <Link to="/clients">Back to Client 360</Link>
      </p>
    );
  }

  const portfolio = csm.portfolio().find((r) => r.client.Client_ID === id)!;
  const ministries = csmStore
    .ministries(id)
    .filter((m) => !ministryFilter || m.Ministry_ID === ministryFilter);
  const programs = csmStore
    .programAreas(id)
    .filter((p) => {
      if (programFilter) return p.Program_Area_ID === programFilter;
      if (ministryFilter) return p.Ministry_ID === ministryFilter;
      return true;
    });
  const deployments = csmStore
    .deployments(id)
    .filter((d) => d.Deployment_Status === "Active")
    .filter((d) => !programFilter || d.Program_Area_ID === programFilter);
  const deploymentIds = new Set(deployments.map((d) => d.Deployment_ID));
  const engagements = csm
    .engagements(id)
    .filter((e) => !programFilter || e.Program_Area_ID === programFilter);
  const scopeMinistry = ministryFilter
    ? csmStore.ministries(id).find((m) => m.Ministry_ID === ministryFilter)
    : undefined;
  const scopeProgram = programFilter
    ? csmStore.programAreas(id).find((p) => p.Program_Area_ID === programFilter)
    : undefined;
  const totals = csm.revenueTotals(id);
  const trendMap = new Map<string, { period: string; actual: number; expected: number }>();
  for (const r of csm.revenue(id)) {
    const cur = trendMap.get(r.Period_Start) ?? {
      period: r.Period_Start,
      actual: 0,
      expected: 0,
    };
    cur.actual += r.Actual_Revenue_CAD ?? 0;
    cur.expected += r.Expected_Revenue_CAD ?? 0;
    trendMap.set(r.Period_Start, cur);
  }
  const trend = [...trendMap.values()].sort((a, b) => a.period.localeCompare(b.period));
  const mvpIds = csmStore.mvpMetrics().map((m) => m.Metric_ID);
  const latestOps = csmStore
    .latestFacts(id, mvpIds)
    .filter((f) => !programFilter || deploymentIds.has(f.Deployment_ID));
  const assignedCsms = [
    ...new Map(
      csm
        .allocations(id)
        .filter((a) => a.Allocation_Status === "Active" || a.Allocation_Status === "Planned")
        .filter((a) => !programFilter || a.Program_Area_ID === programFilter)
        .map((a) => [
          a.CSM_ID,
          {
            id: a.CSM_ID,
            name: csmStore.csmName(a.CSM_ID) || a.CSM_ID,
            days: a.Allocated_Days_Per_Month,
            status: a.Allocation_Status,
            program: a.Program_Area_ID ? csmStore.programName(a.Program_Area_ID) : "",
          },
        ]),
    ).values(),
  ];
  const profileTitle =
    scopeProgram?.Program_Area_Name || scopeMinistry?.Ministry_Name || client.Client_Name;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link to="/clients" className="hover:text-foreground">
          Client 360
        </Link>
        <span>/</span>
        <span className="text-foreground">{profileTitle}</span>
      </div>

      {scopeMinistry || scopeProgram ? (
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-sm">
          <span className="font-semibold text-teal-950">This profile only: </span>
          <span className="text-teal-900">
            {[scopeMinistry?.Ministry_Name, scopeProgram?.Program_Area_Name]
              .filter(Boolean)
              .join(" → ")}
          </span>
          <span className="text-teal-800"> under {client.Client_Name}</span>
          <Link to={`/clients/${id}`} className="ml-3 text-xs font-medium text-teal-800 underline">
            Parent client view
          </Link>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white shadow-sm">
        <div className="grid gap-6 p-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-200/80">
              Client 360 · Financial · Operations · Outcomes
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{profileTitle}</h1>
            <p className="mt-2 text-sm text-slate-300">
              {scopeProgram || scopeMinistry ? (
                <>
                  Under {client.Client_Name}
                  {scopeProgram && scopeMinistry
                    ? ` · ${scopeMinistry.Ministry_Short_Name}`
                    : ""}
                  {" · "}
                  {client.Segment} · {client.Region}
                </>
              ) : (
                <>
                  {client.Segment} · {client.Industry} · {client.Region} · since{" "}
                  {client.Client_Since}
                </>
              )}
            </p>
            <div className="mt-3 rounded-lg border border-white/15 bg-white/10 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-200/90">
                Assigned CSM
              </div>
              {assignedCsms.length ? (
                <ul className="mt-1 space-y-1 text-sm text-white">
                  {assignedCsms.map((c) => (
                    <li key={c.id}>
                      <span className="font-medium">{c.name}</span>
                      <span className="text-slate-300">
                        {" "}
                        · {c.days ?? 0} days/mo · {c.status}
                        {c.program ? ` · ${c.program}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-slate-300">No CSM assigned</p>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={client.CSM_Coverage_Status} />
              <StatusBadge status={client.Client_Status} />
              {portfolio.renewalFlag ? <StatusBadge status="Renewal window" /> : null}
            </div>
            <div className="mt-4">
              <EditableClientProfile clientId={id} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <MetricChip label="Actual T12M" value={compactMoney(totals.actual)} />
            <MetricChip label="Variance" value={pct(portfolio.variancePct)} />
            <MetricChip
              label="Outcomes at risk"
              value={String(
                csm
                  .outcomes(id)
                  .filter((o) => !programFilter || o.Program_Area_ID === programFilter)
                  .filter((o) => /at risk/i.test(o.Outcome_Status)).length,
              )}
            />
            <MetricChip
              label="Open actions"
              value={String(
                csm
                  .actions(id)
                  .filter((a) => !programFilter || a.Program_Area_ID === programFilter)
                  .filter((a) => !["Completed", "Closed", "Cancelled"].includes(a.Action_Status))
                  .length,
              )}
            />
          </div>
        </div>
      </section>

      <ExecWidget title="Contacts & references" eyebrow="Client-related data · free text">
        <EditableClientRelatedData clientId={id} />
      </ExecWidget>

      {client.Uses_Ministry_Hierarchy === "Y" && !programFilter && !ministryFilter ? (
        <ExecWidget title="Related profiles" eyebrow="Program areas / ministries under this client">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {ministries.map((m) => {
              const childPrograms = programs.filter((p) => p.Ministry_ID === m.Ministry_ID);
              if (!childPrograms.length) {
                return (
                  <Link
                    key={m.Ministry_ID}
                    to={`/clients/${id}?ministry=${m.Ministry_ID}`}
                    className="rounded-lg border bg-background/80 p-3 hover:border-teal-700/40"
                  >
                    <div className="text-sm font-semibold">{m.Ministry_Name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Ministry profile · no program area
                    </div>
                  </Link>
                );
              }
              return childPrograms.map((p) => (
                <Link
                  key={p.Program_Area_ID}
                  to={`/clients/${id}?ministry=${m.Ministry_ID}&program=${p.Program_Area_ID}`}
                  className="rounded-lg border bg-background/80 p-3 hover:border-teal-700/40"
                >
                  <div className="text-sm font-semibold">{p.Program_Area_Name}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{m.Ministry_Short_Name}</div>
                </Link>
              ));
            })}
          </div>
        </ExecWidget>
      ) : null}

      {/* Domain 1 — Financial */}
      <ExecWidget
        title="1 · Financial"
        eyebrow="This client only · contracts, allocation, revenue"
        action={
          <Button type="button" size="sm" variant="outline" onClick={() => csm.resetWorkspace()}>
            Reset edits
          </Button>
        }
      >
        <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          <MetricChip label="Actual T12M" value={compactMoney(totals.actual)} />
          <MetricChip label="Expected T12M" value={compactMoney(totals.expected)} />
          <MetricChip label="Variance" value={pct(portfolio.variancePct)} />
          <MetricChip
            label="CSM days"
            value={`${portfolio.allocatedDays} / ${portfolio.committedDays}`}
          />
        </div>
        <div className="mb-4">
          <SimpleBars
            values={[]}
            dual={{
              a: trend.map((t) => t.actual),
              b: trend.map((t) => t.expected),
            }}
            labels={trend.map((t) => t.period.slice(5, 7))}
            formatValue={(n) => money(n)}
          />
        </div>
        <EditableFinancials clientId={id} />
      </ExecWidget>

      {/* Domain 2 — Operations */}
      <ExecWidget
        title="2 · Operations"
        eyebrow={`This client only · platforms & KPIs · ${csm.meta.latestMonth}`}
        action={
          <Link className="text-xs text-teal-800 hover:underline" to={`/operations?client=${id}`}>
            Operations explorer
          </Link>
        }
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {deployments.map((d) => (
            <span
              key={d.Deployment_ID}
              className="rounded-md border bg-slate-50 px-2.5 py-1 text-xs font-medium"
            >
              {csmStore.platformName(d.Platform_ID)}
              {d.Platform_Variant ? ` · ${d.Platform_Variant}` : ""}
              {d.Program_Area_ID ? ` · ${csmStore.programName(d.Program_Area_ID)}` : ""}
            </span>
          ))}
          {!deployments.length ? (
            <span className="text-sm text-muted-foreground">No active deployments</span>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="pb-2 pr-2">Metric</th>
                <th className="pb-2 pr-2">Value</th>
                <th className="pb-2">Deployment</th>
              </tr>
            </thead>
            <tbody>
              {latestOps.slice(0, 16).map((f) => {
                const m = csmStore.metric(f.Metric_ID);
                const dep = deployments.find((d) => d.Deployment_ID === f.Deployment_ID);
                return (
                  <tr key={f.Fact_ID} className="border-t">
                    <td className="py-1.5 pr-2">{m?.Metric_Name}</td>
                    <td className="py-1.5 pr-2 tabular-nums">
                      {metricDisplay(f.Metric_Value, m?.Unit ?? "")}
                    </td>
                    <td className="py-1.5 text-xs text-muted-foreground">
                      {dep?.Deployment_Name ?? f.Deployment_ID}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!latestOps.length ? (
            <p className="text-sm text-muted-foreground">No operational facts for this profile.</p>
          ) : null}
        </div>
      </ExecWidget>

      {/* Domain 3 — CSM Outcomes */}
      <ExecWidget title="3 · CSM outcomes" eyebrow="This client only · engagements, outcomes, actions">
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Engagements
          </h3>
          <ul className="space-y-2">
            {engagements.map((e) => (
              <li key={e.Engagement_ID} className="rounded-lg border p-3 text-sm">
                <div className="font-medium">
                  {e.Engagement_Date} · {e.Engagement_Type}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{e.Customer_Priorities}</p>
              </li>
            ))}
            {!engagements.length ? (
              <li className="text-sm text-muted-foreground">No engagements recorded.</li>
            ) : null}
          </ul>
        </div>
        <div className="mb-6 border-t pt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Outcome tracker
          </h3>
          <EditableOutcomes clientId={id} programAreaId={programFilter || undefined} />
        </div>
        <div className="mb-6 border-t pt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Action tracker
          </h3>
          <ActionTracker clientId={id} programAreaId={programFilter || undefined} />
        </div>
        <div className="border-t pt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Insight context
          </h3>
          <EditableInsights clientId={id} />
        </div>
      </ExecWidget>
    </div>
  );
}
