import { csmStore } from "./store";
import type { Client, PortfolioRow } from "./types";

export type ProfileUnit = {
  profileId: string;
  kind: "client" | "program_area" | "ministry";
  clientId: string;
  displayName: string;
  parentClientName: string;
  ministryId: string;
  ministryName: string;
  programAreaId: string;
  programAreaName: string;
  status: string;
  href: string;
  portfolio: PortfolioRow;
  allocatedDays: number;
  openActions: number;
  outcomesAtRisk: number;
  maturityPct: number | null;
  csmNames: string[];
  platforms: string[];
};

type Ctx = {
  clients: () => Client[];
  portfolio: () => PortfolioRow[];
  allocations: (clientId?: string) => {
    Client_ID: string;
    Program_Area_ID: string;
    CSM_ID: string;
    Allocated_Days_Per_Month: number | null;
    Allocation_Status: string;
  }[];
  outcomes: (clientId?: string) => {
    Client_ID: string;
    Program_Area_ID: string;
    Outcome_Status: string;
  }[];
  actions: (clientId?: string) => {
    Client_ID: string;
    Program_Area_ID: string;
    Action_Status: string;
  }[];
};

function hrefFor(clientId: string, ministryId: string, programAreaId: string) {
  const params = new URLSearchParams();
  if (ministryId) params.set("ministry", ministryId);
  if (programAreaId) params.set("program", programAreaId);
  const qs = params.toString();
  return qs ? `/clients/${clientId}?${qs}` : `/clients/${clientId}`;
}

function scopedMetrics(
  ctx: Ctx,
  clientId: string,
  programAreaId: string,
  ministryId: string,
) {
  const programIdsInMinistry = ministryId
    ? new Set(
        csmStore
          .programAreas(clientId)
          .filter((p) => p.Ministry_ID === ministryId)
          .map((p) => p.Program_Area_ID),
      )
    : null;

  const matchScope = (programAreaIdValue: string) => {
    if (programAreaId) return programAreaIdValue === programAreaId;
    if (programIdsInMinistry) {
      // Ministry with no program areas: only rows with empty program area
      if (programIdsInMinistry.size === 0) return !programAreaIdValue;
      return programAreaIdValue && programIdsInMinistry.has(programAreaIdValue);
    }
    return true;
  };

  const allocs = ctx
    .allocations(clientId)
    .filter(
      (a) =>
        (a.Allocation_Status === "Active" || a.Allocation_Status === "Planned") &&
        matchScope(a.Program_Area_ID || ""),
    );
  const outcomes = ctx
    .outcomes(clientId)
    .filter((o) => matchScope(o.Program_Area_ID || ""));
  const actions = ctx
    .actions(clientId)
    .filter((a) => matchScope(a.Program_Area_ID || ""));

  const deployments = csmStore
    .deployments(clientId)
    .filter((d) => d.Deployment_Status === "Active")
    .filter((d) => matchScope(d.Program_Area_ID || ""));

  const maturityRows = deployments
    .map((d) => csmStore.maturity(d.Deployment_ID)[0])
    .filter(Boolean);
  const score = maturityRows.reduce((s, m) => s + (m?.weightedScore ?? 0), 0);
  const max = maturityRows.reduce((s, m) => s + (m?.weightedMax ?? 0), 0);

  return {
    allocatedDays: allocs.reduce((s, a) => s + (a.Allocated_Days_Per_Month ?? 0), 0),
    openActions: actions.filter(
      (a) => !["Completed", "Closed", "Cancelled"].includes(a.Action_Status),
    ).length,
    outcomesAtRisk: outcomes.filter((o) => /at risk/i.test(o.Outcome_Status)).length,
    maturityPct: max ? score / max : null,
    csmNames: [
      ...new Set(allocs.map((a) => csmStore.csmName(a.CSM_ID) || a.CSM_ID).filter(Boolean)),
    ],
    platforms: [
      ...new Set(deployments.map((d) => csmStore.platformName(d.Platform_ID))),
    ],
  };
}

/**
 * Expand portfolio into independent profile units:
 * - Normal clients → one profile each
 * - Hierarchical clients (GoO) → one profile per program area;
 *   ministries with zero program areas are also independent profiles
 */
export function buildProfileUnits(ctx: Ctx): ProfileUnit[] {
  const portfolioByClient = new Map(ctx.portfolio().map((p) => [p.client.Client_ID, p]));
  const units: ProfileUnit[] = [];

  for (const client of ctx.clients()) {
    const portfolio = portfolioByClient.get(client.Client_ID);
    if (!portfolio) continue;

    if (client.Uses_Ministry_Hierarchy !== "Y") {
      const scoped = scopedMetrics(ctx, client.Client_ID, "", "");
      units.push({
        profileId: client.Client_ID,
        kind: "client",
        clientId: client.Client_ID,
        displayName: client.Client_Name,
        parentClientName: client.Client_Name,
        ministryId: "",
        ministryName: "",
        programAreaId: "",
        programAreaName: "",
        status: client.Client_Status,
        href: hrefFor(client.Client_ID, "", ""),
        portfolio,
        ...scoped,
        csmNames: scoped.csmNames.length
          ? scoped.csmNames
          : client.CSM_Coverage_Status === "Unassigned"
            ? []
            : scoped.csmNames,
      });
      continue;
    }

    const ministries = csmStore.ministries(client.Client_ID);
    const programs = csmStore.programAreas(client.Client_ID);

    for (const program of programs) {
      const ministry = ministries.find((m) => m.Ministry_ID === program.Ministry_ID);
      const scoped = scopedMetrics(ctx, client.Client_ID, program.Program_Area_ID, "");
      units.push({
        profileId: `${client.Client_ID}:${program.Program_Area_ID}`,
        kind: "program_area",
        clientId: client.Client_ID,
        displayName: program.Program_Area_Name,
        parentClientName: client.Client_Name,
        ministryId: program.Ministry_ID,
        ministryName: ministry?.Ministry_Name || "",
        programAreaId: program.Program_Area_ID,
        programAreaName: program.Program_Area_Name,
        status: program.Program_Area_Status,
        href: hrefFor(client.Client_ID, program.Ministry_ID, program.Program_Area_ID),
        portfolio,
        ...scoped,
      });
    }

    for (const ministry of ministries) {
      const childPrograms = programs.filter((p) => p.Ministry_ID === ministry.Ministry_ID);
      if (childPrograms.length > 0) continue;
      const scoped = scopedMetrics(ctx, client.Client_ID, "", ministry.Ministry_ID);
      units.push({
        profileId: `${client.Client_ID}:${ministry.Ministry_ID}`,
        kind: "ministry",
        clientId: client.Client_ID,
        displayName: ministry.Ministry_Name,
        parentClientName: client.Client_Name,
        ministryId: ministry.Ministry_ID,
        ministryName: ministry.Ministry_Name,
        programAreaId: "",
        programAreaName: "",
        status: ministry.Ministry_Status,
        href: hrefFor(client.Client_ID, ministry.Ministry_ID, ""),
        portfolio,
        ...scoped,
      });
    }
  }

  return units.sort((a, b) => a.displayName.localeCompare(b.displayName));
}
