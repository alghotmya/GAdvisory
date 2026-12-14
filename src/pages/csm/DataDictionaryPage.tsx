import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  entities,
  entitiesByLens,
  lensBlurb,
  lensOrder,
  metricAliasExamples,
  type EntityDef,
  type Lens,
} from "../../csm/dataDictionary";
import { cn } from "../../lib/utils";

function EntityCard({ entity, open, onToggle }: { entity: EntityDef; open: boolean; onToggle: () => void }) {
  return (
    <div className="rounded-xl border bg-card">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{entity.id}</span>
            <span className="font-semibold">{entity.table}</span>
            <span className="rounded-md border bg-slate-50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-600">
              {entity.kind}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{entity.purpose}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Grain: </span>
            {entity.grain}
          </p>
        </div>
        <span className="shrink-0 text-xs text-teal-800">{open ? "Hide" : "Fields"}</span>
      </button>

      {open ? (
        <div className="space-y-4 border-t px-4 py-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="pb-2 pr-2">Field</th>
                  <th className="pb-2 pr-2">Type</th>
                  <th className="pb-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {entity.fields.map((f) => (
                  <tr key={f.name} className="border-t">
                    <td className="py-1.5 pr-2 font-mono text-xs">
                      {f.name}
                      {f.pk ? (
                        <span className="ml-1 text-[10px] font-sans font-semibold text-teal-800">PK</span>
                      ) : null}
                      {f.fk ? (
                        <span className="ml-1 text-[10px] font-sans text-slate-500">FK</span>
                      ) : null}
                    </td>
                    <td className="py-1.5 pr-2 text-xs text-muted-foreground">{f.type}</td>
                    <td className="py-1.5 text-xs text-muted-foreground">
                      {[f.fk ? `→ ${f.fk}` : null, f.required ? "required" : null, f.note]
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Relationships
            </h4>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {entity.relatesTo.map((r) => (
                <li key={`${r.table}-${r.via}`}>
                  <span className="font-medium text-foreground">{r.table}</span> via {r.via} — {r.how}
                </li>
              ))}
            </ul>
          </div>

          {entity.rawFeeds?.length ? (
            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Raw feeds into this entity
              </h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {entity.rawFeeds.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function DataDictionaryPage() {
  const [lens, setLens] = useState<Lens | "All">("Operations");
  const [openId, setOpenId] = useState<string | null>("T14");

  const list = useMemo(
    () => (lens === "All" ? entities : entitiesByLens(lens)),
    [lens],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Curated database foundation
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Data dictionary</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          These are the entities raw material maps <em>into</em> — not the raw extracts themselves.
          Financial (Salesforce), Operations (NICE / Genesys / Amazon Connect · EPCR), and CSM
          Outcomes all land in one curated model keyed by Client. Full field-by-field raw mapping
          comes later; this page is the contract every feed must satisfy.
        </p>
        <p className="text-sm">
          <Link to="/design" className="text-teal-800 hover:underline">
            ← Three lenses concept
          </Link>
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-teal-200 bg-teal-50/40">
        <div className="border-b border-teal-200/80 bg-slate-950 px-5 py-4 text-white">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-200/90">
            Operations · multi-platform pattern
          </p>
          <h2 className="mt-1 text-lg font-semibold">One canonical metric, many raw names</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            EPCR (Amazon Connect), NICE, and Genesys may label the same idea differently. They all
            resolve to <span className="font-mono text-teal-200">T14_Metric_Catalogue</span> via{" "}
            <span className="font-mono text-teal-200">T15_Metric_Platform_Source</span>. Cleaned
            values land only in <span className="font-mono text-teal-200">T16_Operational_KPI_Fact</span>.
          </p>
        </div>
        <pre className="overflow-x-auto bg-slate-950/95 px-5 py-4 text-xs leading-relaxed text-slate-100">
{`Raw OOTB extracts
  Amazon Connect / EPCR  ─┐
  NICE CXone             ─┼─► T15 (alias + report location + transform)
  Genesys Cloud          ─┘         │
                                    ▼
                          T14 Metric_Catalogue   ← single entity (e.g. MET-015 AHT)
                                    │
                                    ▼
                          T16 Operational_KPI_Fact  (Numerator, Denominator, Period)`}
        </pre>
        <div className="space-y-4 p-5">
          {metricAliasExamples.map((ex) => (
            <div key={ex.metricId} className="rounded-xl border bg-white/80 p-4">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-xs text-muted-foreground">{ex.metricId}</span>
                <span className="font-semibold">{ex.canonicalName}</span>
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {ex.aliases.map((a) => (
                  <li key={a.platformId} className="grid gap-1 md:grid-cols-[9rem_1fr]">
                    <span className="text-xs font-medium text-teal-900">{a.platform}</span>
                    <span className="text-muted-foreground">
                      Raw name ≈ <span className="font-medium text-foreground">“{a.sourceName}”</span>
                      {" · "}
                      {a.notes}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Examples only — the full raw-field dictionary is a follow-on exercise. Every new source
            column must add a T15 row pointing at an existing or new T14 Metric_ID.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(["All", ...lensOrder] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLens(l)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium transition",
                lens === l
                  ? "border-teal-800 bg-teal-900 text-white"
                  : "bg-card hover:border-teal-700/40",
              )}
            >
              {l}
              {l !== "All" ? (
                <span className="ml-1 opacity-70">({entitiesByLens(l).length})</span>
              ) : (
                <span className="ml-1 opacity-70">({entities.length})</span>
              )}
            </button>
          ))}
        </div>
        {lens !== "All" ? (
          <p className="text-sm text-muted-foreground">{lensBlurb[lens]}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            All foundation tables across Shared · Financial · Operations · Outcomes · Governance.
          </p>
        )}
      </section>

      <section className="space-y-3">
        {list.map((entity) => (
          <EntityCard
            key={entity.table}
            entity={entity}
            open={openId === entity.table}
            onToggle={() => setOpenId((cur) => (cur === entity.table ? null : entity.table))}
          />
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Relationship skeleton</h2>
        <pre className="overflow-x-auto rounded-xl border bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
{`T01_Client (Shared)
  ├─ T02_Ministry → T03_Program_Area
  ├─ T04_CSM
  │
  ├─ Financial
  │    T05_CSM_Allocation · T06_Contract · T07_Client_Revenue
  │
  ├─ Operations
  │    T08_Platform → T09_Deployment
  │    T10_Domain → T11_Capability → T12_Platform_Support
  │                              → T13_Client_Capability
  │    T14_Metric_Catalogue ← T15_Metric_Platform_Source (NICE|GEN|AMZ/EPCR)
  │                       └→ T16_Operational_KPI_Fact
  │
  └─ Outcomes
       T17_Engagement → T18_Business_Outcome → T19_Outcome_KPI → T14
                      → Outcome_Action_Link ↔ T20_Action
       T21_Insight_Context → T14 (+ optional T18)

T22_ETL_Load_Log · T23_Client_Source_Map (Governance)`}
        </pre>
      </section>
    </div>
  );
}
