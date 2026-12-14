import { useMemo, useState } from "react";
import { CustomerCard } from "../../components/csm/CustomerCard";
import { AddClientButton } from "../../components/csm/ClientProfileEditors";
import {
  ClientFilterBar,
  emptyClientFilters,
  type ClientFilters,
} from "../../components/csm/ClientFilterBar";
import { ExecWidget, MetricChip } from "../../components/csm/ExecWidget";
import { useCsm } from "../../csm/CsmContext";
import { buildProfileUnits } from "../../csm/profileUnits";
import { compactMoney, pct } from "../../csm/format";

export function ClientListPage() {
  const csm = useCsm();
  const [filters, setFilters] = useState<ClientFilters>(emptyClientFilters);
  const kpis = csm.portfolioKpis();

  const units = useMemo(() => {
    const all = buildProfileUnits(csm);
    return all.filter((u) => {
      if (filters.clientId && u.clientId !== filters.clientId) return false;
      if (
        filters.coverage &&
        u.portfolio.client.CSM_Coverage_Status !== filters.coverage
      ) {
        return false;
      }
      if (filters.ministryId && u.ministryId !== filters.ministryId) return false;
      if (filters.programAreaId && u.programAreaId !== filters.programAreaId) return false;
      return true;
    });
  }, [csm, filters]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Client 360 hub
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">All clients</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Filter the full portfolio, then open a profile. Each Client 360 shows Financial,
            Operations, and CSM Outcomes for that client alone. GoO program areas (and ministries
            with no PA) are independent profiles under the parent client.
          </p>
        </div>
        <AddClientButton />
      </header>

      <ClientFilterBar clients={csm.clients()} value={filters} onChange={setFilters} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricChip label="Profiles shown" value={String(units.length)} />
        <MetricChip label="Parent clients" value={String(kpis.clients)} />
        <MetricChip label="Actual T12M" value={compactMoney(kpis.actual)} />
        <MetricChip label="CSM coverage" value={pct(kpis.coverageRate)} />
      </div>

      <ExecWidget title="Customer profiles" eyebrow="Program areas and stand-alone clients">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {units.map((unit) => (
            <CustomerCard key={unit.profileId} unit={unit} />
          ))}
          {!units.length ? (
            <p className="text-sm text-muted-foreground md:col-span-2 xl:col-span-3">
              No profiles match these filters.
            </p>
          ) : null}
        </div>
      </ExecWidget>
    </div>
  );
}
