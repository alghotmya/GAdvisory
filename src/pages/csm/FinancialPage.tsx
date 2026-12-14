import { Link } from "react-router-dom";
import { ExecWidget, MetricChip } from "../../components/csm/ExecWidget";
import { StatusBadge } from "../../components/csm/StatusBadge";
import { SimpleBars } from "../../components/csm/SimpleBars";
import { useCsm } from "../../csm/CsmContext";
import { compactMoney, money, pct } from "../../csm/format";

export function FinancialPage() {
  const csm = useCsm();
  const kpis = csm.portfolioKpis();
  const rows = csm.portfolio();
  const map = new Map<string, { period: string; actual: number; expected: number }>();
  for (const r of csm.revenue()) {
    const cur = map.get(r.Period_Start) ?? { period: r.Period_Start, actual: 0, expected: 0 };
    cur.actual += r.Actual_Revenue_CAD ?? 0;
    cur.expected += r.Expected_Revenue_CAD ?? 0;
    map.set(r.Period_Start, cur);
  }
  const trend = [...map.values()].sort((a, b) => a.period.localeCompare(b.period));
  const byCoverage = ["Assigned", "Planned", "Unassigned"].map((status) => ({
    status,
    count: rows.filter((r) => r.client.CSM_Coverage_Status === status).length,
    revenue: rows
      .filter((r) => r.client.CSM_Coverage_Status === status)
      .reduce((s, r) => s + r.actualT12, 0),
  }));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Layer 1 · editable financials
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Commercial &amp; CSM Coverage</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Portfolio view of revenue and coverage. Edit contracts, allocations and revenue months
          inside each client profile.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricChip label="Actual T12M" value={compactMoney(kpis.actual)} />
        <MetricChip label="Expected T12M" value={compactMoney(kpis.expected)} />
        <MetricChip label="Coverage rate" value={pct(kpis.coverageRate)} />
        <MetricChip label="Unassigned revenue" value={compactMoney(kpis.unassignedRevenue)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ExecWidget title="Coverage mix" eyebrow="By CSM status">
          <div className="space-y-3">
            {byCoverage.map((b) => (
              <div key={b.status}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{b.status}</span>
                  <span className="tabular-nums">
                    {b.count} clients · {compactMoney(b.revenue)}
                  </span>
                </div>
                <div className="h-2 rounded bg-muted">
                  <div
                    className="h-2 rounded bg-sky-600"
                    style={{
                      width: `${kpis.actual ? (b.revenue / kpis.actual) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ExecWidget>
        <ExecWidget title="Monthly actual vs expected" eyebrow="Trailing 12 months">
          <SimpleBars
            values={[]}
            dual={{
              a: trend.map((t) => t.actual),
              b: trend.map((t) => t.expected),
            }}
            labels={trend.map((t) => t.period.slice(0, 7))}
            formatValue={(n) => money(n)}
          />
        </ExecWidget>
      </div>

      <ExecWidget title="Allocation vs commitment" eyebrow="Open a client to edit">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Coverage</th>
                <th className="px-3 py-2">Allocated</th>
                <th className="px-3 py-2">Committed</th>
                <th className="px-3 py-2">Gap</th>
                <th className="px-3 py-2">ACV</th>
                <th className="px-3 py-2">Renewal</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const contract = csm.contracts(r.client.Client_ID)[0];
                return (
                  <tr key={r.client.Client_ID} className="border-t">
                    <td className="px-3 py-2">
                      <Link
                        className="font-medium text-sky-800 hover:underline"
                        to={`/clients/${r.client.Client_ID}`}
                      >
                        {r.client.Client_Name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={r.client.CSM_Coverage_Status} />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{r.allocatedDays}</td>
                    <td className="px-3 py-2 tabular-nums">{r.committedDays}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {r.allocationGap >= 0 ? "+" : ""}
                      {r.allocationGap}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {money(contract?.Annual_Contract_Value_CAD ?? null)}
                    </td>
                    <td className="px-3 py-2">
                      {r.nextRenewal || "—"}
                      {r.renewalFlag ? (
                        <span className="ml-2 text-xs text-amber-700">flag</span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ExecWidget>
    </div>
  );
}
