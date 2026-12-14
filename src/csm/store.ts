import seed from "./data/csmSeed.json";
import { daysBetween } from "./format";
import type {
  ActionRow,
  Client,
  ClientCapability,
  Contract,
  CsmAllocation,
  CsmSeed,
  Deployment,
  DeploymentMaturity,
  Engagement,
  Insight,
  Metric,
  MetricFact,
  Ministry,
  Outcome,
  OutcomeKpi,
  Platform,
  PortfolioRow,
  ProgramArea,
  RevenueRow,
} from "./types";

const data = seed as CsmSeed;

function inWindow(periodStart: string): boolean {
  return periodStart >= data.meta.windowStart && periodStart <= data.meta.latestMonth;
}

function activeAllocation(a: CsmAllocation): boolean {
  if (a.Allocation_Status !== "Active" && a.Allocation_Status !== "Planned") return false;
  const asOf = data.meta.asOfDate;
  if (a.Allocation_Start && a.Allocation_Start > asOf) return a.Allocation_Status === "Planned";
  if (a.Allocation_End && a.Allocation_End < asOf) return false;
  return a.Allocation_Status === "Active";
}

export const csmStore = {
  meta: data.meta,

  clients(): Client[] {
    return data.tables.T01_Client;
  },

  client(id: string): Client | undefined {
    return data.tables.T01_Client.find((c) => c.Client_ID === id);
  },

  ministries(clientId?: string): Ministry[] {
    const rows = data.tables.T02_Ministry;
    return clientId ? rows.filter((m) => m.Client_ID === clientId) : rows;
  },

  programAreas(clientId?: string): ProgramArea[] {
    const rows = data.tables.T03_Program_Area;
    return clientId ? rows.filter((p) => p.Client_ID === clientId) : rows;
  },

  platforms(): Platform[] {
    return data.tables.T08_Platform;
  },

  deployments(clientId?: string): Deployment[] {
    const rows = data.tables.T09_Deployment;
    return clientId ? rows.filter((d) => d.Client_ID === clientId) : rows;
  },

  contracts(clientId?: string): Contract[] {
    const rows = data.tables.T06_Contract;
    return clientId ? rows.filter((c) => c.Client_ID === clientId) : rows;
  },

  allocations(clientId?: string): CsmAllocation[] {
    const rows = data.tables.T05_CSM_Allocation;
    return clientId ? rows.filter((a) => a.Client_ID === clientId) : rows;
  },

  csms() {
    return data.tables.T04_CSM;
  },

  csmName(id: string): string {
    return data.tables.T04_CSM.find((c) => c.CSM_ID === id)?.CSM_Name ?? id;
  },

  revenue(clientId?: string): RevenueRow[] {
    const rows = data.tables.T07_Client_Revenue.filter((r) => inWindow(r.Period_Start));
    return clientId ? rows.filter((r) => r.Client_ID === clientId) : rows;
  },

  revenueTotals(clientId?: string) {
    const rows = this.revenue(clientId);
    return rows.reduce(
      (acc, r) => {
        acc.actual += r.Actual_Revenue_CAD ?? 0;
        acc.expected += r.Expected_Revenue_CAD ?? 0;
        return acc;
      },
      { actual: 0, expected: 0 },
    );
  },

  metrics(): Metric[] {
    return data.tables.T14_Metric_Catalogue;
  },

  mvpMetrics(): Metric[] {
    return data.tables.T14_Metric_Catalogue.filter((m) => String(m.In_MVP).toUpperCase() === "Y");
  },

  metric(id: string): Metric | undefined {
    return data.tables.T14_Metric_Catalogue.find((m) => m.Metric_ID === id);
  },

  facts(opts?: {
    clientId?: string;
    deploymentId?: string;
    metricId?: string;
    periodStart?: string;
  }): MetricFact[] {
    let rows = data.tables.T16_Operational_KPI_Fact;
    if (opts?.clientId) rows = rows.filter((f) => f.Client_ID === opts.clientId);
    if (opts?.deploymentId) rows = rows.filter((f) => f.Deployment_ID === opts.deploymentId);
    if (opts?.metricId) rows = rows.filter((f) => f.Metric_ID === opts.metricId);
    if (opts?.periodStart) rows = rows.filter((f) => f.Period_Start === opts.periodStart);
    return rows;
  },

  latestFacts(clientId?: string, metricIds?: string[]): MetricFact[] {
    const latest = data.meta.latestMonth;
    let rows = this.facts({ clientId, periodStart: latest });
    if (metricIds?.length) {
      const set = new Set(metricIds);
      rows = rows.filter((f) => set.has(f.Metric_ID));
    }
    return rows;
  },

  engagements(clientId?: string): Engagement[] {
    const rows = data.tables.T17_Engagement;
    return clientId ? rows.filter((e) => e.Client_ID === clientId) : rows;
  },

  outcomes(clientId?: string): Outcome[] {
    const rows = data.tables.T18_Business_Outcome;
    return clientId ? rows.filter((o) => o.Client_ID === clientId) : rows;
  },

  outcomeKpis(outcomeId?: string): OutcomeKpi[] {
    const rows = data.tables.T19_Outcome_KPI;
    return outcomeId ? rows.filter((k) => k.Outcome_ID === outcomeId) : rows;
  },

  actions(clientId?: string): ActionRow[] {
    const rows = data.tables.T20_Action;
    return clientId ? rows.filter((a) => a.Client_ID === clientId) : rows;
  },

  insights(clientId?: string): Insight[] {
    const rows = data.tables.T21_Insight_Context;
    return clientId ? rows.filter((i) => i.Client_ID === clientId) : rows;
  },

  capabilityDomains() {
    return data.tables.T10_Capability_Domain;
  },

  capabilities() {
    return data.tables.T11_Capability_Catalogue;
  },

  clientCapabilities(deploymentId?: string): ClientCapability[] {
    const rows = data.tables.T13_Client_Capability;
    return deploymentId ? rows.filter((c) => c.Deployment_ID === deploymentId) : rows;
  },

  maturity(deploymentId?: string): DeploymentMaturity[] {
    const rows = data.derived.deploymentMaturity;
    return deploymentId ? rows.filter((m) => m.Deployment_ID === deploymentId) : rows;
  },

  clientMaturity(clientId: string): number | null {
    const rows = this.maturity().filter((m) => m.Client_ID === clientId);
    if (!rows.length) return null;
    const score = rows.reduce((s, r) => s + r.weightedScore, 0);
    const max = rows.reduce((s, r) => s + r.weightedMax, 0);
    return max ? score / max : null;
  },

  platformName(id: string): string {
    return data.tables.T08_Platform.find((p) => p.Platform_ID === id)?.Platform_Name ?? id;
  },

  programName(id: string): string {
    if (!id) return "n/a";
    return (
      data.tables.T03_Program_Area.find((p) => p.Program_Area_ID === id)?.Program_Area_Name ?? id
    );
  },

  portfolio(): PortfolioRow[] {
    return this.clients().map((client) => {
      const rev = this.revenueTotals(client.Client_ID);
      const variancePct =
        rev.expected > 0 ? (rev.actual - rev.expected) / rev.expected : null;
      const allocs = this.allocations(client.Client_ID).filter(activeAllocation);
      const allocatedDays = allocs.reduce((s, a) => s + (a.Allocated_Days_Per_Month ?? 0), 0);
      const contract = this.contracts(client.Client_ID).find(
        (c) => c.Contract_Status === "Active" || c.Contract_Status === "Renewal Pending",
      );
      const committedDays = contract?.CSM_Committed_Days_Per_Month ?? 0;
      const nextRenewal = contract?.Renewal_Date ?? "";
      const daysToRenewal = nextRenewal
        ? daysBetween(data.meta.asOfDate, nextRenewal)
        : null;
      const renewalFlag =
        daysToRenewal !== null &&
        daysToRenewal >= 0 &&
        daysToRenewal <= data.meta.renewalWindowDays;
      const deployments = this.deployments(client.Client_ID).filter(
        (d) => d.Deployment_Status === "Active",
      ).length;
      const openActions = this.actions(client.Client_ID).filter(
        (a) => !["Completed", "Closed", "Cancelled"].includes(a.Action_Status),
      ).length;
      const outcomesAtRisk = this.outcomes(client.Client_ID).filter((o) =>
        /at risk/i.test(o.Outcome_Status),
      ).length;

      return {
        client,
        actualT12: rev.actual,
        expectedT12: rev.expected,
        variancePct,
        allocatedDays,
        committedDays,
        allocationGap: allocatedDays - committedDays,
        nextRenewal,
        daysToRenewal,
        renewalFlag,
        deployments,
        maturityPct: this.clientMaturity(client.Client_ID),
        openActions,
        outcomesAtRisk,
      };
    });
  },

  portfolioKpis() {
    const rows = this.portfolio();
    const actual = rows.reduce((s, r) => s + r.actualT12, 0);
    const expected = rows.reduce((s, r) => s + r.expectedT12, 0);
    const withCsm = rows.filter((r) => r.client.CSM_Coverage_Status === "Assigned").length;
    const unassignedRevenue = rows
      .filter((r) => r.client.CSM_Coverage_Status === "Unassigned")
      .reduce((s, r) => s + r.actualT12, 0);
    const atRiskOutcomes = rows.reduce((s, r) => s + r.outcomesAtRisk, 0);
    const openActions = rows.reduce((s, r) => s + r.openActions, 0);
    return {
      clients: rows.length,
      withCsm,
      coverageRate: rows.length ? withCsm / rows.length : 0,
      actual,
      expected,
      variancePct: expected ? (actual - expected) / expected : null,
      unassignedRevenue,
      atRiskOutcomes,
      openActions,
      renewalsSoon: rows.filter((r) => r.renewalFlag).length,
    };
  },

  monthlyRevenueTrend(clientId?: string) {
    const map = new Map<string, { period: string; actual: number; expected: number }>();
    for (const r of this.revenue(clientId)) {
      const cur = map.get(r.Period_Start) ?? {
        period: r.Period_Start,
        actual: 0,
        expected: 0,
      };
      cur.actual += r.Actual_Revenue_CAD ?? 0;
      cur.expected += r.Expected_Revenue_CAD ?? 0;
      map.set(r.Period_Start, cur);
    }
    return [...map.values()].sort((a, b) => a.period.localeCompare(b.period));
  },

  metricTrend(clientId: string, metricId: string, deploymentId?: string) {
    let rows = this.facts({ clientId, metricId }).filter((f) => inWindow(f.Period_Start));
    if (deploymentId) rows = rows.filter((f) => f.Deployment_ID === deploymentId);
    const byPeriod = new Map<string, { period: string; value: number; n: number }>();
    for (const f of rows) {
      if (f.Metric_Value === null) continue;
      const cur = byPeriod.get(f.Period_Start) ?? {
        period: f.Period_Start,
        value: 0,
        n: 0,
      };
      // Prefer weighted ratio when numerator/denominator present
      if (f.Numerator !== null && f.Denominator !== null && f.Denominator !== 0) {
        cur.value += f.Numerator;
        cur.n += f.Denominator;
      } else {
        cur.value += f.Metric_Value;
        cur.n += 1;
      }
      byPeriod.set(f.Period_Start, cur);
    }
    return [...byPeriod.values()]
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((r) => ({
        period: r.period,
        value: r.n ? r.value / r.n : null,
      }));
  },

  tableCounts() {
    return Object.fromEntries(
      Object.entries(data.tables).map(([k, v]) => [k, (v as unknown[]).length]),
    );
  },
};
