import { Link } from "react-router-dom";
import {
  entities,
  entitiesByLens,
  lensOrder,
  type Lens,
} from "../../csm/dataDictionary";
import { csmStore } from "../../csm/store";

const domainLabels: Record<Exclude<Lens, "Shared" | "Governance">, string> = {
  Financial: "Lens 1 · Financial",
  Operations: "Lens 2 · Operations",
  Outcomes: "Lens 3 · CSM Outcomes",
};

const inventory = lensOrder.map((lens) => {
  const rows = entitiesByLens(lens);
  return {
    lens,
    count: rows.length,
    tables: rows.map((e) => ({ id: e.id, table: e.table, purpose: e.purpose, kind: e.kind })),
  };
});

const totalTables = entities.length;

export function CsmDesignPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-12">
      {/* 1. Concept */}
      <header className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Database design brief
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          One curated database. Three lenses. One client key.
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Raw Salesforce, NICE, Genesys, and Amazon Connect / EPCR data never feed Power BI
          directly. They are cleaned into <strong className="font-medium text-foreground">{totalTables} foundation tables</strong>.
          Every fact joins on <span className="font-mono text-sm text-foreground">Client_ID</span>.
          That is the whole design.
        </p>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link
            to="/data-dictionary"
            className="rounded-md bg-teal-900 px-3 py-2 font-medium text-white hover:bg-teal-800"
          >
            Open field dictionary
          </Link>
          <Link
            to="/clients"
            className="rounded-md border px-3 py-2 font-medium hover:border-teal-700/40"
          >
            See Client 360
          </Link>
        </div>
      </header>

      {/* 2. Three lenses */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">1 · The three lenses</h2>
        <p className="text-sm text-muted-foreground">
          Ask three different questions about the same client. Keep the answers in separate fact
          tables, linked by shared keys.
        </p>
        <div className="grid gap-3">
          <LensCard
            n="1"
            name="Financial"
            source="Salesforce"
            ask="Are we covered commercially?"
            tables={entitiesByLens("Financial").length}
            points={[
              "Revenue actual vs expected",
              "Contracts and renewals",
              "CSM days allocated vs committed",
            ]}
            alone="Money without delivery or advice."
            href="/financial"
          />
          <LensCard
            n="2"
            name="Operations"
            source="NICE · Genesys · Connect / EPCR"
            ask="Is the platform performing?"
            tables={entitiesByLens("Operations").length}
            points={[
              "Canonical KPIs (one AHT, many raw names)",
              "Deployments per client / program",
              "Cleaned monthly facts (numerator ÷ denominator)",
            ]}
            alone="What happened — not what we promised."
            href="/operations"
          />
          <LensCard
            n="3"
            name="CSM Outcomes"
            source="Structured CSM input"
            ask="What did we agree, and are we delivering it?"
            tables={entitiesByLens("Outcomes").length}
            points={[
              "Engagements and priorities",
              "Agreed outcomes + actions (M:N)",
              "Insight context (why a metric move is good or bad)",
            ]}
            alone="This is outcome-as-a-service. Without it, the other two lenses are only a report."
            href="/outcomes"
          />
        </div>
      </section>

      {/* 3. Table inventory */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">2 · Tables by domain</h2>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{totalTables} tables</span> total —
          Shared masters + three lenses + Governance. Click any name in the{" "}
          <Link to="/data-dictionary" className="text-teal-800 underline">
            data dictionary
          </Link>{" "}
          for fields and grain.
        </p>

        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-slate-950 text-xs uppercase tracking-wide text-slate-300">
              <tr>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Tables</th>
                <th className="px-4 py-3">What lives here</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((row) => (
                <tr key={row.lens} className="border-t">
                  <td className="px-4 py-3 font-medium">
                    {row.lens === "Financial" ||
                    row.lens === "Operations" ||
                    row.lens === "Outcomes"
                      ? domainLabels[row.lens]
                      : row.lens}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold text-teal-900">
                    {row.count}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.tables.map((t) => t.id).join(", ")}
                  </td>
                </tr>
              ))}
              <tr className="border-t bg-slate-50">
                <td className="px-4 py-3 font-semibold">Total</td>
                <td className="px-4 py-3 tabular-nums font-semibold">{totalTables}</td>
                <td className="px-4 py-3 text-muted-foreground">Curated foundation</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="space-y-4">
          {inventory.map((row) => (
            <div key={row.lens} className="rounded-xl border p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold">
                  {row.lens}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    · {row.count} tables
                  </span>
                </h3>
              </div>
              <ul className="mt-3 space-y-2">
                {row.tables.map((t) => (
                  <li key={t.table} className="text-sm">
                    <span className="font-mono text-xs text-muted-foreground">{t.id}</span>{" "}
                    <span className="font-medium">{t.table}</span>
                    <span className="ml-2 rounded border px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                      {t.kind}
                    </span>
                    <p className="mt-0.5 text-muted-foreground">{t.purpose}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ER diagram */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">3 · How the tables relate</h2>
        <p className="text-sm text-muted-foreground">
          Read top-down. Everything hangs off Client. Ops multi-platform cleansing is the{" "}
          <span className="font-mono text-foreground">T14 ← T15 → T16</span> chain. Outcomes join
          ops through <span className="font-mono text-foreground">T19</span> on the same Metric_ID.
        </p>
        <pre className="overflow-x-auto rounded-xl border bg-slate-950 p-5 text-[11px] leading-relaxed text-slate-100 sm:text-xs">
{`T01_Client                          ← master key for all lenses
  │
  ├── Shared
  │     T02_Ministry ──► T03_Program_Area   (GoO hierarchy only)
  │     T04_CSM                             (people)
  │
  ├── Financial
  │     T05_CSM_Allocation   (CSM_ID → T04, optional Program_Area)
  │     T06_Contract
  │     T07_Client_Revenue   (Extract_ID → T22)
  │
  ├── Operations
  │     T08_Platform ──► T09_Deployment ──► T16_Operational_KPI_Fact
  │                           │                    ▲
  │                           │                    │ Metric_ID
  │                           ▼                    │
  │     T10_Domain → T11_Capability → T12_Platform_Support
  │                           │         T13_Client_Capability
  │                           │
  │     T14_Metric_Catalogue ◄── T15_Metric_Platform_Source
  │           │                    (NICE | Genesys | Connect/EPCR
  │           │                     raw names → one Metric_ID)
  │           └──────────────────► T16_Operational_KPI_Fact
  │
  └── Outcomes
        T17_Engagement ──► T18_Business_Outcome ──► T19_Outcome_KPI ──► T14
              │                      │
              │                      └── Outcome_Action_Link ◄──► T20_Action
              │
              └── T21_Insight_Context ──► T14  (+ optional link to T18)

Governance (cross-cutting)
  T22_ETL_Load_Log          lineage for T07 + T16
  T23_Client_Source_Map     which raw systems feed each client`}
        </pre>
      </section>

      {/* 5. Ops pattern callout */}
      <section className="space-y-4 rounded-2xl border border-teal-200 bg-teal-50/50 p-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-800">
          Most important pattern · Operations
        </p>
        <h2 className="text-xl font-semibold text-teal-950">
          Many raw names → one database entity
        </h2>
        <p className="text-sm leading-relaxed text-teal-950/90">
          Platforms name the same KPI differently (“AHT”, “Avg Handle Time”, “Customer average
          handle time”). They must not create three fact columns. They map through{" "}
          <strong className="font-semibold">T15</strong> into one{" "}
          <strong className="font-semibold">T14 Metric_ID</strong>. Only cleaned values land in{" "}
          <strong className="font-semibold">T16</strong>.
        </p>
        <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
{`Raw extracts
  Amazon Connect / EPCR  ─┐
  NICE CXone             ─┼─► T15 alias + transform
  Genesys Cloud          ─┘         │
                                    ▼
                          T14 Metric_Catalogue   e.g. MET-015 AHT
                                    │
                                    ▼
                          T16 Operational_KPI_Fact
                          (Numerator, Denominator, Period, Deployment)`}
        </pre>
        <p className="text-sm text-teal-950/90">
          <strong className="font-semibold">Rule:</strong> for ratios, store Numerator and
          Denominator. In Power BI use{" "}
          <span className="font-mono text-xs">DIVIDE(SUM(num), SUM(den))</span>. Never average
          Metric_Value across months or deployments.
        </p>
      </section>

      {/* 6. Why outcomes */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">4 · Why the Outcomes layer is required</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            <span className="font-medium text-foreground">Financial + Operations</span> answer{" "}
            <em>what happened</em> (systems).
          </li>
          <li>
            <span className="font-medium text-foreground">Outcomes</span> answer{" "}
            <em>what we agreed, what we are doing, and how to read the numbers with the client</em>.
          </li>
          <li>
            <span className="font-medium text-foreground">T19</span> links an agreed outcome to a
            canonical Metric_ID — so advice is evidence-backed.
          </li>
          <li>
            <span className="font-medium text-foreground">T21</span> stores polarity context (higher
            AHT can be good or bad). Portfolio traffic lights must not hard-code direction.
          </li>
        </ul>
      </section>

      {/* 7. Instructions */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">5 · Instructions for the data / BI team</h2>
        <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
          <li>
            <span className="font-medium text-foreground">Build the curated DB first</span> — create
            the {totalTables} tables above (or views with the same names). Do not model Power BI on
            raw vendor extracts.
          </li>
          <li>
            <span className="font-medium text-foreground">Keys</span> — relate everything through{" "}
            <span className="font-mono text-xs">Client_ID</span>, then{" "}
            <span className="font-mono text-xs">Deployment_ID</span>,{" "}
            <span className="font-mono text-xs">Metric_ID</span>,{" "}
            <span className="font-mono text-xs">Outcome_ID</span>,{" "}
            <span className="font-mono text-xs">CSM_ID</span> as shown in the diagram.
          </li>
          <li>
            <span className="font-medium text-foreground">Ops feeds</span> — for each new raw
            column from NICE / Genesys / Connect, add a{" "}
            <span className="font-mono text-xs">T15</span> row pointing at an existing or new{" "}
            <span className="font-mono text-xs">T14</span> Metric_ID, then load{" "}
            <span className="font-mono text-xs">T16</span>.
          </li>
          <li>
            <span className="font-medium text-foreground">GoO hierarchy</span> — use T02 / T03 only
            when <span className="font-mono text-xs">Uses_Ministry_Hierarchy = Y</span>. Other
            clients stay flat on Client.
          </li>
          <li>
            <span className="font-medium text-foreground">Grain</span> — MVP facts are monthly
            (Period_Start = month start). Window: {csmStore.meta.windowStart} →{" "}
            {csmStore.meta.latestMonth}.
          </li>
          <li>
            <span className="font-medium text-foreground">App pages map 1:1</span> — Portfolio ={" "}
            across clients; Client 360 = one client × all three lenses; Financial / Operations /
            Outcomes = one lens × all clients.
          </li>
          <li>
            <span className="font-medium text-foreground">Field-level detail</span> — use the{" "}
            <Link to="/data-dictionary" className="text-teal-800 underline">
              data dictionary
            </Link>{" "}
            for every column, PK/FK, and raw-feed note. Full vendor field mapping is a follow-on
            exercise on top of T15.
          </li>
        </ol>
      </section>

      {/* 8. App map */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">6 · How the app uses this model</h2>
        <div className="space-y-2">
          {[
            { to: "/", label: "Portfolio", role: "Across the book — KPIs + all profile cards" },
            {
              to: "/clients",
              label: "Client 360",
              role: "Filter clients → open one profile → all three lenses for that client",
            },
            { to: "/financial", label: "Financial", role: "Lens 1 across clients" },
            { to: "/operations", label: "Operations", role: "Lens 2 across clients" },
            { to: "/outcomes", label: "Outcomes", role: "Lens 3 across clients" },
            {
              to: "/data-dictionary",
              label: "Data dictionary",
              role: "Entity definitions, fields, relationships",
            },
          ].map((p) => (
            <div
              key={p.to}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm"
            >
              <div>
                <div className="font-medium">{p.label}</div>
                <div className="text-muted-foreground">{p.role}</div>
              </div>
              <Link className="text-xs font-medium text-teal-800 hover:underline" to={p.to}>
                Open
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="rounded-xl border bg-card p-4 text-xs text-muted-foreground">
        Seed window {csmStore.meta.windowStart} → {csmStore.meta.latestMonth}. This React app is the
        living design stand-in until the curated DB and Power BI semantic model ship.
      </footer>
    </article>
  );
}

function LensCard({
  n,
  name,
  source,
  ask,
  tables,
  points,
  alone,
  href,
}: {
  n: string;
  name: string;
  source: string;
  ask: string;
  tables: number;
  points: string[];
  alone: string;
  href: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-start justify-between gap-3 bg-slate-950 px-4 py-3 text-white">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-200/90">
            Lens {n} · {source} · {tables} tables
          </p>
          <h3 className="mt-1 text-lg font-semibold">{name}</h3>
          <p className="mt-1 text-sm text-slate-300">{ask}</p>
        </div>
        <Link
          to={href}
          className="rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/15"
        >
          Open
        </Link>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-[1.2fr_1fr]">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-950">
          <span className="font-semibold">Alone: </span>
          {alone}
        </p>
      </div>
    </div>
  );
}
