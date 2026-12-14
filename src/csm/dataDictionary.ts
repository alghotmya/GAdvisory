/**
 * Curated database foundation for CSM Intelligence.
 * Raw platform / Salesforce / CSM extracts map INTO these entities — they are not the SoR.
 */

export type Lens =
  | "Shared"
  | "Financial"
  | "Operations"
  | "Outcomes"
  | "Governance";

export type EntityKind = "dimension" | "fact" | "bridge" | "catalogue" | "log";

export type FieldDef = {
  name: string;
  type: string;
  pk?: boolean;
  fk?: string;
  required?: boolean;
  note?: string;
};

export type EntityDef = {
  id: string;
  table: string;
  lens: Lens;
  kind: EntityKind;
  purpose: string;
  grain: string;
  fields: FieldDef[];
  relatesTo: { table: string; via: string; how: string }[];
  rawFeeds?: string[];
};

/** Canonical ops metric ← platform raw alias examples (foundation; full mapping later). */
export type MetricAliasExample = {
  metricId: string;
  canonicalName: string;
  aliases: { platform: string; platformId: string; sourceName: string; notes: string }[];
};

export const metricAliasExamples: MetricAliasExample[] = [
  {
    metricId: "MET-015",
    canonicalName: "Average Handle Time (AHT)",
    aliases: [
      {
        platform: "Amazon Connect / EPCR",
        platformId: "AMZ",
        sourceName: "Average handle time",
        notes: "Often split as interaction + hold + after-contact work on CTRs",
      },
      {
        platform: "NICE CXone",
        platformId: "NICE",
        sourceName: "Avg Handle Time",
        notes: "Agent Summary / Skill Performance; component set may differ",
      },
      {
        platform: "Genesys Cloud",
        platformId: "GEN",
        sourceName: "Avg Handle / Handle Time",
        notes: "Queues/Agents Performance views; confirm metric definition ID",
      },
    ],
  },
  {
    metricId: "MET-012",
    canonicalName: "Service level",
    aliases: [
      {
        platform: "Amazon Connect / EPCR",
        platformId: "AMZ",
        sourceName: "Service level",
        notes: "Threshold seconds configurable per queue",
      },
      {
        platform: "NICE CXone",
        platformId: "NICE",
        sourceName: "Service Level %",
        notes: "Skill Performance; SLA target may be skill-specific",
      },
      {
        platform: "Genesys Cloud",
        platformId: "GEN",
        sourceName: "Service Level",
        notes: "Queue performance; answer within X seconds",
      },
    ],
  },
  {
    metricId: "MET-005",
    canonicalName: "Abandonment rate",
    aliases: [
      {
        platform: "Amazon Connect / EPCR",
        platformId: "AMZ",
        sourceName: "Abandonment rate / contacts abandoned",
        notes: "Derive rate from abandoned ÷ offered when only counts exist",
      },
      {
        platform: "NICE CXone",
        platformId: "NICE",
        sourceName: "Abandon %",
        notes: "Skill / contact history",
      },
      {
        platform: "Genesys Cloud",
        platformId: "GEN",
        sourceName: "Abandon Rate",
        notes: "Queue performance; short-abandon rules may differ",
      },
    ],
  },
];

