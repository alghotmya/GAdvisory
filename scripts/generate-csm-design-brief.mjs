/**
 * Generates a simple Word briefing for CSM Intelligence dashboard design.
 * Run: node scripts/generate-csm-design-brief.mjs
 */
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  PageBreak,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
} from "docx";
import { writeFileSync, mkdirSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, "..", "docs", "CSM_Intelligence_Design_Brief.docx");
const sqlPath = join(__dirname, "..", "docs", "csm_foundation_mysql.sql");
const sqlText = readFileSync(sqlPath, "utf8");

const border = { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" };
const borders = { top: border, bottom: border, left: border, right: border };
const noBorder = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 160, before: opts.before ?? 0, line: 276 },
    ...opts,
    children: [
      new TextRun({
        text,
        size: opts.size ?? 22,
        font: "Calibri",
        bold: opts.bold,
        italics: opts.italics,
        color: opts.color,
      }),
    ],
  });
}

function rich(runs, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 160, before: opts.before ?? 0, line: 276 },
    children: runs.map((r) =>
      new TextRun({
        text: r.text,
        size: r.size ?? 22,
        font: "Calibri",
        bold: r.bold,
        italics: r.italics,
        color: r.color,
      }),
    ),
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 0, after: 240 },
    children: [new TextRun({ text, font: "Calibri", bold: true, size: 32 })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 160 },
    children: [new TextRun({ text, font: "Calibri", bold: true, size: 26, color: "0F766E" })],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 120 },
    children: [new TextRun({ text, font: "Calibri", bold: true, size: 24 })],
  });
}

function bullet(text) {
  return new Paragraph({
    spacing: { after: 80, line: 276 },
    indent: { left: 360 },
    children: [new TextRun({ text: `•  ${text}`, font: "Calibri", size: 22 })],
  });
}

function cell(text, opts = {}) {
  return new TableCell({
    borders,
    width: { size: opts.width ?? 2340, type: WidthType.DXA },
    shading: opts.shading ? { fill: opts.shading } : undefined,
    children: [
      new Paragraph({
        spacing: { after: 40, before: 40 },
        children: [
          new TextRun({
            text,
            font: "Calibri",
            size: opts.size ?? 18,
            bold: opts.bold,
            color: opts.color ?? "0F172A",
          }),
        ],
      }),
    ],
  });
}

