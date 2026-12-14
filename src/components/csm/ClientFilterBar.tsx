import { csmStore } from "../../csm/store";
import type { Client } from "../../csm/types";

export type ClientFilters = {
  clientId: string;
  coverage: string;
  ministryId: string;
  programAreaId: string;
};

export const emptyClientFilters: ClientFilters = {
  clientId: "",
  coverage: "",
  ministryId: "",
  programAreaId: "",
};

export function ClientFilterBar({
  clients,
  value,
  onChange,
}: {
  clients: Client[];
  value: ClientFilters;
  onChange: (next: ClientFilters) => void;
}) {
  const selected = clients.find((c) => c.Client_ID === value.clientId);
  const hierarchical = selected?.Uses_Ministry_Hierarchy === "Y";
  const ministries = hierarchical ? csmStore.ministries(value.clientId) : [];
  const programs = hierarchical
    ? csmStore
        .programAreas(value.clientId)
        .filter((p) => !value.ministryId || p.Ministry_ID === value.ministryId)
    : [];

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3 shadow-sm">
      <label className="text-xs">
        <span className="mb-1 block text-muted-foreground">Client</span>
        <select
          className="min-w-[200px] rounded-md border bg-background px-2 py-1.5 text-sm"
          value={value.clientId}
          onChange={(e) =>
            onChange({
              ...value,
              clientId: e.target.value,
              ministryId: "",
              programAreaId: "",
            })
          }
        >
          <option value="">All clients</option>
          {clients.map((c) => (
            <option key={c.Client_ID} value={c.Client_ID}>
              {c.Client_Name}
            </option>
          ))}
        </select>
      </label>

      <label className="text-xs">
        <span className="mb-1 block text-muted-foreground">CSM coverage</span>
        <select
          className="min-w-[140px] rounded-md border bg-background px-2 py-1.5 text-sm"
          value={value.coverage}
          onChange={(e) => onChange({ ...value, coverage: e.target.value })}
        >
          <option value="">All</option>
          <option value="Assigned">Assigned</option>
          <option value="Planned">Planned</option>
          <option value="Unassigned">Unassigned</option>
        </select>
      </label>

      {hierarchical ? (
        <>
          <label className="text-xs">
            <span className="mb-1 block text-muted-foreground">Ministry (GoO)</span>
            <select
              className="min-w-[220px] rounded-md border bg-background px-2 py-1.5 text-sm"
              value={value.ministryId}
              onChange={(e) =>
                onChange({
                  ...value,
                  ministryId: e.target.value,
                  programAreaId: "",
                })
              }
            >
              <option value="">All ministries</option>
              {ministries.map((m) => (
                <option key={m.Ministry_ID} value={m.Ministry_ID}>
                  {m.Ministry_Short_Name} — {m.Ministry_Name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs">
            <span className="mb-1 block text-muted-foreground">Program area</span>
            <select
              className="min-w-[200px] rounded-md border bg-background px-2 py-1.5 text-sm"
              value={value.programAreaId}
              onChange={(e) => onChange({ ...value, programAreaId: e.target.value })}
              disabled={!ministries.length}
            >
              <option value="">All program areas</option>
              {programs.map((p) => (
                <option key={p.Program_Area_ID} value={p.Program_Area_ID}>
                  {p.Program_Area_Name}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : null}

      {(value.clientId || value.coverage || value.ministryId || value.programAreaId) && (
        <button
          type="button"
          className="rounded-md border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
          onClick={() => onChange(emptyClientFilters)}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export function clientProfileHref(clientId: string, filters: ClientFilters): string {
  const params = new URLSearchParams();
  if (filters.ministryId) params.set("ministry", filters.ministryId);
  if (filters.programAreaId) params.set("program", filters.programAreaId);
  const qs = params.toString();
  return qs ? `/clients/${clientId}?${qs}` : `/clients/${clientId}`;
}
