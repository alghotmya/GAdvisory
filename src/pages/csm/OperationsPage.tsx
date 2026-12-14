import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SimpleBars } from "../../components/csm/SimpleBars";
import { metricDisplay } from "../../csm/format";
import { csmStore } from "../../csm/store";

export function OperationsPage() {
  const [params] = useSearchParams();
  const clients = csmStore.clients();
  const mvp = csmStore.mvpMetrics();
  const [clientId, setClientId] = useState(params.get("client") || clients[0]?.Client_ID || "");
  const [metricId, setMetricId] = useState(mvp[0]?.Metric_ID || "MET-015");

  const deployments = csmStore.deployments(clientId);
  const [deploymentId, setDeploymentId] = useState("");
  const effectiveDeployment = deploymentId || deployments[0]?.Deployment_ID || "";

  const trend = useMemo(
    () => csmStore.metricTrend(clientId, metricId, effectiveDeployment || undefined),
    [clientId, metricId, effectiveDeployment],
  );
  const metric = csmStore.metric(metricId);
  const latest = csmStore
    .latestFacts(clientId)
    .filter((f) => !effectiveDeployment || f.Deployment_ID === effectiveDeployment)
    .filter((f) => mvp.some((m) => m.Metric_ID === f.Metric_ID));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Layer 2 · NICE / Genesys / Amazon Connect
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Operational Performance</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Platform-agnostic MVP metrics mapped from each platform&apos;s OOTB reports. Incident
          management metrics are excluded. Numbers alone are incomplete without Layer 3 context.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 rounded-lg border bg-card p-3 shadow-sm">
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">Client</span>
          <select
            className="rounded border bg-background px-2 py-1.5 text-sm"
            value={clientId}
            onChange={(e) => {
              setClientId(e.target.value);
              setDeploymentId("");
            }}
          >
            {clients.map((c) => (
              <option key={c.Client_ID} value={c.Client_ID}>
                {c.Client_Name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">Deployment</span>
          <select
            className="rounded border bg-background px-2 py-1.5 text-sm"
            value={effectiveDeployment}
            onChange={(e) => setDeploymentId(e.target.value)}
          >
            {deployments.map((d) => (
              <option key={d.Deployment_ID} value={d.Deployment_ID}>
                {d.Deployment_Name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">Metric</span>
          <select
            className="min-w-[220px] rounded border bg-background px-2 py-1.5 text-sm"
            value={metricId}
            onChange={(e) => setMetricId(e.target.value)}
          >
            {mvp.map((m) => (
              <option key={m.Metric_ID} value={m.Metric_ID}>
                {m.Metric_Name}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto self-end text-xs text-muted-foreground">
          <Link className="text-sky-800 hover:underline" to={`/clients/${clientId}`}>
            Open Client 360
          </Link>
        </div>
      </div>

      <section className="rounded-lg border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">{metric?.Metric_Name}</h2>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              {metric?.Business_Definition} Polarity: {metric?.Polarity}.{" "}
              {metric?.Comparability_Notes}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Latest month</div>
            <div className="text-xl font-semibold tabular-nums">
              {metricDisplay(
                trend.length ? trend[trend.length - 1].value : null,
                metric?.Unit ?? "",
              )}
            </div>
          </div>
        </div>
        <div className="mt-4">
          <SimpleBars
            values={trend.map((t) => t.value ?? 0)}
            labels={trend.map((t) => t.period.slice(5, 7))}
            formatValue={(n) => metricDisplay(n, metric?.Unit ?? "")}
          />
        </div>
      </section>

      <section className="rounded-lg border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">
            MVP metric pack · {csmStore.meta.latestMonth}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Metric</th>
                <th className="px-3 py-2">Domain</th>
                <th className="px-3 py-2">Value</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Polarity</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((f) => {
                const m = csmStore.metric(f.Metric_ID);
                return (
                  <tr key={f.Fact_ID} className="border-t">
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        className="text-left font-medium text-sky-800 hover:underline"
                        onClick={() => setMetricId(f.Metric_ID)}
                      >
                        {m?.Metric_Name}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{m?.Operational_Domain}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {metricDisplay(f.Metric_Value, m?.Unit ?? "")}
                    </td>
                    <td className="px-3 py-2">{m?.Unit}</td>
                    <td className="px-3 py-2">{m?.Polarity}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border bg-card p-4 text-sm shadow-sm">
        <h2 className="text-sm font-semibold">Metric catalogue (MVP = Y)</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {mvp.length} metrics in the demo pack. Full catalogue has{" "}
          {csmStore.metrics().length} definitions including caveated / platform-specific items.
        </p>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {mvp.map((m) => (
            <li key={m.Metric_ID} className="rounded border p-2 text-xs">
              <div className="font-medium text-sm">{m.Metric_Name}</div>
              <div className="text-muted-foreground">
                {m.Operational_Domain} · {m.Aggregation_Method}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Design note for Power BI: do not average averages. Prefer numerator / denominator columns
          and <code className="rounded bg-muted px-1">DIVIDE(SUM(num), SUM(den))</code> for
          weighted ratios such as AHT, abandonment and service level.
        </p>
      </section>
    </div>
  );
}
