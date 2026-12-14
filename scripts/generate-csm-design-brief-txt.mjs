/**
 * Plain-text duplicate of CSM_Intelligence_Design_Brief.docx
 * Run: node scripts/generate-csm-design-brief-txt.mjs
 */
import { writeFileSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sql = readFileSync(join(root, "docs/csm_foundation_mysql.sql"), "utf8");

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

function section(title) {
  return `\n${"=".repeat(72)}\n${title}\n${"=".repeat(72)}\n`;
}
function sub(title) {
  return `\n--- ${title} ---\n`;
}

let t = "";
t += "CSM INTELLIGENCE\n";
t += "Dashboard design brief\n";
t += "(Plain-text duplicate of CSM_Intelligence_Design_Brief.docx)\n\n";
t += "A simple explanation of the three-layer model, the five main screens,\n";
t += "what each domain covers, the full list of curated database tables,\n";
t += "relationships / keys, and the MySQL build script.\n\n";
t += "Audience: executives, CSMs, data / Power BI team\n";
t += "Prototype: React app · curated tables T01–T23 (+ Outcome_Action_Link)\n";

t += section("THE IDEA IN ONE PAGE");
t += `CSM Intelligence is not three separate dashboards. It is one curated
database that answers three questions about the same client:

• Financial — Are we covered commercially? (Salesforce)
• Operations — Is the contact-centre platform performing?
  (NICE, Genesys, Amazon Connect / EPCR)
• CSM Outcomes — What did we agree with the client, and are we delivering it?
  (structured CSM input)

We call these the three lenses (or layers). Raw vendor files never feed the
dashboard directly. They are cleaned into foundation tables. Everything joins
on Client_ID.

Why Outcomes matters: Financial and Operations show what happened. Outcomes
show what we promised and how to read the numbers with the customer. Without
Outcomes, the other two layers are only a report — not outcome-as-a-service.

How the app is organised:
• Portfolio — across the whole book (landing page)
• Client 360 — filter all clients, then open one profile with all three lenses
• Financial / Operations / Outcomes — one lens at a time, across clients
`;

t += section("1. PORTFOLIO");
t += sub("What this page explains");
t += `The executive view across every client. It answers: How is the book
performing on revenue, CSM coverage, renewals, and outcome risk? Use it to
spot concentration, unassigned accounts, and clients that need attention
before you drill into one profile.
`;
t += sub("What you see");
t += `• Portfolio KPIs: client / profile count, actual vs expected T12M, variance, CSM coverage
• Outcomes at risk, open actions, renewals within 180 days
• Revenue trend (actual vs expected) and revenue concentration by client
• Customer profile cards linking into Client 360
`;
t += sub("Data tables used");
t += `T01_Client                 Client master + coverage status
T04_CSM                    Assigned CSM names on cards
T05_CSM_Allocation         Allocated days / coverage
T06_Contract               Committed days + renewal windows
T07_Client_Revenue         Actual / expected T12M and trends
T08_Platform + T09_Deployment   Platform chips on cards
T18_Business_Outcome       Outcomes at risk count
T20_Action                 Open actions count
`;

t += section("2. CLIENT 360");
t += sub("What this page explains");
t += `The hub for one customer. First you filter and browse all clients (and GoO
program-area profiles). Then you open one profile. That profile shows
Financial, Operations, and CSM Outcomes for that client alone — not portfolio
averages mixed in.
`;
t += sub("What you see");
t += `• List view: filters (client, coverage, ministry, program) + profile cards
• Profile header: assigned CSM, coverage, contacts / references
• Section 1 · Financial — revenue, contracts, allocation for this client
• Section 2 · Operations — deployments and latest KPI snapshot for this client
• Section 3 · CSM Outcomes — engagements, outcome tracker, action tracker, insights
`;
t += sub("Data tables used");
t += `T01 + T02 + T03            Client / ministry / program profile identity
T04 + T05                  Assigned CSM and days
T06 + T07                  Contracts and revenue (this client)
T08 + T09                  Platform footprint / deployments
T14 + T16                  Canonical metrics + latest ops facts
T17                        Engagements
T18 + T19 + Outcome_Action_Link + T20   Outcomes, KPI links, actions
T21                        Insight context for this client
`;

t += section("3. FINANCIAL");
t += sub("What this page explains");
t += `Lens 1 across the portfolio. Commercial health: revenue performance, contract
commitments, CSM effort versus what was sold, and who is still unassigned.
Source system of truth: Salesforce (loaded into curated tables).
`;
t += sub("What you see");
t += `• Coverage mix and unassigned revenue
• Allocation vs committed CSM days
• ACV / contract and renewal signals
• Client-level commercial ranking
`;
t += sub("Data tables used");
t += `T01_Client                 Who is covered / unassigned
T05_CSM_Allocation         Days allocated
T06_Contract               ACV, commitment, renewal date
T07_Client_Revenue         Actual vs expected by month
T04_CSM                    Who is allocated
T22_ETL_Load_Log           Optional lineage for revenue extracts
`;

t += section("4. OPERATIONS");
t += sub("What this page explains");
t += `Lens 2 across the portfolio. Platform performance using one shared KPI
language. NICE, Genesys, and Amazon Connect / EPCR may name the same metric
differently in raw exports. In the database they all map to one Metric_ID
(for example Average Handle Time).
`;
t += sub("What you see");
t += `• MVP operational metrics (service level, AHT, abandon, FCR, occupancy, etc.)
• Trends at monthly grain
• Filter by client / deployment / platform
• Definitions and polarity notes from the metric catalogue
`;
t += sub("Data tables used");
t += `T08_Platform               NICE / Genesys / Connect catalogue
T09_Deployment             Which instance the fact belongs to
T14_Metric_Catalogue       Canonical KPI definition
T15_Metric_Platform_Source Raw name → Metric_ID mapping
T16_Operational_KPI_Fact   Cleaned facts (numerator, denominator)
T01_Client                 Client filter
T10–T13                    Capability reference (foundation; optional on screen)

Golden rule: never average Metric_Value across months.
Use DIVIDE(SUM(Numerator), SUM(Denominator)).
`;

t += section("5. OUTCOMES");
t += sub("What this page explains");
t += `Lens 3 across the portfolio. The advisory layer: what was agreed with
customers, what work is in flight, and how to interpret operational moves.
This is the layer that turns a dashboard into outcome-as-a-service.
`;
t += sub("What you see");
t += `• Outcome tracker (who raised, status, what it measures)
• Action tracker linked many-to-many to outcomes
• Engagements and customer priorities
• Insight context (polarity — higher AHT can be good or bad)
`;
t += sub("Data tables used");
t += `T17_Engagement             Conversations and priorities
T18_Business_Outcome       Agreed outcomes + status
T19_Outcome_KPI            Outcome ↔ Metric_ID evidence
T20_Action                 Actions / owners / due dates
Outcome_Action_Link        Many-to-many outcome ↔ action
T21_Insight_Context        Narrative interpretation of KPI moves
T01 + T04                  Client and CSM filters
T14 (via T19)              Canonical metric names for evidence
`;

t += section("THE THREE DOMAINS (DATA LAYERS)");
t += `Each domain is a group of tables with one job. Shared masters and Governance
sit beside them.
`;
t += sub("Domain A — Financial (3 tables)");
t += `Covers: money, contracts, and CSM effort versus commercial commitment.
Reads from / is fed by: Salesforce Account, Opportunity / Contract, revenue
extracts, staffing allocations.

• T05_CSM_Allocation — who spends days where
• T06_Contract — what was sold and when it renews
• T07_Client_Revenue — monthly actual vs expected CAD
Also uses Shared: T01_Client, T04_CSM (and T03 when GoO program-scoped).
`;
t += sub("Domain B — Operations (9 tables)");
t += `Covers: platforms in use, deployments, canonical KPI definitions,
multi-platform name mapping, and cleaned KPI facts. This is where EPCR
(Amazon Connect), NICE, and Genesys become comparable.

Reads from / is fed by: platform OOTB reports and APIs → mapped in T15 →
stored in T16.

• T08_Platform / T09_Deployment — what is live where
• T10–T13 — capability catalogue and client assessments
• T14_Metric_Catalogue — the single KPI dictionary
• T15_Metric_Platform_Source — raw aliases per platform
• T16_Operational_KPI_Fact — cleaned measurable facts
`;
t += sub("Domain C — CSM Outcomes (6 tables)");
t += `Covers: customer conversations, agreed outcomes, actions, KPI evidence links,
and insight narrative. Joins back to Operations through Metric_ID on T19 and T21.

Reads from / is fed by: structured CSM input (not auto-extracted from platforms).

• T17_Engagement — the conversation
• T18_Business_Outcome — the promise
• T19_Outcome_KPI — evidence against T14 metrics
• T20_Action + Outcome_Action_Link — the work
• T21_Insight_Context — how to read a metric move
`;
t += sub("Shared (4) and Governance (2)");
t += `• Shared: T01_Client, T02_Ministry, T03_Program_Area, T04_CSM
• Governance: T22_ETL_Load_Log, T23_Client_Source_Map
`;

t += section("COMPLETE LIST OF FOUNDATION TABLES");
t += `24 tables in the curated database. Raw Salesforce / NICE / Genesys / Connect
extracts map into these — they are not the Power BI source of truth themselves.

Domain        Table                              Definition
------        -----                              ----------
`;
for (const [d, table, def] of allTables) {
  t += `${d.padEnd(14)}${table.padEnd(34)}${def}\n`;
}

t += section("DATABASE RELATIONSHIPS, KEYS, AND CONSTRAINTS");
t += `This section is for anyone building the curated MySQL database. It explains
how tables connect, what Primary Keys and Foreign Keys mean in this model,
and the professional relationship diagram.
`;
t += sub("Key terms");
t += `• Primary Key (PK) — unique ID for one row in a table.
  Example: Client_ID uniquely identifies one customer in T01_Client.
• Foreign Key (FK) — a column that points to a PK in another table.
  Example: T07_Client_Revenue.Client_ID must exist in T01_Client.
• Natural key — business ID from a source system (e.g. Salesforce_Account_ID).
  We still use our own PK and store the natural key as a unique attribute.
• Nullable FK — optional relationship.
  Example: Program_Area_ID is NULL for non-GoO clients.
• Bridge / junction table — resolves many-to-many.
  Example: Outcome_Action_Link; T15 connects metrics to platforms.
• ON DELETE RESTRICT — cannot delete a parent while children still reference it.
• ON DELETE CASCADE — deleting the parent removes dependent bridge rows.
• ON DELETE SET NULL — child keeps the row but clears the optional FK.
`;
t += sub("Master rule");
t += `T01_Client.Client_ID is the master join key for Financial, Operations, and
Outcomes. If a fact cannot answer "which client?", it does not belong in this
database.
`;
t += sub("Relationship diagram (logical ER)");
t += `
T01_Client (PK: Client_ID)
  │
  ├── T02_Ministry (PK: Ministry_ID, FK: Client_ID)
  │     └── T03_Program_Area (PK: Program_Area_ID, FK: Ministry_ID, Client_ID)
  │
  ├── T04_CSM (PK: CSM_ID)  ← referenced by allocations, engagements, outcomes
  │
  ├── FINANCIAL
  │     T05_CSM_Allocation (PK: Allocation_ID
  │                        FK: Client_ID, CSM_ID, Program_Area_ID?)
  │     T06_Contract       (PK: Contract_ID, FK: Client_ID)
  │     T07_Client_Revenue (PK: Revenue_ID, FK: Client_ID, Extract_ID?)
  │
  ├── OPERATIONS
  │     T08_Platform (PK: Platform_ID)
  │       └── T09_Deployment (PK: Deployment_ID
  │                          FK: Client_ID, Platform_ID, Program_Area_ID?)
  │             ├── T13_Client_Capability (FK: Deployment_ID, Capability_ID, Client_ID)
  │             └── T16_Operational_KPI_Fact (FK: Deployment_ID, Metric_ID, Client_ID)
  │
  │     T10_Capability_Domain (PK: Domain_ID)
  │       └── T11_Capability_Catalogue (PK: Capability_ID, FK: Domain_ID)
  │             ├── T12_Capability_Platform_Support (PK: Capability_ID+Platform_ID)
  │             └── T13_Client_Capability
  │
  │     T14_Metric_Catalogue (PK: Metric_ID)     ← canonical KPI entity
  │       ├── T15_Metric_Platform_Source (PK: Metric_ID+Platform_ID)
  │       ├── T16_Operational_KPI_Fact
  │       ├── T19_Outcome_KPI
  │       └── T21_Insight_Context
  │
  └── OUTCOMES
        T17_Engagement (PK: Engagement_ID, FK: Client_ID, CSM_ID?, Program_Area_ID?)
          └── T18_Business_Outcome (PK: Outcome_ID, FK: Client_ID, Engagement_ID?)
                ├── T19_Outcome_KPI (FK: Outcome_ID, Metric_ID, Deployment_ID?)
                ├── Outcome_Action_Link (FK: Outcome_ID, Action_ID)  ← M:N
                └── T21_Insight_Context (optional Linked_Outcome_ID)
        T20_Action (PK: Action_ID, FK: Client_ID, Outcome_ID?, …)
          └── Outcome_Action_Link

GOVERNANCE
  T22_ETL_Load_Log (PK: Extract_ID) ← T07, T16
  T23_Client_Source_Map (PK: Client_ID+Source_System, FK: Client_ID)
`;

t += sub("Foreign-key catalogue (build order)");
t += `Create parents before children. The MySQL script already uses a safe create order.

Child table                    FK column(s)                         Parent table.PK                      Notes
-----------------------------  -----------------------------------  -----------------------------------  --------------------
T02_Ministry                   Client_ID                            T01_Client.Client_ID                 Required
T03_Program_Area               Ministry_ID                          T02_Ministry.Ministry_ID             Required
T03_Program_Area               Client_ID                            T01_Client.Client_ID                 Denormalized filter
T05_CSM_Allocation             Client_ID                            T01_Client.Client_ID                 Required
T05_CSM_Allocation             CSM_ID                               T04_CSM.CSM_ID                       Required
T05_CSM_Allocation             Program_Area_ID                      T03_Program_Area.Program_Area_ID     Nullable
T06_Contract                   Client_ID                            T01_Client.Client_ID                 Required
T07_Client_Revenue             Client_ID                            T01_Client.Client_ID                 Required
T07_Client_Revenue             Extract_ID                           T22_ETL_Load_Log.Extract_ID          Nullable lineage
T09_Deployment                 Client_ID                            T01_Client.Client_ID                 Required
T09_Deployment                 Platform_ID                          T08_Platform.Platform_ID             Required
T09_Deployment                 Program_Area_ID                      T03_Program_Area.Program_Area_ID     Nullable
T11_Capability_Catalogue       Domain_ID                            T10_Capability_Domain.Domain_ID      Required
T12_…_Support                  Capability_ID + Platform_ID          T11 + T08                            Composite PK bridge
T13_Client_Capability          Deployment_ID / Capability_ID / Client_ID   T09 / T11 / T01               Assessment fact
T15_Metric_Platform_Source     Metric_ID + Platform_ID              T14 + T08                            Raw-name map
T16_Operational_KPI_Fact       Client_ID / Deployment_ID / Metric_ID   T01 / T09 / T14                   Cleaned facts
T16_Operational_KPI_Fact       Extract_ID                           T22_ETL_Load_Log.Extract_ID          Nullable lineage
T17_Engagement                 Client_ID                            T01_Client.Client_ID                 Required
T18_Business_Outcome           Client_ID / Engagement_ID?           T01 / T17                            Agreed outcomes
T19_Outcome_KPI                Outcome_ID / Metric_ID               T18 / T14                            Outcomes ↔ Ops
T20_Action                     Client_ID / Outcome_ID?              T01 / T18                            Primary + M:N
Outcome_Action_Link            Outcome_ID + Action_ID               T18 + T20                            M:N junction
T21_Insight_Context            Client_ID / Metric_ID                T01 / T14                            Polarity narrative
T23_Client_Source_Map          Client_ID                            T01_Client.Client_ID                 Source registry
`;

t += sub("Critical patterns");
t += `• Ops multi-platform: many raw names → T15 → one T14.Metric_ID → many T16 facts.
• Outcomes evidence: T18 → T19 → T14 (same Metric_ID as Operations).
• Actions M:N: always maintain Outcome_Action_Link; Outcome_ID on T20 is only a convenience primary link.
• Ratio metrics in T16: store Numerator and Denominator; BI uses SUM(num)/SUM(den).
`;

t += section("MYSQL SCRIPT TO BUILD THESE TABLES");
t += `Companion file: docs/csm_foundation_mysql.sql

Run against MySQL 8+:
  mysql -u root -p < docs/csm_foundation_mysql.sql

It creates database csm_intelligence, drops existing foundation tables safely,
then creates all 24 tables with PRIMARY KEY, FOREIGN KEY, indexes, and comments.

----- BEGIN SQL -----
`;
t += sql;
t += `\n----- END SQL -----\n`;
t += `\nFor column-level browsing in the prototype, open the in-app Data dictionary page.\n`;

const out = join(root, "docs/CSM_Intelligence_Design_Brief.txt");
writeFileSync(out, t, "utf8");
console.log(`Wrote ${out} (${Buffer.byteLength(t, "utf8")} bytes)`);
