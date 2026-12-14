import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import seed from "./data/csmSeed.json";
import { daysBetween } from "./format";
import { csmStore } from "./store";
import type {
  ActionRow,
  Client,
  Contract,
  CsmAllocation,
  CsmSeed,
  Engagement,
  Insight,
  Outcome,
  OutcomeActionLink,
  OutcomeKpi,
  PortfolioRow,
  RevenueRow,
} from "./types";

/** Bump when seed data is replaced so local edits from prior seeds are discarded. */
const STORAGE_KEY = "csm-intelligence-sor-v3-dummy";

type Workspace = {
  clients: Client[];
  contracts: Contract[];
  allocations: CsmAllocation[];
  revenue: RevenueRow[];
  engagements: Engagement[];
  outcomes: Outcome[];
  outcomeKpis: OutcomeKpi[];
  actions: ActionRow[];
  outcomeActionLinks: OutcomeActionLink[];
  insights: Insight[];
};

type CsmCtx = {
  meta: typeof csmStore.meta;
  workspace: Workspace;
  resetWorkspace: () => void;
  clients: () => Client[];
  client: (id: string) => Client | undefined;
  contracts: (clientId?: string) => Contract[];
  allocations: (clientId?: string) => CsmAllocation[];
  revenue: (clientId?: string) => RevenueRow[];
  revenueTotals: (clientId?: string) => { actual: number; expected: number };
  portfolio: () => PortfolioRow[];
  portfolioKpis: () => {
    clients: number;
    withCsm: number;
    coverageRate: number;
    actual: number;
    expected: number;
    variancePct: number | null;
    unassignedRevenue: number;
    atRiskOutcomes: number;
    openActions: number;
    renewalsSoon: number;
  };
  engagements: (clientId?: string) => Engagement[];
  outcomes: (clientId?: string) => Outcome[];
  outcomeKpis: (outcomeId?: string) => OutcomeKpi[];
  actions: (clientId?: string) => ActionRow[];
  insights: (clientId?: string) => Insight[];
  linksForOutcome: (outcomeId: string) => OutcomeActionLink[];
  linksForAction: (actionId: string) => OutcomeActionLink[];
  actionsForOutcome: (outcomeId: string) => ActionRow[];
  outcomesForAction: (actionId: string) => Outcome[];
  setActionOutcomes: (actionId: string, clientId: string, outcomeIds: string[]) => void;
  upsertClient: (row: Client) => void;
  deleteClient: (id: string) => void;
  upsertContract: (row: Contract) => void;
  deleteContract: (id: string) => void;
  upsertAllocation: (row: CsmAllocation) => void;
  deleteAllocation: (id: string) => void;
  upsertRevenue: (row: RevenueRow) => void;
  deleteRevenue: (id: string) => void;
  upsertEngagement: (row: Engagement) => void;
  deleteEngagement: (id: string) => void;
  upsertOutcome: (row: Outcome) => void;
  deleteOutcome: (id: string) => void;
  upsertOutcomeKpi: (row: OutcomeKpi) => void;
  deleteOutcomeKpi: (id: string) => void;
  upsertAction: (row: ActionRow) => void;
  deleteAction: (id: string) => void;
  upsertInsight: (row: Insight) => void;
  deleteInsight: (id: string) => void;
  nextId: (prefix: string) => string;
};

const Ctx = createContext<CsmCtx | null>(null);

function enrichOutcome(o: Outcome): Outcome {
  return {
    ...o,
    Raised_By: o.Raised_By || csmStore.csmName(o.CSM_ID) || o.Customer_Sponsor_Role || "",
    Raised_Date: o.Raised_Date || o.Agreed_Date || "",
    Measuring: o.Measuring || o.Outcome_Description || "",
    Last_Updated: o.Last_Updated || o.Agreed_Date || "",
  };
}

function enrichAction(a: ActionRow): ActionRow {
  return {
    ...a,
    Raised_By: a.Raised_By || a.Action_Owner || "",
    Raised_Date: a.Raised_Date || a.Due_Date || "",
    Measuring: a.Measuring || a.Action_Description || "",
    Last_Updated: a.Last_Updated || a.Completion_Date || a.Due_Date || "",
  };
}