export const entities: EntityDef[] = [
  // ── Shared masters ─────────────────────────────────────────────
  {
    id: "T01",
    table: "T01_Client",
    lens: "Shared",
    kind: "dimension",
    purpose:
      "Master customer record. All three lenses hang off Client_ID. GoO is one client; hierarchy is optional.",
    grain: "One row per client",
    fields: [
      { name: "Client_ID", type: "string", pk: true, required: true },
      { name: "Client_Name", type: "string", required: true },
      { name: "Client_Type", type: "string", note: "Government | Commercial | …" },
      {
        name: "Uses_Ministry_Hierarchy",
        type: "Y/N",
        required: true,
        note: "Y → T02/T03 apply; N → flat client",
      },
      { name: "Segment", type: "string" },
      { name: "Industry", type: "string" },
      { name: "Region", type: "string" },
      { name: "Account_Owner", type: "string" },
      { name: "CSM_Coverage_Status", type: "string", note: "Assigned | Unassigned | …" },
      { name: "Client_Status", type: "string" },
      { name: "Salesforce_Account_ID", type: "string", note: "Natural key from Salesforce" },
      { name: "Client_Since", type: "date" },
      { name: "Contact_Who", type: "text", note: "Editable SoR overlay in prototype" },
      { name: "Contact_Details", type: "text" },
      { name: "Reference_Notes", type: "text" },
    ],
    relatesTo: [
      { table: "T02_Ministry", via: "Client_ID", how: "1 → many (GoO only)" },
      { table: "T05–T07, T09, T16–T21", via: "Client_ID", how: "parent of all client facts" },
    ],
    rawFeeds: ["Salesforce Account"],
  },
  {
    id: "T02",
    table: "T02_Ministry",
    lens: "Shared",
    kind: "dimension",
    purpose: "Optional org slice under a hierarchical client (e.g. GoO ministry).",
    grain: "One row per ministry under a client",
    fields: [
      { name: "Ministry_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Ministry_Name", type: "string", required: true },
      { name: "Ministry_Short_Name", type: "string" },
      { name: "Ministry_Status", type: "string" },
    ],
    relatesTo: [
      { table: "T01_Client", via: "Client_ID", how: "many → 1" },
      { table: "T03_Program_Area", via: "Ministry_ID", how: "1 → many" },
    ],
    rawFeeds: ["Salesforce / org hierarchy feed", "CSM-maintained for GoO"],
  },
  {
    id: "T03",
    table: "T03_Program_Area",
    lens: "Shared",
    kind: "dimension",
    purpose:
      "Program area / LOB under a ministry. Independent Client 360 profile when hierarchy applies.",
    grain: "One row per program area",
    fields: [
      { name: "Program_Area_ID", type: "string", pk: true, required: true },
      { name: "Ministry_ID", type: "string", fk: "T02_Ministry", required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Program_Area_Name", type: "string", required: true },
      { name: "Program_Short_Name", type: "string" },
      { name: "LOB_Code", type: "string" },
      { name: "Program_Area_Status", type: "string" },
    ],
    relatesTo: [
      { table: "T02_Ministry", via: "Ministry_ID", how: "many → 1" },
      {
        table: "T05, T09, T17, T18, T20",
        via: "Program_Area_ID",
        how: "optional scope on facts (nullable for non-GoO)",
      },
    ],
    rawFeeds: ["Org hierarchy / CSM"],
  },
  {
    id: "T04",
    table: "T04_CSM",
    lens: "Shared",
    kind: "dimension",
    purpose: "CSM person master — who can be allocated and who records outcomes.",
    grain: "One row per CSM",
    fields: [
      { name: "CSM_ID", type: "string", pk: true, required: true },
      { name: "CSM_Name", type: "string", required: true },
      { name: "CSM_Role", type: "string" },
      { name: "CSM_Team", type: "string" },
      { name: "Monthly_Capacity_Days", type: "number" },
      { name: "CSM_Status", type: "string" },
    ],
    relatesTo: [
      { table: "T05_CSM_Allocation", via: "CSM_ID", how: "1 → many" },
      { table: "T17 / T18 / T21", via: "CSM_ID", how: "actor on engagements & insights" },
    ],
    rawFeeds: ["HR / Salesforce User / CSM roster"],
  },

  // ── Financial ──────────────────────────────────────────────────
  {
    id: "T05",
    table: "T05_CSM_Allocation",
    lens: "Financial",
    kind: "fact",
    purpose: "Days a CSM is allocated to a client (and optional program). Effort vs commitment.",
    grain: "One allocation interval per CSM × client [× program]",
    fields: [
      { name: "Allocation_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Program_Area_ID", type: "string", fk: "T03_Program_Area", note: "nullable" },
      { name: "CSM_ID", type: "string", fk: "T04_CSM", required: true },
      { name: "Allocation_Start", type: "date", required: true },
      { name: "Allocation_End", type: "date" },
      { name: "Allocated_Days_Per_Month", type: "number" },
      { name: "Allocation_Type", type: "string" },
      { name: "Allocation_Status", type: "string" },
      { name: "Notes", type: "text" },
    ],
    relatesTo: [
      { table: "T01_Client", via: "Client_ID", how: "many → 1" },
      { table: "T04_CSM", via: "CSM_ID", how: "many → 1" },
      { table: "T06_Contract", via: "Client_ID", how: "compare allocated vs committed days" },
    ],
    rawFeeds: ["Salesforce / staffing plan"],
  },
  {
    id: "T06",
    table: "T06_Contract",
    lens: "Financial",
    kind: "fact",
    purpose: "Commercial contract / commitment including CSM days promised and renewal dates.",
    grain: "One row per contract",
    fields: [
      { name: "Contract_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Product_Service", type: "string" },
      { name: "Contract_Start", type: "date" },
      { name: "Contract_End", type: "date" },
      { name: "Renewal_Date", type: "date" },
      { name: "Annual_Contract_Value_CAD", type: "number" },
      { name: "CSM_Commitment", type: "string" },
      { name: "CSM_Committed_Days_Per_Month", type: "number" },
      { name: "Contract_Status", type: "string" },
      { name: "Salesforce_Opportunity_ID", type: "string" },
    ],
    relatesTo: [{ table: "T01_Client", via: "Client_ID", how: "many → 1" }],
    rawFeeds: ["Salesforce Opportunity / Contract"],
  },
  {
    id: "T07",
    table: "T07_Client_Revenue",
    lens: "Financial",
    kind: "fact",
    purpose: "Monthly actual vs expected revenue. Feeds T12M portfolio measures.",
    grain: "Client × period × revenue category",
    fields: [
      { name: "Revenue_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Period_Start", type: "date", required: true, note: "month start" },
      { name: "Revenue_Category", type: "string" },
      { name: "Actual_Revenue_CAD", type: "number" },
      { name: "Expected_Revenue_CAD", type: "number" },
      { name: "Revenue_Status", type: "string" },
      { name: "Source_System", type: "string" },
      { name: "Extract_ID", type: "string", fk: "T22_ETL_Load_Log" },
    ],
    relatesTo: [
      { table: "T01_Client", via: "Client_ID", how: "many → 1" },
      { table: "T22_ETL_Load_Log", via: "Extract_ID", how: "lineage" },
    ],
    rawFeeds: ["Salesforce revenue / billing extract"],
  },

  // ── Operations ─────────────────────────────────────────────────
  {
    id: "T08",
    table: "T08_Platform",
    lens: "Operations",
    kind: "dimension",
    purpose:
      "Platform catalogue: NICE, Genesys, Amazon Connect (EPCR is the GoO Connect variant). Benchmark flag marks the capability reference platform.",
    grain: "One row per platform product",
    fields: [
      { name: "Platform_ID", type: "string", pk: true, required: true, note: "NICE | AMZ | GEN" },
      { name: "Platform_Name", type: "string", required: true },
      { name: "Vendor", type: "string" },
      { name: "Platform_Type", type: "string" },
      { name: "Is_Benchmark", type: "Y/N", note: "AMZ/EPCR = Y for capability benchmark" },
      { name: "Notes", type: "text" },
    ],
    relatesTo: [
      { table: "T09_Deployment", via: "Platform_ID", how: "1 → many" },
      { table: "T15_Metric_Platform_Source", via: "Platform_ID", how: "1 → many mappings" },
    ],
    rawFeeds: ["Static reference"],
  },
  {
    id: "T09",
    table: "T09_Deployment",
    lens: "Operations",
    kind: "dimension",
    purpose:
      "A live platform instance for a client (and optional program). Ops facts and capabilities attach here.",
    grain: "One row per client platform deployment",
    fields: [
      { name: "Deployment_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Platform_ID", type: "string", fk: "T08_Platform", required: true },
      { name: "Program_Area_ID", type: "string", fk: "T03_Program_Area", note: "nullable" },
      { name: "Deployment_Name", type: "string" },
      { name: "Platform_Variant", type: "string", note: "e.g. EPCR for GoO Connect" },
      { name: "Environment", type: "string" },
      { name: "Instance_Tenant_ID", type: "string" },
      { name: "Go_Live_Date", type: "date" },
      { name: "Deployment_Status", type: "string" },
      { name: "WFM_Enabled", type: "Y/N" },
      { name: "QM_Enabled", type: "Y/N" },
      { name: "Deployment_Key", type: "string" },
    ],
    relatesTo: [
      { table: "T08_Platform", via: "Platform_ID", how: "many → 1" },
      { table: "T16_Operational_KPI_Fact", via: "Deployment_ID", how: "1 → many facts" },
      { table: "T13_Client_Capability", via: "Deployment_ID", how: "1 → many entitlements" },
    ],
    rawFeeds: ["Platform tenant inventory / CSM"],
  },
  {
    id: "T10",
    table: "T10_Capability_Domain",
    lens: "Operations",
    kind: "catalogue",
    purpose: "Grouping for platform capability catalogue (architecture domains).",
    grain: "One row per capability domain",
    fields: [
      { name: "Domain_ID", type: "string", pk: true, required: true },
      { name: "Domain_Name", type: "string", required: true },
      { name: "Architecture_Layer", type: "string" },
      { name: "Sort_Order", type: "number" },
      { name: "Feature_Count", type: "number" },
    ],
    relatesTo: [{ table: "T11_Capability_Catalogue", via: "Domain_ID", how: "1 → many" }],
    rawFeeds: ["EPCR / Connect benchmark catalogue"],
  },
  {
    id: "T11",
    table: "T11_Capability_Catalogue",
    lens: "Operations",
    kind: "catalogue",
    purpose: "Canonical feature/capability definitions (benchmarked primarily on Connect/EPCR).",
    grain: "One row per capability",
    fields: [
      { name: "Capability_ID", type: "string", pk: true, required: true },
      { name: "Domain_ID", type: "string", fk: "T10_Capability_Domain", required: true },
      { name: "Feature_Name", type: "string", required: true },
      { name: "Description", type: "text" },
      { name: "Platform_Component", type: "string" },
      { name: "Capability_Tier", type: "string" },
      { name: "Maturity_Weight", type: "number" },
      { name: "Benchmark_Source", type: "string" },
      { name: "Validation_Status", type: "string" },
    ],
    relatesTo: [
      { table: "T12_Capability_Platform_Support", via: "Capability_ID", how: "1 → many platforms" },
      { table: "T13_Client_Capability", via: "Capability_ID", how: "1 → many assessments" },
    ],
    rawFeeds: ["Benchmark feature list"],
  },
  {
    id: "T12",
    table: "T12_Capability_Platform_Support",
    lens: "Operations",
    kind: "bridge",
    purpose: "Whether NICE / Genesys / Connect support a catalogue capability (and how).",
    grain: "Capability × Platform",
    fields: [
      { name: "Capability_ID", type: "string", fk: "T11_Capability_Catalogue", required: true },
      { name: "Platform_ID", type: "string", fk: "T08_Platform", required: true },
      { name: "Support_Level", type: "string", note: "Native | Partial | Via add-on | N/A" },
      { name: "Notes", type: "text" },
    ],
    relatesTo: [
      { table: "T11_Capability_Catalogue", via: "Capability_ID", how: "many → 1" },
      { table: "T08_Platform", via: "Platform_ID", how: "many → 1" },
    ],
    rawFeeds: ["Vendor capability matrix"],
  },
  {
    id: "T13",
    table: "T13_Client_Capability",
    lens: "Operations",
    kind: "fact",
    purpose:
      "Per-deployment entitlement / activation assessment against the catalogue. Optional for MVP UI; kept in foundation.",
    grain: "Deployment × Capability",
    fields: [
      { name: "Deployment_Capability_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Deployment_ID", type: "string", fk: "T09_Deployment", required: true },
      { name: "Capability_ID", type: "string", fk: "T11_Capability_Catalogue", required: true },
      { name: "Entitled", type: "Y/N" },
      { name: "Activated", type: "Y/N" },
      { name: "Adoption_Status", type: "string" },
      { name: "Assessment_Date", type: "date" },
      { name: "Evidence_Source", type: "string" },
      { name: "Maturity_Weight", type: "number" },
      { name: "Adoption_Score", type: "number" },
    ],
    relatesTo: [
      { table: "T09_Deployment", via: "Deployment_ID", how: "many → 1" },
      { table: "T11_Capability_Catalogue", via: "Capability_ID", how: "many → 1" },
    ],
    rawFeeds: ["CSM assessment / platform inventory"],
  },
  {
    id: "T14",
    table: "T14_Metric_Catalogue",
    lens: "Operations",
    kind: "catalogue",
    purpose:
      "THE canonical operational KPI entity. One Metric_ID for AHT regardless of whether raw feeds say “AHT”, “Avg Handle Time”, or “Customer average handle time”. All platforms map here.",
    grain: "One row per canonical metric",
    fields: [
      { name: "Metric_ID", type: "string", pk: true, required: true, note: "e.g. MET-015" },
      { name: "Operational_Domain", type: "string", note: "Volume | Service | Efficiency | …" },
      { name: "Metric_Name", type: "string", required: true, note: "Canonical business name" },
      { name: "Business_Definition", type: "text", required: true },
      { name: "What_It_Measures", type: "text" },
      { name: "Unit", type: "string" },
      { name: "Calculation_Logic", type: "text" },
      {
        name: "Aggregation_Method",
        type: "string",
        note: "Prefer weighted ratio: SUM(num)/SUM(den)",
      },
      { name: "Availability_Classification", type: "string" },
      {
        name: "Polarity",
        type: "string",
        note: "Higher/Lower/Context-dependent — Outcomes layer interprets",
      },
      { name: "Comparability_Notes", type: "text" },
      { name: "In_MVP", type: "Y/N" },
    ],
    relatesTo: [
      {
        table: "T15_Metric_Platform_Source",
        via: "Metric_ID",
        how: "1 → many raw/platform aliases",
      },
      { table: "T16_Operational_KPI_Fact", via: "Metric_ID", how: "1 → many cleaned facts" },
      { table: "T19_Outcome_KPI", via: "Metric_ID", how: "evidence link from Outcomes" },
      { table: "T21_Insight_Context", via: "Metric_ID", how: "narrative on metric moves" },
    ],
    rawFeeds: ["None directly — fed via T15 mapping from platform OOTB extracts"],
  },
  {
    id: "T15",
    table: "T15_Metric_Platform_Source",
    lens: "Operations",
    kind: "bridge",
    purpose:
      "Maps each platform’s raw / OOTB field names and report locations onto one T14 Metric_ID. This is the foundation for multi-platform cleansing. Full field-level raw dictionary comes later; this table is the contract.",
    grain: "Metric × Platform (extendable to Metric × Platform × Source_Field)",
    fields: [
      { name: "Metric_ID", type: "string", fk: "T14_Metric_Catalogue", required: true },
      { name: "Platform_ID", type: "string", fk: "T08_Platform", required: true },
      {
        name: "Source_Metric_Name",
        type: "string",
        note: "As named in raw/OOTB — e.g. “Avg Handle Time”",
      },
      {
        name: "Source_Field_Code",
        type: "string",
        note: "API / export column code when known",
      },
      { name: "OOTB_Report_Location", type: "text", note: "Where to find it in the vendor UI" },
      {
        name: "Unit_As_Source",
        type: "string",
        note: "If source unit differs before transform",
      },
      {
        name: "Transform_Notes",
        type: "text",
        note: "Seconds vs ms, short-abandon rules, component set",
      },
      { name: "Validation_Status", type: "string" },
    ],
    relatesTo: [
      { table: "T14_Metric_Catalogue", via: "Metric_ID", how: "many → 1 canonical" },
      { table: "T08_Platform", via: "Platform_ID", how: "many → 1" },
    ],
    rawFeeds: [
      "Amazon Connect / EPCR historical metrics & CTRs",
      "NICE CXone prebuilt / custom reports",
      "Genesys Cloud performance views",
    ],
  },
  {
    id: "T16",
    table: "T16_Operational_KPI_Fact",
    lens: "Operations",
    kind: "fact",
    purpose:
      "Cleaned, comparable ops facts in curated DB. Always store Numerator + Denominator for ratios; Metric_Value is convenience only. Grain is monthly for MVP.",
    grain: "Client × Deployment × Metric × Period [× Channel]",
    fields: [
      { name: "Fact_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Deployment_ID", type: "string", fk: "T09_Deployment", required: true },
      { name: "Metric_ID", type: "string", fk: "T14_Metric_Catalogue", required: true },
      { name: "Period_Start", type: "date", required: true, note: "month start (MVP)" },
      { name: "Reporting_Grain", type: "string", note: "Month | Day | Interval" },
      { name: "Channel", type: "string", note: "Voice | Chat | … optional" },
      { name: "Numerator", type: "number", note: "Required for ratio metrics" },
      { name: "Denominator", type: "number", note: "Required for ratio metrics" },
      { name: "Metric_Value", type: "number", note: "Do not average across rows in BI" },
      { name: "Data_Status", type: "string" },
      { name: "Source_Platform_ID", type: "string", fk: "T08_Platform" },
      { name: "Extract_ID", type: "string", fk: "T22_ETL_Load_Log" },
    ],
    relatesTo: [
      { table: "T14_Metric_Catalogue", via: "Metric_ID", how: "many → 1" },
      { table: "T09_Deployment", via: "Deployment_ID", how: "many → 1" },
      { table: "T15_Metric_Platform_Source", via: "Metric_ID + Platform", how: "provenance of mapping" },
    ],
    rawFeeds: ["Platform extracts after T15 mapping + transform"],
  },

  // ── Outcomes ───────────────────────────────────────────────────
  {
    id: "T17",
    table: "T17_Engagement",
    lens: "Outcomes",
    kind: "fact",
    purpose: "CSM conversation / workshop record — priorities, decisions, next review.",
    grain: "One row per engagement",
    fields: [
      { name: "Engagement_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Program_Area_ID", type: "string", fk: "T03_Program_Area", note: "nullable" },
      { name: "Engagement_Date", type: "date", required: true },
      { name: "Engagement_Type", type: "string" },
      { name: "CSM_ID", type: "string", fk: "T04_CSM" },
      { name: "Customer_Participants", type: "text" },
      { name: "Customer_Priorities", type: "text" },
      { name: "Key_Observations", type: "text" },
      { name: "Decisions_Agreed", type: "text" },
      { name: "Next_Review_Date", type: "date" },
    ],
    relatesTo: [
      { table: "T18_Business_Outcome", via: "Engagement_ID", how: "1 → many outcomes raised" },
      { table: "T20_Action", via: "Origin_Engagement_ID", how: "optional origin" },
    ],
    rawFeeds: ["CSM structured input"],
  },
  {
    id: "T18",
    table: "T18_Business_Outcome",
    lens: "Outcomes",
    kind: "fact",
    purpose:
      "Agreed customer outcomes — the advisory commitments. Status drives “at risk” portfolio signals.",
    grain: "One row per outcome",
    fields: [
      { name: "Outcome_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Program_Area_ID", type: "string", fk: "T03_Program_Area", note: "nullable" },
      { name: "Engagement_ID", type: "string", fk: "T17_Engagement" },
      { name: "Outcome_Name", type: "string", required: true },
      { name: "Outcome_Description", type: "text" },
      { name: "Strategic_Priority", type: "string" },
      { name: "Customer_Sponsor_Role", type: "string" },
      { name: "CSM_ID", type: "string", fk: "T04_CSM" },
      { name: "Agreed_Date", type: "date" },
      { name: "Target_Date", type: "date" },
      { name: "Outcome_Status", type: "string" },
      { name: "Est_Financial_Value_CAD", type: "number" },
      { name: "Value_Type", type: "string" },
      { name: "Customer_Validated", type: "Y/N" },
      { name: "Raised_By", type: "string" },
      { name: "Raised_Date", type: "date" },
      { name: "Measuring", type: "text" },
    ],
    relatesTo: [
      { table: "T19_Outcome_KPI", via: "Outcome_ID", how: "1 → many evidence KPIs" },
      { table: "Outcome_Action_Link", via: "Outcome_ID", how: "M:N actions" },
    ],
    rawFeeds: ["CSM structured input"],
  },
  {
    id: "T19",
    table: "T19_Outcome_KPI",
    lens: "Outcomes",
    kind: "bridge",
    purpose:
      "Links an outcome to a canonical Metric_ID (T14) with desired direction, baseline, and target — bridges Outcomes ↔ Operations.",
    grain: "Outcome × Metric [× Deployment]",
    fields: [
      { name: "Outcome_KPI_ID", type: "string", pk: true, required: true },
      { name: "Outcome_ID", type: "string", fk: "T18_Business_Outcome", required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Deployment_ID", type: "string", fk: "T09_Deployment" },
      { name: "Metric_ID", type: "string", fk: "T14_Metric_Catalogue", required: true },
      { name: "KPI_Role", type: "string" },
      { name: "Desired_Direction", type: "string", note: "Up | Down | Hold — polarity for this outcome" },
      { name: "Baseline_Value", type: "number" },
      { name: "Baseline_Period", type: "string" },
      { name: "Target_Value", type: "number" },
      { name: "Target_Period", type: "string" },
      { name: "Tolerance_Pct", type: "number" },
      { name: "Current_Value", type: "number" },
      { name: "Progress_Pct", type: "number" },
      { name: "Status_Flag", type: "string" },
    ],
    relatesTo: [
      { table: "T18_Business_Outcome", via: "Outcome_ID", how: "many → 1" },
      { table: "T14_Metric_Catalogue", via: "Metric_ID", how: "many → 1 canonical ops metric" },
      { table: "T16_Operational_KPI_Fact", via: "Metric_ID + Deployment", how: "evidence from facts" },
    ],
    rawFeeds: ["CSM structured input + ops facts"],
  },
  {
    id: "T20",
    table: "T20_Action",
    lens: "Outcomes",
    kind: "fact",
    purpose: "Work items that deliver outcomes. Primary Outcome_ID plus M:N via Outcome_Action_Link.",
    grain: "One row per action",
    fields: [
      { name: "Action_ID", type: "string", pk: true, required: true },
      { name: "Outcome_ID", type: "string", fk: "T18_Business_Outcome", note: "primary/legacy" },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Program_Area_ID", type: "string", fk: "T03_Program_Area", note: "nullable" },
      { name: "Origin_Engagement_ID", type: "string", fk: "T17_Engagement" },
      { name: "Action_Description", type: "text", required: true },
      { name: "Action_Type", type: "string" },
      { name: "Related_Capability_ID", type: "string", fk: "T11_Capability_Catalogue" },
      { name: "Action_Owner", type: "string" },
      { name: "Owner_Type", type: "string" },
      { name: "Priority", type: "string" },
      { name: "Due_Date", type: "date" },
      { name: "Action_Status", type: "string" },
      { name: "Completion_Date", type: "date" },
      { name: "Evidence_Notes", type: "text" },
      { name: "Raised_By", type: "string" },
      { name: "Raised_Date", type: "date" },
      { name: "Measuring", type: "text" },
    ],
    relatesTo: [
      { table: "Outcome_Action_Link", via: "Action_ID", how: "M:N to outcomes" },
      { table: "T18_Business_Outcome", via: "Outcome_ID", how: "primary link" },
    ],
    rawFeeds: ["CSM structured input"],
  },
  {
    id: "LINK",
    table: "Outcome_Action_Link",
    lens: "Outcomes",
    kind: "bridge",
    purpose: "Many-to-many: one action can serve several outcomes; one outcome many actions.",
    grain: "Outcome × Action",
    fields: [
      { name: "Link_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Outcome_ID", type: "string", fk: "T18_Business_Outcome", required: true },
      { name: "Action_ID", type: "string", fk: "T20_Action", required: true },
      { name: "Contribution", type: "string", note: "Primary | Supporting | …" },
    ],
    relatesTo: [
      { table: "T18_Business_Outcome", via: "Outcome_ID", how: "many → 1" },
      { table: "T20_Action", via: "Action_ID", how: "many → 1" },
    ],
    rawFeeds: ["CSM structured input"],
  },
  {
    id: "T21",
    table: "T21_Insight_Context",
    lens: "Outcomes",
    kind: "fact",
    purpose:
      "Why a metric move is good or bad for this client. Prevents hard-coded traffic lights. Ties Operations polarity to advisory narrative.",
    grain: "One insight per observation window × metric [× deployment]",
    fields: [
      { name: "Insight_ID", type: "string", pk: true, required: true },
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Deployment_ID", type: "string", fk: "T09_Deployment" },
      { name: "Metric_ID", type: "string", fk: "T14_Metric_Catalogue", required: true },
      { name: "Observation_Start", type: "date" },
      { name: "Observation_End", type: "date" },
      { name: "Observed_Change", type: "text" },
      { name: "Interpretation", type: "text" },
      { name: "Context_Explanation", type: "text" },
      { name: "Linked_Outcome_ID", type: "string", fk: "T18_Business_Outcome" },
      { name: "Linked_Engagement_ID", type: "string", fk: "T17_Engagement" },
      { name: "Financial_Link", type: "text" },
      { name: "Recorded_By_CSM_ID", type: "string", fk: "T04_CSM" },
      { name: "Recorded_Date", type: "date" },
      { name: "Review_Date", type: "date" },
    ],
    relatesTo: [
      { table: "T14_Metric_Catalogue", via: "Metric_ID", how: "many → 1" },
      { table: "T18_Business_Outcome", via: "Linked_Outcome_ID", how: "optional" },
    ],
    rawFeeds: ["CSM structured input"],
  },

  // ── Governance ─────────────────────────────────────────────────
  {
    id: "T22",
    table: "T22_ETL_Load_Log",
    lens: "Governance",
    kind: "log",
    purpose: "Extract / load lineage for financial and operational facts.",
    grain: "One row per extract batch",
    fields: [
      { name: "Extract_ID", type: "string", pk: true, required: true },
      { name: "Source_System", type: "string" },
      { name: "Loaded_At", type: "datetime" },
      { name: "Row_Count", type: "number" },
      { name: "Load_Status", type: "string" },
      { name: "Notes", type: "text" },
    ],
    relatesTo: [
      { table: "T07_Client_Revenue", via: "Extract_ID", how: "1 → many" },
      { table: "T16_Operational_KPI_Fact", via: "Extract_ID", how: "1 → many" },
    ],
    rawFeeds: ["ETL orchestration"],
  },
  {
    id: "T23",
    table: "T23_Client_Source_Map",
    lens: "Governance",
    kind: "bridge",
    purpose: "Which source systems / tenants feed each client (Salesforce account, Connect instance, etc.).",
    grain: "Client × Source system",
    fields: [
      { name: "Client_ID", type: "string", fk: "T01_Client", required: true },
      { name: "Source_System", type: "string", required: true },
      { name: "Source_Natural_Key", type: "string" },
      { name: "Notes", type: "text" },
    ],
    relatesTo: [{ table: "T01_Client", via: "Client_ID", how: "many → 1" }],
    rawFeeds: ["Integration config"],
  },
];

export const lensOrder: Lens[] = [
  "Shared",
  "Financial",
  "Operations",
  "Outcomes",
  "Governance",
];

export const lensBlurb: Record<Lens, string> = {
  Shared: "Master dimensions every lens joins on — Client first, then optional GoO hierarchy and CSM people.",
  Financial: "Salesforce commercial truth — contracts, revenue, CSM allocation vs commitment.",
  Operations:
    "Platform-agnostic KPI foundation. Raw NICE / Genesys / Connect (EPCR) names map through T15 into one T14 Metric_ID; cleaned facts land in T16.",
  Outcomes:
    "CSM advisory layer — engagements, agreed outcomes, actions, and insight context that interpret ops polarity.",
  Governance: "Lineage and source-system mapping for trust and refresh.",
};

export function entitiesByLens(lens: Lens): EntityDef[] {
  return entities.filter((e) => e.lens === lens);
}
