import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CustomerCard } from "../../components/csm/CustomerCard";
import { ExecWidget, MetricChip } from "../../components/csm/ExecWidget";
import { SimpleBars } from "../../components/csm/SimpleBars";
import { useCsm } from "../../csm/CsmContext";
import { compactMoney, money, pct } from "../../csm/format";
import { buildProfileUnits } from "../../csm/profileUnits";
import { csmStore } from "../../csm/store";

export function PortfolioPage() {
  const csm = useCsm();
  const kpis = csm.portfolioKpis();
  const rows = [...csm.portfolio()].sort((a, b) => b.actualT12 - a.actualT12);
  const units = useMemo(() => buildProfileUnits(csm), [csm]);
  const trend = csm.meta;
  const revenueTrend = csmStore.monthlyRevenueTrend();
  const sortedAsc = [...rows].sort((a, b) => a.actualT12 - b.actualT12);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            CSM Intelligence · Financial · Operations · Outcomes
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Portfolio</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Trailing 12 months through {trend.latestMonth}. Executive view across the book — open
            Client 360 for Financial, Operations, and Outcomes on one profile.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/clients"
            className="rounded-md border bg-card px-3 py-2 text-sm font-medium hover:border-teal-700/40"
          >
            Client 360
          </Link>
          <Link
            to="/outcomes"
            className="rounded-md border bg-card px-3 py-2 text-sm font-medium hover:border-teal-700/40"
          >
            Outcome tracker
          </Link>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricChip
          label="Profiles"
          value={String(units.length)}
          hint={`${kpis.clients} parent clients`}
        />
        <MetricChip
          label="Actual revenue T12M"
          value={compactMoney(kpis.actual)}
          hint={`Expected ${compactMoney(kpis.expected)}`}
        />
        <MetricChip
          label="Revenue variance"
          value={pct(kpis.variancePct)}
          hint={(kpis.variancePct ?? 0) < -0.05 ? "Below -5% threshold" : "Within band"}
        />
        <MetricChip
          label="CSM coverage"
          value={pct(kpis.coverageRate)}
          hint={`${compactMoney(kpis.unassignedRevenue)} unassigned`}
        />
        <MetricChip label="Outcomes at risk" value={String(kpis.atRiskOutcomes)} />
        <MetricChip label="Open actions" value={String(kpis.openActions)} />
        <MetricChip label="Renewals ≤ 180 days" value={String(kpis.renewalsSoon)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ExecWidget title="Portfolio revenue" eyebrow="Actual vs expected">
          <SimpleBars
            values={[]}
            dual={{
              a: revenueTrend.map((t) => t.actual),
              b: revenueTrend.map((t) => t.expected),
            }}
            labels={revenueTrend.map((t) => t.period.slice(0, 7))}
            formatValue={(n) => money(n)}
          />
        </ExecWidget>
        <ExecWidget title="Revenue concentration" eyebrow="Lowest actual first">
          <SimpleBars
            values={sortedAsc.map((r) => r.actualT12)}
            labels={sortedAsc.map((r) => r.client.Client_Name.split(" ")[0])}
            formatValue={(n) => compactMoney(n)}
          />
        </ExecWidget>
      </div>

      <ExecWidget
        title="Customer profiles"
        eyebrow="Program areas + stand-alone clients"
        action={
          <div className="flex gap-2 text-xs">
            <Link className="text-teal-800 hover:underline" to="/clients">
              All profiles
            </Link>
            <Link className="text-teal-800 hover:underline" to="/outcomes">
              Outcomes
            </Link>
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {units.map((unit) => (
            <CustomerCard key={unit.profileId} unit={unit} />
          ))}
        </div>
      </ExecWidget>
    </div>
  );
}