function simpleTable(headers, rows) {
  const colW = Math.floor(9360 / headers.length);
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: headers.map(() => colW),
    rows: [
      new TableRow({
        children: headers.map((h) =>
          cell(h, { width: colW, bold: true, shading: "0F172A", color: "FFFFFF", size: 18 }),
        ),
      }),
      ...rows.map(
        (row) =>
          new TableRow({
            children: row.map((c) => cell(String(c), { width: colW, size: 18 })),
          }),
      ),
    ],
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

const allTables = [
  ["Shared", "T01_Client", "Master customer. Every lens joins on Client_ID."],
  ["Shared", "T02_Ministry", "Optional GoO ministry under a client."],
  ["Shared", "T03_Program_Area", "Program / LOB under a ministry (Client 360 profile)."],
  ["Shared", "T04_CSM", "CSM person master."],
  ["Financial", "T05_CSM_Allocation", "CSM days allocated to a client / program."],
  ["Financial", "T06_Contract", "Contracts, ACV, committed CSM days, renewals."],
  ["Financial", "T07_Client_Revenue", "Monthly actual vs expected revenue."],
  ["Operations", "T08_Platform", "NICE, Genesys, Amazon Connect (EPCR variant)."],
  ["Operations", "T09_Deployment", "Live platform instance for a client."],
  ["Operations", "T10_Capability_Domain", "Groups for capability catalogue."],
  ["Operations", "T11_Capability_Catalogue", "Canonical platform features."],
  ["Operations", "T12_Capability_Platform_Support", "Which platform supports which capability."],
  ["Operations", "T13_Client_Capability", "Entitled / activated assessment per deployment."],
  ["Operations", "T14_Metric_Catalogue", "ONE canonical KPI entity (e.g. AHT)."],
  ["Operations", "T15_Metric_Platform_Source", "Maps raw platform names → T14 Metric_ID."],
  ["Operations", "T16_Operational_KPI_Fact", "Cleaned monthly KPI facts (num / den)."],
  ["Outcomes", "T17_Engagement", "CSM conversations and customer priorities."],
  ["Outcomes", "T18_Business_Outcome", "Agreed outcomes and status."],
  ["Outcomes", "T19_Outcome_KPI", "Links outcome → canonical Metric_ID."],
  ["Outcomes", "T20_Action", "Work items that deliver outcomes."],
  ["Outcomes", "Outcome_Action_Link", "Many-to-many outcomes ↔ actions."],
  ["Outcomes", "T21_Insight_Context", "Why a metric move is good or bad."],
  ["Governance", "T22_ETL_Load_Log", "Extract / load lineage."],
  ["Governance", "T23_Client_Source_Map", "Which source systems feed each client."],
];

const doc = new Document({
  creator: "CSM Intelligence",
  title: "CSM Intelligence — Design Brief",
  description: "Simple explanation of the three-layer dashboard design and data tables.",
  styles: {
    default: {
      document: {
        styles: [
          {
            id: "Normal",
            name: "Normal",
            run: { font: "Calibri", size: 22 },
          },
        ],
      },
    },
  },
  sections: [
    {
      properties: {
        page: {
          margin: { top: 720, right: 720, bottom: 720, left: 720 },
        },
      },
      children: [
        // ── Cover / intro ──
        p("CSM INTELLIGENCE", {
          size: 20,
          bold: true,
          color: "0F766E",
          after: 80,
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: "Dashboard design brief",
              font: "Calibri",
              bold: true,
              size: 48,
            }),
          ],
        }),
        p(
          "A simple explanation of the three-layer model, the five main screens, what each domain covers, and the full list of curated database tables.",
          { after: 200 },
        ),
        p("Audience: executives, CSMs, data / Power BI team", {
          italics: true,
          color: "64748B",
          after: 80,
        }),
        p("Prototype: React app · curated tables T01–T23 (+ Outcome_Action_Link)", {
          italics: true,
          color: "64748B",
          after: 320,
        }),

        h1("The idea in one page"),
        p(
          "CSM Intelligence is not three separate dashboards. It is one curated database that answers three questions about the same client:",
        ),
        bullet("Financial — Are we covered commercially? (Salesforce)"),
        bullet(
          "Operations — Is the contact-centre platform performing? (NICE, Genesys, Amazon Connect / EPCR)",
        ),
        bullet(
          "CSM Outcomes — What did we agree with the client, and are we delivering it? (structured CSM input)",
        ),
        p(
          "We call these the three lenses (or layers). Raw vendor files never feed the dashboard directly. They are cleaned into foundation tables. Everything joins on Client_ID.",
          { before: 120 },
        ),
        p(
          "Why Outcomes matters: Financial and Operations show what happened. Outcomes show what we promised and how to read the numbers with the customer. Without Outcomes, the other two layers are only a report — not outcome-as-a-service.",
          { before: 80 },
        ),
        p("How the app is organised:", { before: 160, bold: true }),
        bullet("Portfolio — across the whole book (landing page)"),
        bullet("Client 360 — filter all clients, then open one profile with all three lenses"),
        bullet("Financial / Operations / Outcomes — one lens at a time, across clients"),

        pageBreak(),

        // ── Page 1: Portfolio ──
        h1("1. Portfolio"),
        h3("What this page explains"),
        p(
          "The executive view across every client. It answers: How is the book performing on revenue, CSM coverage, renewals, and outcome risk? Use it to spot concentration, unassigned accounts, and clients that need attention before you drill into one profile.",
        ),
        h3("What you see"),
        bullet("Portfolio KPIs: client / profile count, actual vs expected T12M, variance, CSM coverage"),
        bullet("Outcomes at risk, open actions, renewals within 180 days"),
        bullet("Revenue trend (actual vs expected) and revenue concentration by client"),
        bullet("Customer profile cards linking into Client 360"),
        h3("Data tables used"),
        simpleTable(
          ["Table", "Role on this page"],
          [
            ["T01_Client", "Client master + coverage status"],
            ["T04_CSM", "Assigned CSM names on cards"],
            ["T05_CSM_Allocation", "Allocated days / coverage"],
            ["T06_Contract", "Committed days + renewal windows"],
            ["T07_Client_Revenue", "Actual / expected T12M and trends"],
            ["T08_Platform + T09_Deployment", "Platform chips on cards"],
            ["T18_Business_Outcome", "Outcomes at risk count"],
            ["T20_Action", "Open actions count"],
          ],
        ),

        pageBreak(),

        // ── Page 2: Client 360 ──
        h1("2. Client 360"),
        h3("What this page explains"),
        p(
          "The hub for one customer. First you filter and browse all clients (and GoO program-area profiles). Then you open one profile. That profile shows Financial, Operations, and CSM Outcomes for that client alone — not portfolio averages mixed in.",
        ),
        h3("What you see"),
        bullet("List view: filters (client, coverage, ministry, program) + profile cards"),
        bullet("Profile header: assigned CSM, coverage, contacts / references"),
        bullet("Section 1 · Financial — revenue, contracts, allocation for this client"),
        bullet("Section 2 · Operations — deployments and latest KPI snapshot for this client"),
        bullet("Section 3 · CSM Outcomes — engagements, outcome tracker, action tracker, insights"),
        h3("Data tables used"),
        simpleTable(
          ["Table", "Role on this page"],
          [
            ["T01 + T02 + T03", "Client / ministry / program profile identity"],
            ["T04 + T05", "Assigned CSM and days"],
            ["T06 + T07", "Contracts and revenue (this client)"],
            ["T08 + T09", "Platform footprint / deployments"],
            ["T14 + T16", "Canonical metrics + latest ops facts"],
            ["T17", "Engagements"],
            ["T18 + T19 + Outcome_Action_Link + T20", "Outcomes, KPI links, actions"],
            ["T21", "Insight context for this client"],
          ],
        ),

        pageBreak(),

        // ── Page 3: Financial ──
        h1("3. Financial"),
        h3("What this page explains"),
        p(
          "Lens 1 across the portfolio. Commercial health: revenue performance, contract commitments, CSM effort versus what was sold, and who is still unassigned. Source system of truth: Salesforce (loaded into curated tables).",
        ),
        h3("What you see"),
        bullet("Coverage mix and unassigned revenue"),
        bullet("Allocation vs committed CSM days"),
        bullet("ACV / contract and renewal signals"),
        bullet("Client-level commercial ranking"),
        h3("Data tables used"),
        simpleTable(
          ["Table", "Role on this page"],
          [
            ["T01_Client", "Who is covered / unassigned"],
            ["T05_CSM_Allocation", "Days allocated"],
            ["T06_Contract", "ACV, commitment, renewal date"],
            ["T07_Client_Revenue", "Actual vs expected by month"],
            ["T04_CSM", "Who is allocated"],
            ["T22_ETL_Load_Log", "Optional lineage for revenue extracts"],
          ],
        ),

        pageBreak(),

        // ── Page 4: Operations ──
        h1("4. Operations"),
        h3("What this page explains"),
        p(
          "Lens 2 across the portfolio. Platform performance using one shared KPI language. NICE, Genesys, and Amazon Connect / EPCR may name the same metric differently in raw exports. In the database they all map to one Metric_ID (for example Average Handle Time).",
        ),
        h3("What you see"),
        bullet("MVP operational metrics (service level, AHT, abandon, FCR, occupancy, etc.)"),
        bullet("Trends at monthly grain"),
        bullet("Filter by client / deployment / platform"),
        bullet("Definitions and polarity notes from the metric catalogue"),
        h3("Data tables used"),
        simpleTable(
          ["Table", "Role on this page"],
          [
            ["T08_Platform", "NICE / Genesys / Connect catalogue"],
            ["T09_Deployment", "Which instance the fact belongs to"],
            ["T14_Metric_Catalogue", "Canonical KPI definition"],
            ["T15_Metric_Platform_Source", "Raw name → Metric_ID mapping"],
            ["T16_Operational_KPI_Fact", "Cleaned facts (numerator, denominator)"],
            ["T01_Client", "Client filter"],
            ["T10–T13", "Capability reference (foundation; optional on screen)"],
          ],
        ),
        p(
          "Golden rule: never average Metric_Value across months. Use DIVIDE(SUM(Numerator), SUM(Denominator)).",
          { before: 200, italics: true },
        ),

        pageBreak(),

        // ── Page 5: Outcomes ──
        h1("5. Outcomes"),
        h3("What this page explains"),
        p(
          "Lens 3 across the portfolio. The advisory layer: what was agreed with customers, what work is in flight, and how to interpret operational moves. This is the layer that turns a dashboard into outcome-as-a-service.",
        ),
        h3("What you see"),
        bullet("Outcome tracker (who raised, status, what it measures)"),
        bullet("Action tracker linked many-to-many to outcomes"),
        bullet("Engagements and customer priorities"),
        bullet("Insight context (polarity — higher AHT can be good or bad)"),
        h3("Data tables used"),
        simpleTable(
          ["Table", "Role on this page"],
          [
            ["T17_Engagement", "Conversations and priorities"],
            ["T18_Business_Outcome", "Agreed outcomes + status"],
            ["T19_Outcome_KPI", "Outcome ↔ Metric_ID evidence"],
            ["T20_Action", "Actions / owners / due dates"],
            ["Outcome_Action_Link", "Many-to-many outcome ↔ action"],
            ["T21_Insight_Context", "Narrative interpretation of KPI moves"],
            ["T01 + T04", "Client and CSM filters"],
            ["T14 (via T19)", "Canonical metric names for evidence"],
          ],
        ),

        pageBreak(),

        // ── Domains ──
        h1("The three domains (data layers)"),
        p(
          "Each domain is a group of tables with one job. Shared masters and Governance sit beside them.",
        ),

        h2("Domain A — Financial (3 tables)"),
        p("Covers: money, contracts, and CSM effort versus commercial commitment."),
        p("Reads from / is fed by: Salesforce Account, Opportunity / Contract, revenue extracts, staffing allocations."),
        bullet("T05_CSM_Allocation — who spends days where"),
        bullet("T06_Contract — what was sold and when it renews"),
        bullet("T07_Client_Revenue — monthly actual vs expected CAD"),
        p("Also uses Shared: T01_Client, T04_CSM (and T03 when GoO program-scoped).", {
          italics: true,
          color: "64748B",
        }),

        h2("Domain B — Operations (9 tables)"),
        p(
          "Covers: platforms in use, deployments, canonical KPI definitions, multi-platform name mapping, and cleaned KPI facts. This is where EPCR (Amazon Connect), NICE, and Genesys become comparable.",
        ),
        p("Reads from / is fed by: platform OOTB reports and APIs → mapped in T15 → stored in T16."),
        bullet("T08_Platform / T09_Deployment — what is live where"),
        bullet("T10–T13 — capability catalogue and client assessments"),
        bullet("T14_Metric_Catalogue — the single KPI dictionary"),
        bullet("T15_Metric_Platform_Source — raw aliases per platform"),
        bullet("T16_Operational_KPI_Fact — cleaned measurable facts"),

        h2("Domain C — CSM Outcomes (6 tables)"),
        p(
          "Covers: customer conversations, agreed outcomes, actions, KPI evidence links, and insight narrative. Joins back to Operations through Metric_ID on T19 and T21.",
        ),
        p("Reads from / is fed by: structured CSM input (not auto-extracted from platforms)."),
        bullet("T17_Engagement — the conversation"),
        bullet("T18_Business_Outcome — the promise"),
        bullet("T19_Outcome_KPI — evidence against T14 metrics"),
        bullet("T20_Action + Outcome_Action_Link — the work"),
        bullet("T21_Insight_Context — how to read a metric move"),

        h2("Shared (4) and Governance (2)"),
        bullet("Shared: T01_Client, T02_Ministry, T03_Program_Area, T04_CSM"),
        bullet("Governance: T22_ETL_Load_Log, T23_Client_Source_Map"),

        pageBreak(),

        // ── Full table list ──
        h1("Complete list of foundation tables"),
        p(
          "24 tables in the curated database. Raw Salesforce / NICE / Genesys / Connect extracts map into these — they are not the Power BI source of truth themselves.",
        ),
        new Paragraph({ spacing: { after: 120 }, children: [] }),
        simpleTable(
          ["Domain", "Table", "Definition"],
          allTables,
        ),
        new Paragraph({ spacing: { before: 280 }, children: [] }),
        pageBreak(),

        // ── Keys + ER ──
        h1("Database relationships, keys, and constraints"),
        p(
          "This section is for anyone building the curated MySQL database. It explains how tables connect, what Primary Keys and Foreign Keys mean in this model, and the professional relationship diagram.",
        ),

        h2("Key terms (keep these straight)"),
        bullet(
          "Primary Key (PK) — unique ID for one row in a table. Example: Client_ID uniquely identifies one customer in T01_Client.",
        ),
        bullet(
          "Foreign Key (FK) — a column that points to a PK in another table. Example: T07_Client_Revenue.Client_ID must exist in T01_Client.",
        ),
        bullet(
          "Natural key — business ID from a source system (e.g. Salesforce_Account_ID). We still use our own PK and store the natural key as a unique attribute.",
        ),
        bullet(
          "Nullable FK — optional relationship. Example: Program_Area_ID is NULL for non-GoO clients.",
        ),
        bullet(
          "Bridge / junction table — resolves many-to-many. Example: Outcome_Action_Link connects many outcomes to many actions; T15 connects metrics to platforms.",
        ),
        bullet(
          "ON DELETE RESTRICT — you cannot delete a parent while children still reference it (protects history).",
        ),
        bullet(
          "ON DELETE CASCADE — deleting the parent removes dependent bridge rows (used carefully on link tables).",
        ),
        bullet(
          "ON DELETE SET NULL — child keeps the row but clears the optional FK (used for optional scopes).",
        ),

        h2("Master rule"),
        p(
          "T01_Client.Client_ID is the master join key for Financial, Operations, and Outcomes. If a fact cannot answer “which client?”, it does not belong in this database.",
        ),

        h2("Relationship diagram (logical ER)"),
        p(
          "Boxes are tables. Arrows mean “child FK points to parent PK”. Read top-down from Client.",
          { italics: true, color: "64748B" },
        ),
        ...[
          "T01_Client (PK: Client_ID)",
          "  │",
          "  ├── T02_Ministry (PK: Ministry_ID, FK: Client_ID)",
          "  │     └── T03_Program_Area (PK: Program_Area_ID, FK: Ministry_ID, Client_ID)",
          "  │",
          "  ├── T04_CSM (PK: CSM_ID)  ← referenced by allocations, engagements, outcomes",
          "  │",
          "  ├── FINANCIAL",
          "  │     T05_CSM_Allocation (PK: Allocation_ID",
          "  │                        FK: Client_ID, CSM_ID, Program_Area_ID?)",
          "  │     T06_Contract       (PK: Contract_ID, FK: Client_ID)",
          "  │     T07_Client_Revenue (PK: Revenue_ID, FK: Client_ID, Extract_ID?)",
          "  │",
          "  ├── OPERATIONS",
          "  │     T08_Platform (PK: Platform_ID)",
          "  │       └── T09_Deployment (PK: Deployment_ID",
          "  │                          FK: Client_ID, Platform_ID, Program_Area_ID?)",
          "  │             ├── T13_Client_Capability (FK: Deployment_ID, Capability_ID, Client_ID)",
          "  │             └── T16_Operational_KPI_Fact (FK: Deployment_ID, Metric_ID, Client_ID)",
          "  │",
          "  │     T10_Capability_Domain (PK: Domain_ID)",
          "  │       └── T11_Capability_Catalogue (PK: Capability_ID, FK: Domain_ID)",
          "  │             ├── T12_Capability_Platform_Support (PK: Capability_ID+Platform_ID)",
          "  │             └── T13_Client_Capability",
          "  │",
          "  │     T14_Metric_Catalogue (PK: Metric_ID)     ← canonical KPI entity",
          "  │       ├── T15_Metric_Platform_Source (PK: Metric_ID+Platform_ID)",
          "  │       ├── T16_Operational_KPI_Fact",
          "  │       ├── T19_Outcome_KPI",
          "  │       └── T21_Insight_Context",
          "  │",
          "  └── OUTCOMES",
          "        T17_Engagement (PK: Engagement_ID, FK: Client_ID, CSM_ID?, Program_Area_ID?)",
          "          └── T18_Business_Outcome (PK: Outcome_ID, FK: Client_ID, Engagement_ID?)",
          "                ├── T19_Outcome_KPI (FK: Outcome_ID, Metric_ID, Deployment_ID?)",
          "                ├── Outcome_Action_Link (FK: Outcome_ID, Action_ID)  ← M:N",
          "                └── T21_Insight_Context (optional Linked_Outcome_ID)",
          "        T20_Action (PK: Action_ID, FK: Client_ID, Outcome_ID?, …)",
          "          └── Outcome_Action_Link",
          "",
          "GOVERNANCE",
          "  T22_ETL_Load_Log (PK: Extract_ID) ← T07, T16",
          "  T23_Client_Source_Map (PK: Client_ID+Source_System, FK: Client_ID)",
        ].map((line) =>
          new Paragraph({
            spacing: { after: 0, line: 240 },
            children: [
              new TextRun({
                text: line || " ",
                font: "Consolas",
                size: 16,
              }),
            ],
          }),
        ),

        pageBreak(),

        h2("Foreign-key catalogue (build order)"),
        p(
          "Create parents before children. The MySQL script below already uses a safe create order.",
        ),
        simpleTable(
          ["Child table", "FK column(s)", "Parent table.PK", "Notes"],
          [
            ["T02_Ministry", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T03_Program_Area", "Ministry_ID", "T02_Ministry.Ministry_ID", "Required"],
            ["T03_Program_Area", "Client_ID", "T01_Client.Client_ID", "Denormalized for easy filter"],
            ["T05_CSM_Allocation", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T05_CSM_Allocation", "CSM_ID", "T04_CSM.CSM_ID", "Required"],
            ["T05_CSM_Allocation", "Program_Area_ID", "T03_Program_Area.Program_Area_ID", "Nullable"],
            ["T06_Contract", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T07_Client_Revenue", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T07_Client_Revenue", "Extract_ID", "T22_ETL_Load_Log.Extract_ID", "Nullable lineage"],
            ["T09_Deployment", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T09_Deployment", "Platform_ID", "T08_Platform.Platform_ID", "Required"],
            ["T09_Deployment", "Program_Area_ID", "T03_Program_Area.Program_Area_ID", "Nullable"],
            ["T11_Capability_Catalogue", "Domain_ID", "T10_Capability_Domain.Domain_ID", "Required"],
            ["T12_…_Support", "Capability_ID + Platform_ID", "T11 + T08", "Composite PK bridge"],
            ["T13_Client_Capability", "Deployment_ID / Capability_ID / Client_ID", "T09 / T11 / T01", "Assessment fact"],
            ["T15_Metric_Platform_Source", "Metric_ID + Platform_ID", "T14 + T08", "Raw-name map"],
            ["T16_Operational_KPI_Fact", "Client_ID / Deployment_ID / Metric_ID", "T01 / T09 / T14", "Cleaned facts"],
            ["T16_Operational_KPI_Fact", "Extract_ID", "T22_ETL_Load_Log.Extract_ID", "Nullable lineage"],
            ["T17_Engagement", "Client_ID", "T01_Client.Client_ID", "Required"],
            ["T18_Business_Outcome", "Client_ID / Engagement_ID?", "T01 / T17", "Agreed outcomes"],
            ["T19_Outcome_KPI", "Outcome_ID / Metric_ID", "T18 / T14", "Outcomes ↔ Ops bridge"],
            ["T20_Action", "Client_ID / Outcome_ID?", "T01 / T18", "Primary + M:N link"],
            ["Outcome_Action_Link", "Outcome_ID + Action_ID", "T18 + T20", "M:N junction"],
            ["T21_Insight_Context", "Client_ID / Metric_ID", "T01 / T14", "Polarity narrative"],
            ["T23_Client_Source_Map", "Client_ID", "T01_Client.Client_ID", "Source registry"],
          ],
        ),

        h2("Critical patterns to implement correctly"),
        bullet(
          "Ops multi-platform: many raw names → T15 → one T14.Metric_ID → many T16 facts.",
        ),
        bullet(
          "Outcomes evidence: T18 → T19 → T14 (same Metric_ID as Operations).",
        ),
        bullet(
          "Actions M:N: always maintain Outcome_Action_Link; Outcome_ID on T20 is only a convenience primary link.",
        ),
        bullet(
          "Ratio metrics in T16: store Numerator and Denominator; BI uses SUM(num)/SUM(den).",
        ),

        pageBreak(),

        // ── MySQL script ──
        h1("MySQL script to build these tables"),
        p(
          "The full create script ships with this brief as docs/csm_foundation_mysql.sql. Run it against MySQL 8+:",
        ),
        p("mysql -u root -p < docs/csm_foundation_mysql.sql", {
          bold: true,
          after: 120,
        }),
        p(
          "It creates database csm_intelligence, drops existing foundation tables safely, then creates all 24 tables with PRIMARY KEY, FOREIGN KEY, indexes, and comments. The complete script follows.",
        ),
        p("----- BEGIN SQL -----", { bold: true, before: 200, after: 80 }),
        ...sqlText.split(/\r?\n/).map(
          (line) =>
            new Paragraph({
              spacing: { after: 0, line: 220 },
              children: [
                new TextRun({
                  text: line.length ? line : " ",
                  font: "Consolas",
                  size: 14,
                }),
              ],
            }),
        ),
        p("----- END SQL -----", { bold: true, before: 120 }),
        p(
          "For column-level browsing in the prototype, open the in-app Data dictionary page.",
          { italics: true, color: "64748B", before: 200 },
        ),
      ],
    },
  ],
});

mkdirSync(dirname(outPath), { recursive: true });
const buffer = await Packer.toBuffer(doc);
writeFileSync(outPath, buffer);
console.log(`Wrote ${outPath}`);
console.log(`SQL companion: ${sqlPath}`);