function seedWorkspace(): Workspace {
  const data = seed as CsmSeed;
  const outcomes = structuredClone(data.tables.T18_Business_Outcome).map(enrichOutcome);
  const actions = structuredClone(data.tables.T20_Action).map(enrichAction);
  const fromSheet = structuredClone(data.tables.Outcome_Action_Link ?? []);
  const links: OutcomeActionLink[] =
    fromSheet.length > 0
      ? fromSheet
      : actions
          .filter((a) => a.Outcome_ID)
          .map((a) => ({
            Link_ID: `L-${a.Action_ID}-${a.Outcome_ID}`,
            Client_ID: a.Client_ID,
            Outcome_ID: a.Outcome_ID,
            Action_ID: a.Action_ID,
            Contribution: "Primary",
          }));

  return {
    clients: structuredClone(data.tables.T01_Client).map((c) => ({
      ...c,
      Contact_Who: c.Contact_Who || "",
      Contact_Details: c.Contact_Details || "",
      Reference_Notes: c.Reference_Notes || "",
    })),
    contracts: structuredClone(data.tables.T06_Contract),
    allocations: structuredClone(data.tables.T05_CSM_Allocation),
    revenue: structuredClone(data.tables.T07_Client_Revenue),
    engagements: structuredClone(data.tables.T17_Engagement),
    outcomes,
    outcomeKpis: structuredClone(data.tables.T19_Outcome_KPI),
    actions,
    outcomeActionLinks: links,
    insights: structuredClone(data.tables.T21_Insight_Context),
  };
}

function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedWorkspace();
    const parsed = JSON.parse(raw) as Workspace;
    if (!parsed?.clients || !parsed?.outcomes) return seedWorkspace();
    return {
      ...seedWorkspace(),
      ...parsed,
      outcomes: (parsed.outcomes || []).map(enrichOutcome),
      actions: (parsed.actions || []).map(enrichAction),
      outcomeActionLinks: parsed.outcomeActionLinks || [],
    };
  } catch {
    return seedWorkspace();
  }
}

function persist(ws: Workspace) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ws));
}

function upsert<T extends Record<string, unknown>>(rows: T[], idField: string, row: T): T[] {
  const id = String(row[idField] ?? "");
  const idx = rows.findIndex((r) => String(r[idField]) === id);
  if (idx === -1) return [...rows, row];
  const next = rows.slice();
  next[idx] = row;
  return next;
}

function removeById<T extends Record<string, unknown>>(
  rows: T[],
  idField: string,
  id: string,
): T[] {
  return rows.filter((r) => String(r[idField]) !== id);
}

function inWindow(periodStart: string, meta: typeof csmStore.meta) {
  return periodStart >= meta.windowStart && periodStart <= meta.latestMonth;
}

function activeAllocation(a: CsmAllocation, asOf: string) {
  if (a.Allocation_Status !== "Active" && a.Allocation_Status !== "Planned") return false;
  if (a.Allocation_Start && a.Allocation_Start > asOf) return a.Allocation_Status === "Planned";
  if (a.Allocation_End && a.Allocation_End < asOf) return false;
  return a.Allocation_Status === "Active";
}

export function CsmProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace>(() => loadWorkspace());

  const commit = useCallback((updater: (prev: Workspace) => Workspace) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      persist(next);
      return next;
    });
  }, []);

  const value = useMemo<CsmCtx>(() => {
    const meta = csmStore.meta;

    const clients = () => workspace.clients;
    const client = (id: string) => workspace.clients.find((c) => c.Client_ID === id);
    const contracts = (clientId?: string) =>
      clientId
        ? workspace.contracts.filter((c) => c.Client_ID === clientId)
        : workspace.contracts;
    const allocations = (clientId?: string) =>
      clientId
        ? workspace.allocations.filter((a) => a.Client_ID === clientId)
        : workspace.allocations;
    const revenue = (clientId?: string) => {
      const rows = workspace.revenue.filter((r) => inWindow(r.Period_Start, meta));
      return clientId ? rows.filter((r) => r.Client_ID === clientId) : rows;
    };
    const revenueTotals = (clientId?: string) =>
      revenue(clientId).reduce(
        (acc, r) => {
          acc.actual += r.Actual_Revenue_CAD ?? 0;
          acc.expected += r.Expected_Revenue_CAD ?? 0;
          return acc;
        },
        { actual: 0, expected: 0 },
      );

    const engagements = (clientId?: string) =>
      clientId
        ? workspace.engagements.filter((e) => e.Client_ID === clientId)
        : workspace.engagements;
    const outcomes = (clientId?: string) =>
      clientId
        ? workspace.outcomes.filter((o) => o.Client_ID === clientId)
        : workspace.outcomes;
    const outcomeKpis = (outcomeId?: string) =>
      outcomeId
        ? workspace.outcomeKpis.filter((k) => k.Outcome_ID === outcomeId)
        : workspace.outcomeKpis;
    const actions = (clientId?: string) =>
      clientId ? workspace.actions.filter((a) => a.Client_ID === clientId) : workspace.actions;
    const insights = (clientId?: string) =>
      clientId
        ? workspace.insights.filter((i) => i.Client_ID === clientId)
        : workspace.insights;

    const linksForOutcome = (outcomeId: string) =>
      workspace.outcomeActionLinks.filter((l) => l.Outcome_ID === outcomeId);
    const linksForAction = (actionId: string) =>
      workspace.outcomeActionLinks.filter((l) => l.Action_ID === actionId);
    const actionsForOutcome = (outcomeId: string) => {
      const ids = new Set(linksForOutcome(outcomeId).map((l) => l.Action_ID));
      return workspace.actions.filter(
        (a) => ids.has(a.Action_ID) || a.Outcome_ID === outcomeId,
      );
    };
    const outcomesForAction = (actionId: string) => {
      const ids = new Set(linksForAction(actionId).map((l) => l.Outcome_ID));
      const action = workspace.actions.find((a) => a.Action_ID === actionId);
      if (action?.Outcome_ID) ids.add(action.Outcome_ID);
      return workspace.outcomes.filter((o) => ids.has(o.Outcome_ID));
    };

    const portfolio = (): PortfolioRow[] =>
      workspace.clients.map((cli) => {
        const rev = revenueTotals(cli.Client_ID);
        const variancePct = rev.expected > 0 ? (rev.actual - rev.expected) / rev.expected : null;
        const allocs = allocations(cli.Client_ID).filter((a) =>
          activeAllocation(a, meta.asOfDate),
        );
        const allocatedDays = allocs.reduce((s, a) => s + (a.Allocated_Days_Per_Month ?? 0), 0);
        const contract = contracts(cli.Client_ID).find(
          (c) => c.Contract_Status === "Active" || c.Contract_Status === "Renewal Pending",
        );
        const committedDays = contract?.CSM_Committed_Days_Per_Month ?? 0;
        const nextRenewal = contract?.Renewal_Date ?? "";
        const daysToRenewal = nextRenewal ? daysBetween(meta.asOfDate, nextRenewal) : null;
        const renewalFlag =
          daysToRenewal !== null &&
          daysToRenewal >= 0 &&
          daysToRenewal <= meta.renewalWindowDays;
        const deployments = csmStore
          .deployments(cli.Client_ID)
          .filter((d) => d.Deployment_Status === "Active").length;
        const openActions = actions(cli.Client_ID).filter(
          (a) => !["Completed", "Closed", "Cancelled"].includes(a.Action_Status),
        ).length;
        const outcomesAtRisk = outcomes(cli.Client_ID).filter((o) =>
          /at risk/i.test(o.Outcome_Status),
        ).length;

        return {
          client: cli,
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
          maturityPct: csmStore.clientMaturity(cli.Client_ID),
          openActions,
          outcomesAtRisk,
        };
      });

    const portfolioKpis = () => {
      const rows = portfolio();
      const actual = rows.reduce((s, r) => s + r.actualT12, 0);
      const expected = rows.reduce((s, r) => s + r.expectedT12, 0);
      const withCsm = rows.filter((r) => r.client.CSM_Coverage_Status === "Assigned").length;
      const unassignedRevenue = rows
        .filter((r) => r.client.CSM_Coverage_Status === "Unassigned")
        .reduce((s, r) => s + r.actualT12, 0);
      return {
        clients: rows.length,
        withCsm,
        coverageRate: rows.length ? withCsm / rows.length : 0,
        actual,
        expected,
        variancePct: expected ? (actual - expected) / expected : null,
        unassignedRevenue,
        atRiskOutcomes: rows.reduce((s, r) => s + r.outcomesAtRisk, 0),
        openActions: rows.reduce((s, r) => s + r.openActions, 0),
        renewalsSoon: rows.filter((r) => r.renewalFlag).length,
      };
    };

    return {
      meta,
      workspace,
      resetWorkspace: () => {
        const fresh = seedWorkspace();
        persist(fresh);
        setWorkspace(fresh);
      },
      clients,
      client,
      contracts,
      allocations,
      revenue,
      revenueTotals,
      portfolio,
      portfolioKpis,
      engagements,
      outcomes,
      outcomeKpis,
      actions,
      insights,
      linksForOutcome,
      linksForAction,
      actionsForOutcome,
      outcomesForAction,
      setActionOutcomes: (actionId, clientId, outcomeIds) =>
        commit((p) => {
          const others = p.outcomeActionLinks.filter((l) => l.Action_ID !== actionId);
          const links = outcomeIds.map((oid) => ({
            Link_ID: `L-${actionId}-${oid}`,
            Client_ID: clientId,
            Outcome_ID: oid,
            Action_ID: actionId,
            Contribution: "Linked",
          }));
          const actionsNext = p.actions.map((a) =>
            a.Action_ID === actionId
              ? { ...a, Outcome_ID: outcomeIds[0] || "", Last_Updated: meta.asOfDate }
              : a,
          );
          return { ...p, outcomeActionLinks: [...others, ...links], actions: actionsNext };
        }),
      upsertClient: (row) =>
        commit((p) => ({ ...p, clients: upsert(p.clients, "Client_ID", row) })),
      deleteClient: (id) =>
        commit((p) => ({
          ...p,
          clients: removeById(p.clients, "Client_ID", id),
          contracts: p.contracts.filter((c) => c.Client_ID !== id),
          allocations: p.allocations.filter((a) => a.Client_ID !== id),
          revenue: p.revenue.filter((r) => r.Client_ID !== id),
          engagements: p.engagements.filter((e) => e.Client_ID !== id),
          outcomes: p.outcomes.filter((o) => o.Client_ID !== id),
          actions: p.actions.filter((a) => a.Client_ID !== id),
          insights: p.insights.filter((i) => i.Client_ID !== id),
          outcomeActionLinks: p.outcomeActionLinks.filter((l) => l.Client_ID !== id),
          outcomeKpis: p.outcomeKpis.filter((k) => k.Client_ID !== id),
        })),
      upsertContract: (row) =>
        commit((p) => ({ ...p, contracts: upsert(p.contracts, "Contract_ID", row) })),
      deleteContract: (id) =>
        commit((p) => ({ ...p, contracts: removeById(p.contracts, "Contract_ID", id) })),
      upsertAllocation: (row) =>
        commit((p) => ({
          ...p,
          allocations: upsert(p.allocations, "Allocation_ID", row),
        })),
      deleteAllocation: (id) =>
        commit((p) => ({
          ...p,
          allocations: removeById(p.allocations, "Allocation_ID", id),
        })),
      upsertRevenue: (row) =>
        commit((p) => ({ ...p, revenue: upsert(p.revenue, "Revenue_ID", row) })),
      deleteRevenue: (id) =>
        commit((p) => ({ ...p, revenue: removeById(p.revenue, "Revenue_ID", id) })),
      upsertEngagement: (row) =>
        commit((p) => ({
          ...p,
          engagements: upsert(p.engagements, "Engagement_ID", row),
        })),
      deleteEngagement: (id) =>
        commit((p) => ({
          ...p,
          engagements: removeById(p.engagements, "Engagement_ID", id),
        })),
      upsertOutcome: (row) =>
        commit((p) => ({
          ...p,
          outcomes: upsert(p.outcomes, "Outcome_ID", enrichOutcome(row)),
        })),
      deleteOutcome: (id) =>
        commit((p) => ({
          ...p,
          outcomes: removeById(p.outcomes, "Outcome_ID", id),
          outcomeKpis: p.outcomeKpis.filter((k) => k.Outcome_ID !== id),
          outcomeActionLinks: p.outcomeActionLinks.filter((l) => l.Outcome_ID !== id),
          actions: p.actions.map((a) =>
            a.Outcome_ID === id ? { ...a, Outcome_ID: "" } : a,
          ),
        })),
      upsertOutcomeKpi: (row) =>
        commit((p) => ({
          ...p,
          outcomeKpis: upsert(p.outcomeKpis, "Outcome_KPI_ID", row),
        })),
      deleteOutcomeKpi: (id) =>
        commit((p) => ({
          ...p,
          outcomeKpis: removeById(p.outcomeKpis, "Outcome_KPI_ID", id),
        })),
      upsertAction: (row) =>
        commit((p) => {
          const enriched = enrichAction(row);
          let links = p.outcomeActionLinks;
          if (enriched.Outcome_ID) {
            const exists = links.some(
              (l) => l.Action_ID === enriched.Action_ID && l.Outcome_ID === enriched.Outcome_ID,
            );
            if (!exists) {
              links = [
                ...links,
                {
                  Link_ID: `L-${enriched.Action_ID}-${enriched.Outcome_ID}`,
                  Client_ID: enriched.Client_ID,
                  Outcome_ID: enriched.Outcome_ID,
                  Action_ID: enriched.Action_ID,
                  Contribution: "Primary",
                },
              ];
            }
          }
          return {
            ...p,
            actions: upsert(p.actions, "Action_ID", enriched),
            outcomeActionLinks: links,
          };
        }),
      deleteAction: (id) =>
        commit((p) => ({
          ...p,
          actions: removeById(p.actions, "Action_ID", id),
          outcomeActionLinks: p.outcomeActionLinks.filter((l) => l.Action_ID !== id),
        })),
      upsertInsight: (row) =>
        commit((p) => ({ ...p, insights: upsert(p.insights, "Insight_ID", row) })),
      deleteInsight: (id) =>
        commit((p) => ({ ...p, insights: removeById(p.insights, "Insight_ID", id) })),
      nextId: (prefix) => `${prefix}${Date.now().toString(36).slice(-5).toUpperCase()}`,
    };
  }, [workspace, commit]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCsm() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCsm must be used within CsmProvider");
  return ctx;
}
