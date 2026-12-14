/**
 * Generate Power BI–ready dummy Excel: 1 sheet per foundation table.
 * Run: node scripts/generate-csm-dummy-excel.mjs
 *
 * Clients:
 *   GoO (hierarchy) → MAG/OPGT, MAG/LECA, MPBSDP/OPSSC  [EPCR / Amazon Connect]
 *   Bison, NBP                                         [NICE]
 *   Fed Gov                                            [Genesys]
 *   Test1, Test2, Test3                                [NICE / Genesys / Connect]
 * CSMs Ahmed A, Angela W, Mark R assigned only to the first 6 profiles
 *   (GoO PAs + Bison + NBP + Fed Gov) — not to Test*.
 */
import XLSX from "xlsx";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "..", "docs", "CSM_Intelligence_Dummy_Data_MVP.xlsx");

const asOf = "2026-12-01";
const months = [];
for (let i = 11; i >= 0; i--) {
  // Trailing 12 months ending Nov 2026 → Dec 2025 .. Nov 2026
  const d = new Date(Date.UTC(2026, 10 - i, 1));
  months.push(d.toISOString().slice(0, 10));
}

function sheet(wb, name, rows) {
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{}]);
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

function pick(arr, i) {
  return arr[i % arr.length];
}

function jitter(base, pct, seed) {
  const r = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
  return +(base * (1 + (r - 0.5) * 2 * pct)).toFixed(4);
}

// ── Reference catalogues ─────────────────────────────────────────
const platforms = [
  {
    Platform_ID: "NICE",
    Platform_Name: "NICE CXone",
    Vendor: "NICE",
    Platform_Type: "Contact centre (CCaaS)",
    Is_Benchmark: "N",
    Notes: "OOTB skill / agent reports",
  },
  {
    Platform_ID: "AMZ",
    Platform_Name: "Amazon Connect",
    Vendor: "Amazon Web Services",
    Platform_Type: "Contact centre (CCaaS)",
    Is_Benchmark: "Y",
    Notes: "Benchmark platform; EPCR is the GoO variant",
  },
  {
    Platform_ID: "GEN",
    Platform_Name: "Genesys Cloud",
    Vendor: "Genesys",
    Platform_Type: "Contact centre (CCaaS)",
    Is_Benchmark: "N",
    Notes: "Performance / WFM views",
  },
];

const metrics = [
  {
    Metric_ID: "MET-001",
    Operational_Domain: "Volume & demand",
    Metric_Name: "Inbound contacts offered",
    Business_Definition: "Contacts offered / queued to the contact centre.",
    What_It_Measures: "Inbound demand volume",
    Unit: "Count",
    Calculation_Logic: "Count of offered contacts in period.",
    Aggregation_Method: "Sum",
    Availability_Classification: "Native",
    Polarity: "Context-dependent",
    Comparability_Notes: "Queue definition may differ by platform.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-002",
    Operational_Domain: "Volume & demand",
    Metric_Name: "Inbound contacts handled / answered",
    Business_Definition: "Contacts answered by an agent.",
    What_It_Measures: "Handled volume",
    Unit: "Count",
    Calculation_Logic: "Count of answered contacts.",
    Aggregation_Method: "Sum",
    Availability_Classification: "Native",
    Polarity: "Context-dependent",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-004",
    Operational_Domain: "Volume & demand",
    Metric_Name: "Abandoned contacts",
    Business_Definition: "Contacts abandoned before answer.",
    What_It_Measures: "Lost demand",
    Unit: "Count",
    Calculation_Logic: "Count of abandons.",
    Aggregation_Method: "Sum",
    Availability_Classification: "Native",
    Polarity: "Lower is better",
    Comparability_Notes: "Short-abandon thresholds differ.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-005",
    Operational_Domain: "Volume & demand",
    Metric_Name: "Abandonment rate",
    Business_Definition: "Abandoned ÷ offered.",
    What_It_Measures: "Share of demand lost",
    Unit: "%",
    Calculation_Logic: "Abandoned / Offered",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Lower is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-007",
    Operational_Domain: "Volume & demand",
    Metric_Name: "Transfer rate",
    Business_Definition: "Transfers ÷ handled.",
    What_It_Measures: "Transfer dependency",
    Unit: "%",
    Calculation_Logic: "Transfers / Handled",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Lower is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-010",
    Operational_Domain: "Service & accessibility",
    Metric_Name: "Average Speed of Answer (ASA)",
    Business_Definition: "Average wait before answer.",
    What_It_Measures: "Speed to agent",
    Unit: "Seconds",
    Calculation_Logic: "Total queue time / answered",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Lower is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-012",
    Operational_Domain: "Service & accessibility",
    Metric_Name: "Service level",
    Business_Definition: "% answered within target threshold.",
    What_It_Measures: "SLA attainment",
    Unit: "%",
    Calculation_Logic: "Answered in X sec / Offered (or answered — confirm per site)",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Higher is better",
    Comparability_Notes: "Threshold seconds vary by program.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-015",
    Operational_Domain: "Handling efficiency",
    Metric_Name: "Average Handle Time (AHT)",
    Business_Definition: "Average agent handling duration (talk + hold + ACW; components vary).",
    What_It_Measures: "Average effort per handled interaction",
    Unit: "Seconds",
    Calculation_Logic: "Total handle duration / handled interactions",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Context-dependent",
    Comparability_Notes: "Preserve native definition; use weighted calc.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-020",
    Operational_Domain: "Handling efficiency",
    Metric_Name: "Occupancy",
    Business_Definition: "Busy time ÷ available+busy time.",
    What_It_Measures: "Agent utilization",
    Unit: "%",
    Calculation_Logic: "Busy / (Busy + Available)",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Context-dependent",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-022",
    Operational_Domain: "Resolution & experience",
    Metric_Name: "First Contact Resolution (FCR)",
    Business_Definition: "% contacts resolved without return in window.",
    What_It_Measures: "One-and-done resolution",
    Unit: "%",
    Calculation_Logic: "FCR numerator / eligible contacts",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Derived / configured",
    Polarity: "Higher is better",
    Comparability_Notes: "Window rules differ.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-027",
    Operational_Domain: "Quality & compliance",
    Metric_Name: "Quality assurance (QA) score",
    Business_Definition: "Average QA evaluation score.",
    What_It_Measures: "Quality of handling",
    Unit: "% / score",
    Calculation_Logic: "Sum scores / evaluations",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Higher is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-030",
    Operational_Domain: "WFM & staffing",
    Metric_Name: "Schedule adherence",
    Business_Definition: "% time on schedule.",
    What_It_Measures: "Staffing discipline",
    Unit: "%",
    Calculation_Logic: "Adherent seconds / scheduled seconds",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Higher is better",
    Comparability_Notes: "Requires WFM.",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-042",
    Operational_Domain: "WFM & staffing",
    Metric_Name: "Forecast accuracy",
    Business_Definition: "Accuracy of volume forecast vs actual.",
    What_It_Measures: "Forecast quality",
    Unit: "%",
    Calculation_Logic: "1 - |Forecast-Actual|/Actual (site formula)",
    Aggregation_Method: "Average of period scores (document)",
    Availability_Classification: "Derived",
    Polarity: "Higher is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
  {
    Metric_ID: "MET-045",
    Operational_Domain: "Digital & automation",
    Metric_Name: "Self-service / IVR containment",
    Business_Definition: "% contacts contained in IVR/self-service.",
    What_It_Measures: "Automation deflection",
    Unit: "%",
    Calculation_Logic: "Contained / Offered to IVR",
    Aggregation_Method: "Weighted ratio (sum numerator / sum denominator)",
    Availability_Classification: "Native",
    Polarity: "Higher is better",
    Comparability_Notes: "",
    In_MVP: "Y",
  },
];

const metricAliases = {
  "MET-001": {
    NICE: "Contacts Offered",
    AMZ: "Contacts queued / offered",
    GEN: "Offer",
  },
  "MET-002": {
    NICE: "Contacts Handled",
    AMZ: "Contacts handled",
    GEN: "Answered",
  },
  "MET-004": {
    NICE: "Abandons",
    AMZ: "Contacts abandoned",
    GEN: "Abandon",
  },
  "MET-005": {
    NICE: "Abandon %",
    AMZ: "Abandonment rate",
    GEN: "Abandon Rate",
  },
  "MET-007": {
    NICE: "Transfer %",
    AMZ: "Transfer rate",
    GEN: "Transfer %",
  },
  "MET-010": {
    NICE: "ASA",
    AMZ: "Average queue answer time",
    GEN: "ASA",
  },
  "MET-012": {
    NICE: "Service Level %",
    AMZ: "Service level",
    GEN: "Service Level",
  },
  "MET-015": {
    NICE: "Avg Handle Time",
    AMZ: "Average handle time",
    GEN: "Avg Handle",
  },
  "MET-020": {
    NICE: "Occupancy",
    AMZ: "Agent occupancy",
    GEN: "Occupancy",
  },
  "MET-022": {
    NICE: "FCR %",
    AMZ: "First contact resolution",
    GEN: "FCR",
  },
  "MET-027": {
    NICE: "QA Score",
    AMZ: "Quality score",
    GEN: "QA Score",
  },
  "MET-030": {
    NICE: "Adherence %",
    AMZ: "Schedule adherence",
    GEN: "Adherence",
  },
  "MET-042": {
    NICE: "Forecast Accuracy",
    AMZ: "Forecast accuracy",
    GEN: "Forecast Accuracy",
  },
  "MET-045": {
    NICE: "IVR Containment %",
    AMZ: "IVR / self-service containment",
    GEN: "Containment %",
  },
};

const capDomains = [
  {
    Domain_ID: "DOM-01",
    Domain_Name: "Omnichannel routing",
    Architecture_Layer: "Core CC",
    Sort_Order: 1,
    Feature_Count: 4,
  },
  {
    Domain_ID: "DOM-02",
    Domain_Name: "Workforce management",
    Architecture_Layer: "WFM",
    Sort_Order: 2,
    Feature_Count: 3,
  },
  {
    Domain_ID: "DOM-03",
    Domain_Name: "Quality & compliance",
    Architecture_Layer: "QM",
    Sort_Order: 3,
    Feature_Count: 3,
  },
  {
    Domain_ID: "DOM-04",
    Domain_Name: "Self-service & bots",
    Architecture_Layer: "Digital",
    Sort_Order: 4,
    Feature_Count: 3,
  },
];

const capabilities = [
  {
    Capability_ID: "CAP-001",
    Domain_ID: "DOM-01",
    Feature_Name: "Skills-based routing",
    Description: "Route by skill / queue attributes",
    Platform_Component: "Routing",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-002",
    Domain_ID: "DOM-01",
    Feature_Name: "Callback / virtual hold",
    Description: "Offer callback instead of hold",
    Platform_Component: "Routing",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-003",
    Domain_ID: "DOM-01",
    Feature_Name: "Omni digital channels",
    Description: "Chat / email / messaging alongside voice",
    Platform_Component: "Channels",
    Capability_Tier: "Extended",
    Maturity_Weight: 1.2,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-004",
    Domain_ID: "DOM-01",
    Feature_Name: "Priority / VIP routing",
    Description: "Priority customers jump queue",
    Platform_Component: "Routing",
    Capability_Tier: "Extended",
    Maturity_Weight: 0.8,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-005",
    Domain_ID: "DOM-02",
    Feature_Name: "Intra-day management",
    Description: "Real-time staffing adjustments",
    Platform_Component: "WFM",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-006",
    Domain_ID: "DOM-02",
    Feature_Name: "Forecasting",
    Description: "Volume / AHT forecasting",
    Platform_Component: "WFM",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-007",
    Domain_ID: "DOM-02",
    Feature_Name: "Schedule adherence tracking",
    Description: "Adherence dashboards",
    Platform_Component: "WFM",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-008",
    Domain_ID: "DOM-03",
    Feature_Name: "Call recording",
    Description: "100% or selective recording",
    Platform_Component: "QM",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-009",
    Domain_ID: "DOM-03",
    Feature_Name: "Evaluation forms",
    Description: "Structured QA evaluations",
    Platform_Component: "QM",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-010",
    Domain_ID: "DOM-03",
    Feature_Name: "Speech analytics",
    Description: "Automated speech insights",
    Platform_Component: "Analytics",
    Capability_Tier: "Advanced",
    Maturity_Weight: 1.5,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-011",
    Domain_ID: "DOM-04",
    Feature_Name: "IVR self-service",
    Description: "DTMF / speech IVR containment",
    Platform_Component: "IVR",
    Capability_Tier: "Core",
    Maturity_Weight: 1,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-012",
    Domain_ID: "DOM-04",
    Feature_Name: "Chatbot / Lex",
    Description: "Bot deflection before agent",
    Platform_Component: "Bots",
    Capability_Tier: "Extended",
    Maturity_Weight: 1.2,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
  {
    Capability_ID: "CAP-013",
    Domain_ID: "DOM-04",
    Feature_Name: "Knowledge base surfacing",
    Description: "Agent / customer knowledge articles",
    Platform_Component: "Knowledge",
    Capability_Tier: "Extended",
    Maturity_Weight: 0.8,
    Benchmark_Source: "EPCR",
    Validation_Status: "Validated",
  },
];

// Support matrix: AMZ full, NICE/GEN mostly, CAP-010 weaker on GEN
const supportLevel = (capId, platformId) => {
  if (platformId === "AMZ") return "Native";
  if (capId === "CAP-010" && platformId === "GEN") return "Via add-on";
  if (capId === "CAP-012" && platformId === "NICE") return "Partial";
  return "Native";
};

// ── Clients & hierarchy ──────────────────────────────────────────
const clients = [
  {
    Client_ID: "C001",
    Client_Name: "Government of Ontario",
    Client_Type: "Government",
    Uses_Ministry_Hierarchy: "Y",
    Segment: "Strategic",
    Industry: "Public Sector",
    Region: "Ontario, CA",
    Account_Owner: "A. Tremblay",
    CSM_Coverage_Status: "Assigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-GOO-001",
    Client_Since: "2024-04-01",
    Contact_Who: "Enterprise CC Leads (MAG / MPBSDP)",
    Contact_Details: "csm-goo@ontario.example; Slack #goo-epcr",
    Reference_Notes: "EPCR program; three active program areas in MVP demo",
  },
  {
    Client_ID: "C002",
    Client_Name: "Bison",
    Client_Type: "Commercial",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Enterprise",
    Industry: "Financial Services",
    Region: "Prairies, CA",
    Account_Owner: "J. Singh",
    CSM_Coverage_Status: "Assigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-BIS-002",
    Client_Since: "2023-09-15",
    Contact_Who: "Director, Contact Centre Ops",
    Contact_Details: "ops@bison.example",
    Reference_Notes: "NICE CXone production; renewal in window",
  },
  {
    Client_ID: "C003",
    Client_Name: "NBP",
    Client_Type: "Commercial",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Enterprise",
    Industry: "Banking",
    Region: "Atlantic, CA",
    Account_Owner: "M. Chen",
    CSM_Coverage_Status: "Assigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-NBP-003",
    Client_Since: "2022-01-10",
    Contact_Who: "VP Customer Experience",
    Contact_Details: "cx@nbp.example",
    Reference_Notes: "NICE; strong WFM; outcomes at risk on FCR",
  },
  {
    Client_ID: "C004",
    Client_Name: "Fed Gov",
    Client_Type: "Government",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Strategic",
    Industry: "Public Sector",
    Region: "National, CA",
    Account_Owner: "A. Tremblay",
    CSM_Coverage_Status: "Assigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-FED-004",
    Client_Since: "2024-11-01",
    Contact_Who: "Director General, Citizen Services",
    Contact_Details: "cc-ops@fedgov.example",
    Reference_Notes: "Genesys Cloud; onboarding maturity mid",
  },
  {
    Client_ID: "C005",
    Client_Name: "Test1",
    Client_Type: "Commercial",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Mid-Market",
    Industry: "Retail",
    Region: "Ontario, CA",
    Account_Owner: "Demo Owner",
    CSM_Coverage_Status: "Unassigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-T1-005",
    Client_Since: "2026-01-01",
    Contact_Who: "Demo contact",
    Contact_Details: "test1@example.com",
    Reference_Notes: "Test client · NICE · no CSM allocation",
  },
  {
    Client_ID: "C006",
    Client_Name: "Test2",
    Client_Type: "Commercial",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Mid-Market",
    Industry: "Telecom",
    Region: "Quebec, CA",
    Account_Owner: "Demo Owner",
    CSM_Coverage_Status: "Unassigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-T2-006",
    Client_Since: "2026-01-01",
    Contact_Who: "Demo contact",
    Contact_Details: "test2@example.com",
    Reference_Notes: "Test client · Genesys · no CSM allocation",
  },
  {
    Client_ID: "C007",
    Client_Name: "Test3",
    Client_Type: "Commercial",
    Uses_Ministry_Hierarchy: "N",
    Segment: "Mid-Market",
    Industry: "Healthcare",
    Region: "BC, CA",
    Account_Owner: "Demo Owner",
    CSM_Coverage_Status: "Unassigned",
    Client_Status: "Active",
    Salesforce_Account_ID: "SF-T3-007",
    Client_Since: "2026-01-01",
    Contact_Who: "Demo contact",
    Contact_Details: "test3@example.com",
    Reference_Notes: "Test client · Amazon Connect · no CSM allocation",
  },
];

const ministries = [
  {
    Ministry_ID: "M001",
    Client_ID: "C001",
    Ministry_Name: "Ministry of the Attorney General",
    Ministry_Short_Name: "MAG",
    Ministry_Status: "Active",
  },
  {
    Ministry_ID: "M002",
    Client_ID: "C001",
    Ministry_Name: "Ministry of Public and Business Service Delivery and Procurement",
    Ministry_Short_Name: "MPBSDP",
    Ministry_Status: "Active",
  },
];

const programs = [
  {
    Program_Area_ID: "PA001",
    Ministry_ID: "M001",
    Client_ID: "C001",
    Program_Area_Name: "Ontario's Office of the Public Guardian and Trustee (OPGT)",
    Program_Short_Name: "OPGT",
    LOB_Code: "MAG-OPGT",
    Program_Area_Status: "Active",
  },
  {
    Program_Area_ID: "PA002",
    Ministry_ID: "M001",
    Client_ID: "C001",
    Program_Area_Name: "The Law Enforcement Complaints Agency (LECA)",
    Program_Short_Name: "LECA",
    LOB_Code: "MAG-LECA",
    Program_Area_Status: "Active",
  },
  {
    Program_Area_ID: "PA003",
    Ministry_ID: "M002",
    Client_ID: "C001",
    Program_Area_Name: "The OPS Service Centre (OPSSC)",
    Program_Short_Name: "OPSSC",
    LOB_Code: "MPBSDP-OPSSC",
    Program_Area_Status: "Active",
  },
];

const csms = [
  {
    CSM_ID: "CSM001",
    CSM_Name: "Ahmed A",
    CSM_Role: "Senior CSM",
    CSM_Team: "Public Sector",
    Monthly_Capacity_Days: 18,
    CSM_Status: "Active",
  },
  {
    CSM_ID: "CSM002",
    CSM_Name: "Angela W",
    CSM_Role: "CSM",
    CSM_Team: "Enterprise",
    Monthly_Capacity_Days: 18,
    CSM_Status: "Active",
  },
  {
    CSM_ID: "CSM003",
    CSM_Name: "Mark R",
    CSM_Role: "CSM",
    CSM_Team: "Enterprise",
    Monthly_Capacity_Days: 16,
    CSM_Status: "Active",
  },
];

// First 6 logical profiles get CSMs (not Test*)
// OPGT→Ahmed, LECA→Angela, OPSSC→Mark, Bison→Angela, NBP→Mark, Fed Gov→Ahmed
const allocations = [
  {
    Allocation_ID: "ALL-001",
    Client_ID: "C001",
    Program_Area_ID: "PA001",
    CSM_ID: "CSM001",
    Allocation_Start: "2025-04-01",
    Allocation_End: "",
    Allocated_Days_Per_Month: 6,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "OPGT EPCR lead — Ahmed A",
  },
  {
    Allocation_ID: "ALL-002",
    Client_ID: "C001",
    Program_Area_ID: "PA002",
    CSM_ID: "CSM002",
    Allocation_Start: "2025-06-01",
    Allocation_End: "",
    Allocated_Days_Per_Month: 4,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "LECA — Angela W",
  },
  {
    Allocation_ID: "ALL-003",
    Client_ID: "C001",
    Program_Area_ID: "PA003",
    CSM_ID: "CSM003",
    Allocation_Start: "2025-05-01",
    Allocation_End: "",
    Allocated_Days_Per_Month: 5,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "OPSSC — Mark R",
  },
  {
    Allocation_ID: "ALL-004",
    Client_ID: "C002",
    Program_Area_ID: "",
    CSM_ID: "CSM002",
    Allocation_Start: "2024-01-01",
    Allocation_End: "",
    Allocated_Days_Per_Month: 5,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "Bison — Angela W",
  },
  {
    Allocation_ID: "ALL-005",
    Client_ID: "C003",
    Program_Area_ID: "",
    CSM_ID: "CSM003",
    Allocation_Start: "2023-03-01",
    Allocation_End: "",
    Allocated_Days_Per_Month: 6,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "NBP — Mark R",
  },
  {
    Allocation_ID: "ALL-006",
    Client_ID: "C004",
    Program_Area_ID: "",
    CSM_ID: "CSM001",
    Allocation_Start: "2025-01-15",
    Allocation_End: "",
    Allocated_Days_Per_Month: 4,
    Allocation_Type: "Named",
    Allocation_Status: "Active",
    Notes: "Fed Gov — Ahmed A",
  },
];

const contracts = [
  {
    Contract_ID: "CON-001",
    Client_ID: "C001",
    Product_Service: "EPCR / Amazon Connect CSM retainer",
    Contract_Start: "2025-04-01",
    Contract_End: "2027-03-31",
    Renewal_Date: "2027-01-15",
    Annual_Contract_Value_CAD: 920000,
    CSM_Commitment: "Named CSM days across MAG + MPBSDP PAs",
    CSM_Committed_Days_Per_Month: 16,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-GOO-100",
  },
  {
    Contract_ID: "CON-002",
    Client_ID: "C002",
    Product_Service: "NICE CXone + CSM",
    Contract_Start: "2024-01-01",
    Contract_End: "2026-12-31",
    Renewal_Date: "2026-10-01",
    Annual_Contract_Value_CAD: 410000,
    CSM_Commitment: "5 days / month",
    CSM_Committed_Days_Per_Month: 5,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-BIS-200",
  },
  {
    Contract_ID: "CON-003",
    Client_ID: "C003",
    Product_Service: "NICE CXone Enterprise + CSM",
    Contract_Start: "2023-01-01",
    Contract_End: "2026-06-30",
    Renewal_Date: "2026-04-15",
    Annual_Contract_Value_CAD: 580000,
    CSM_Commitment: "6 days / month",
    CSM_Committed_Days_Per_Month: 6,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-NBP-300",
  },
  {
    Contract_ID: "CON-004",
    Client_ID: "C004",
    Product_Service: "Genesys Cloud CX + CSM",
    Contract_Start: "2025-01-01",
    Contract_End: "2027-12-31",
    Renewal_Date: "2027-10-01",
    Annual_Contract_Value_CAD: 750000,
    CSM_Commitment: "4 days / month",
    CSM_Committed_Days_Per_Month: 4,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-FED-400",
  },
  {
    Contract_ID: "CON-005",
    Client_ID: "C005",
    Product_Service: "NICE pilot",
    Contract_Start: "2026-01-01",
    Contract_End: "2026-12-31",
    Renewal_Date: "2026-11-01",
    Annual_Contract_Value_CAD: 85000,
    CSM_Commitment: "None (test)",
    CSM_Committed_Days_Per_Month: 0,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-T1-500",
  },
  {
    Contract_ID: "CON-006",
    Client_ID: "C006",
    Product_Service: "Genesys pilot",
    Contract_Start: "2026-01-01",
    Contract_End: "2026-12-31",
    Renewal_Date: "2026-11-01",
    Annual_Contract_Value_CAD: 90000,
    CSM_Commitment: "None (test)",
    CSM_Committed_Days_Per_Month: 0,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-T2-600",
  },
  {
    Contract_ID: "CON-007",
    Client_ID: "C007",
    Product_Service: "Amazon Connect pilot",
    Contract_Start: "2026-01-01",
    Contract_End: "2026-12-31",
    Renewal_Date: "2026-11-01",
    Annual_Contract_Value_CAD: 95000,
    CSM_Commitment: "None (test)",
    CSM_Committed_Days_Per_Month: 0,
    Contract_Status: "Active",
    Salesforce_Opportunity_ID: "OPP-T3-700",
  },
];

const deployments = [
  {
    Deployment_ID: "DEP-001",
    Client_ID: "C001",
    Platform_ID: "AMZ",
    Program_Area_ID: "PA001",
    Deployment_Name: "OPGT EPCR Production",
    Platform_Variant: "EPCR",
    Environment: "Production",
    Instance_Tenant_ID: "epcr-opgt-prod",
    Go_Live_Date: "2025-05-01",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "Y",
    Deployment_Key: "GOO-OPGT-EPCR",
  },
  {
    Deployment_ID: "DEP-002",
    Client_ID: "C001",
    Platform_ID: "AMZ",
    Program_Area_ID: "PA002",
    Deployment_Name: "LECA EPCR Production",
    Platform_Variant: "EPCR",
    Environment: "Production",
    Instance_Tenant_ID: "epcr-leca-prod",
    Go_Live_Date: "2025-07-01",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "Y",
    Deployment_Key: "GOO-LECA-EPCR",
  },
  {
    Deployment_ID: "DEP-003",
    Client_ID: "C001",
    Platform_ID: "AMZ",
    Program_Area_ID: "PA003",
    Deployment_Name: "OPSSC EPCR Production",
    Platform_Variant: "EPCR",
    Environment: "Production",
    Instance_Tenant_ID: "epcr-opssc-prod",
    Go_Live_Date: "2025-06-15",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "Y",
    Deployment_Key: "GOO-OPSSC-EPCR",
  },
  {
    Deployment_ID: "DEP-004",
    Client_ID: "C002",
    Platform_ID: "NICE",
    Program_Area_ID: "",
    Deployment_Name: "Bison CXone Prod",
    Platform_Variant: "",
    Environment: "Production",
    Instance_Tenant_ID: "bison-cxone",
    Go_Live_Date: "2023-11-01",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "Y",
    Deployment_Key: "BIS-NICE",
  },
  {
    Deployment_ID: "DEP-005",
    Client_ID: "C003",
    Platform_ID: "NICE",
    Program_Area_ID: "",
    Deployment_Name: "NBP CXone Prod",
    Platform_Variant: "",
    Environment: "Production",
    Instance_Tenant_ID: "nbp-cxone",
    Go_Live_Date: "2022-03-01",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "Y",
    Deployment_Key: "NBP-NICE",
  },
  {
    Deployment_ID: "DEP-006",
    Client_ID: "C004",
    Platform_ID: "GEN",
    Program_Area_ID: "",
    Deployment_Name: "Fed Gov Genesys Cloud",
    Platform_Variant: "",
    Environment: "Production",
    Instance_Tenant_ID: "fedgov-gc",
    Go_Live_Date: "2025-02-01",
    Deployment_Status: "Active",
    WFM_Enabled: "Y",
    QM_Enabled: "N",
    Deployment_Key: "FED-GEN",
  },
  {
    Deployment_ID: "DEP-007",
    Client_ID: "C005",
    Platform_ID: "NICE",
    Program_Area_ID: "",
    Deployment_Name: "Test1 NICE Lab",
    Platform_Variant: "",
    Environment: "Lab",
    Instance_Tenant_ID: "test1-nice",
    Go_Live_Date: "2026-01-15",
    Deployment_Status: "Active",
    WFM_Enabled: "N",
    QM_Enabled: "N",
    Deployment_Key: "T1-NICE",
  },
  {
    Deployment_ID: "DEP-008",
    Client_ID: "C006",
    Platform_ID: "GEN",
    Program_Area_ID: "",
    Deployment_Name: "Test2 Genesys Lab",
    Platform_Variant: "",
    Environment: "Lab",
    Instance_Tenant_ID: "test2-gen",
    Go_Live_Date: "2026-01-15",
    Deployment_Status: "Active",
    WFM_Enabled: "N",
    QM_Enabled: "N",
    Deployment_Key: "T2-GEN",
  },
  {
    Deployment_ID: "DEP-009",
    Client_ID: "C007",
    Platform_ID: "AMZ",
    Program_Area_ID: "",
    Deployment_Name: "Test3 Connect Lab",
    Platform_Variant: "",
    Environment: "Lab",
    Instance_Tenant_ID: "test3-amz",
    Go_Live_Date: "2026-01-15",
    Deployment_Status: "Active",
    WFM_Enabled: "N",
    QM_Enabled: "N",
    Deployment_Key: "T3-AMZ",
  },
];

// Diverse revenue profiles per client (monthly)
const revenueProfile = {
  C001: { actual: 78000, expected: 76666, trend: 0.008 }, // GoO strong
  C002: { actual: 34000, expected: 34166, trend: -0.01 }, // Bison flat/down — renewal
  C003: { actual: 48000, expected: 48333, trend: -0.015 }, // NBP soft
  C004: { actual: 62000, expected: 62500, trend: 0.012 }, // Fed growing
  C005: { actual: 7000, expected: 7083, trend: 0 },
  C006: { actual: 7500, expected: 7500, trend: 0 },
  C007: { actual: 7900, expected: 7916, trend: 0.002 },
};

const etlLogs = [
  {
    Extract_ID: "EXT-REV-202611",
    Source_System: "Salesforce",
    Loaded_At: "2026-12-02 08:00:00",
    Row_Count: 84,
    Load_Status: "Success",
    Notes: "T12M revenue refresh",
  },
  {
    Extract_ID: "EXT-OPS-202611",
    Source_System: "Multi-platform OOTB",
    Loaded_At: "2026-12-03 06:30:00",
    Row_Count: 1512,
    Load_Status: "Success",
    Notes: "NICE + Genesys + Connect/EPCR monthly",
  },
];

// Metric baselines per deployment (diverse for demo)
const depMetricBase = {
  "DEP-001": {
    // OPGT — healthy SL, moderate AHT
    offered: 42000,
    sl: 0.82,
    aht: 420,
    abandon: 0.06,
    fcr: 0.71,
    asa: 28,
    occ: 0.78,
    qa: 0.88,
    adh: 0.91,
    fcst: 0.86,
    ivr: 0.34,
    xfer: 0.12,
  },
  "DEP-002": {
    // LECA — SL at risk, high AHT (context for insight)
    offered: 18000,
    sl: 0.68,
    aht: 610,
    abandon: 0.11,
    fcr: 0.62,
    asa: 55,
    occ: 0.84,
    qa: 0.81,
    adh: 0.87,
    fcst: 0.79,
    ivr: 0.22,
    xfer: 0.18,
  },
  "DEP-003": {
    // OPSSC — high volume, strong IVR
    offered: 95000,
    sl: 0.79,
    aht: 310,
    abandon: 0.07,
    fcr: 0.74,
    asa: 32,
    occ: 0.8,
    qa: 0.86,
    adh: 0.9,
    fcst: 0.88,
    ivr: 0.48,
    xfer: 0.09,
  },
  "DEP-004": {
    // Bison NICE — renewal pressure, SL ok
    offered: 55000,
    sl: 0.85,
    aht: 380,
    abandon: 0.05,
    fcr: 0.69,
    asa: 22,
    occ: 0.76,
    qa: 0.9,
    adh: 0.92,
    fcst: 0.84,
    ivr: 0.29,
    xfer: 0.11,
  },
  "DEP-005": {
    // NBP — FCR at risk, transfers high
    offered: 72000,
    sl: 0.77,
    aht: 455,
    abandon: 0.08,
    fcr: 0.58,
    asa: 40,
    occ: 0.83,
    qa: 0.84,
    adh: 0.89,
    fcst: 0.81,
    ivr: 0.31,
    xfer: 0.21,
  },
  "DEP-006": {
    // Fed Gov Genesys — early maturity
    offered: 38000,
    sl: 0.72,
    aht: 500,
    abandon: 0.09,
    fcr: 0.65,
    asa: 48,
    occ: 0.75,
    qa: 0.79,
    adh: 0.85,
    fcst: 0.77,
    ivr: 0.18,
    xfer: 0.15,
  },
  "DEP-007": {
    offered: 8000,
    sl: 0.8,
    aht: 350,
    abandon: 0.06,
    fcr: 0.7,
    asa: 25,
    occ: 0.7,
    qa: 0.85,
    adh: 0.8,
    fcst: 0.75,
    ivr: 0.2,
    xfer: 0.1,
  },
  "DEP-008": {
    offered: 9000,
    sl: 0.78,
    aht: 360,
    abandon: 0.07,
    fcr: 0.68,
    asa: 30,
    occ: 0.72,
    qa: 0.83,
    adh: 0.82,
    fcst: 0.76,
    ivr: 0.21,
    xfer: 0.12,
  },
  "DEP-009": {
    offered: 10000,
    sl: 0.81,
    aht: 340,
    abandon: 0.05,
    fcr: 0.72,
    asa: 24,
    occ: 0.74,
    qa: 0.87,
    adh: 0.84,
    fcst: 0.8,
    ivr: 0.25,
    xfer: 0.1,
  },
};

function buildRevenue() {
  const rows = [];
  let n = 1;
  for (const [clientId, prof] of Object.entries(revenueProfile)) {
    months.forEach((period, mi) => {
      const factor = 1 + prof.trend * mi;
      const actual = Math.round(jitter(prof.actual * factor, 0.04, n));
      const expected = Math.round(prof.expected * factor);
      rows.push({
        Revenue_ID: `REV-${String(n).padStart(4, "0")}`,
        Client_ID: clientId,
        Period_Start: period,
        Revenue_Category: "CSM / Platform services",
        Actual_Revenue_CAD: actual,
        Expected_Revenue_CAD: expected,
        Revenue_Status: "Final",
        Source_System: "Salesforce",
        Extract_ID: "EXT-REV-202611",
      });
      n++;
    });
  }
  return rows;
}

function buildOpsFacts() {
  const rows = [];
  let n = 1;
  for (const dep of deployments) {
    const base = depMetricBase[dep.Deployment_ID];
    months.forEach((period, mi) => {
      const season = 1 + 0.03 * Math.sin(mi / 2);
      const offered = Math.round(jitter(base.offered * season, 0.05, n));
      const abandonRate = jitter(base.abandon, 0.15, n + 1);
      const abandoned = Math.round(offered * abandonRate);
      const handled = offered - abandoned;
      const sl = jitter(base.sl, 0.08, n + 2);
      const aht = jitter(base.aht, 0.1, n + 3);
      const asa = jitter(base.asa, 0.12, n + 4);
      const fcr = jitter(base.fcr, 0.08, n + 5);
      const occ = jitter(base.occ, 0.06, n + 6);
      const qa = jitter(base.qa, 0.04, n + 7);
      const adh = jitter(base.adh, 0.05, n + 8);
      const fcst = jitter(base.fcst, 0.06, n + 9);
      const ivr = jitter(base.ivr, 0.1, n + 10);
      const xfer = jitter(base.xfer, 0.12, n + 11);

      const facts = [
        ["MET-001", offered, null, offered],
        ["MET-002", handled, null, handled],
        ["MET-004", abandoned, null, abandoned],
        ["MET-005", abandoned, offered, +(abandonRate * 100).toFixed(2)],
        ["MET-007", Math.round(handled * xfer), handled, +(xfer * 100).toFixed(2)],
        ["MET-010", Math.round(asa * handled), handled, +asa.toFixed(1)],
        ["MET-012", Math.round(sl * offered), offered, +(sl * 100).toFixed(2)],
        ["MET-015", Math.round(aht * handled), handled, +aht.toFixed(1)],
        ["MET-020", Math.round(occ * 100000), 100000, +(occ * 100).toFixed(2)],
        ["MET-022", Math.round(fcr * handled), handled, +(fcr * 100).toFixed(2)],
        ["MET-027", Math.round(qa * 1000), 1000, +(qa * 100).toFixed(2)],
        ["MET-030", Math.round(adh * 100000), 100000, +(adh * 100).toFixed(2)],
        ["MET-042", Math.round(fcst * 100), 100, +(fcst * 100).toFixed(2)],
        ["MET-045", Math.round(ivr * offered), offered, +(ivr * 100).toFixed(2)],
      ];

      for (const [metricId, num, den, val] of facts) {
        rows.push({
          Fact_ID: `F-${String(n).padStart(5, "0")}`,
          Client_ID: dep.Client_ID,
          Deployment_ID: dep.Deployment_ID,
          Metric_ID: metricId,
          Period_Start: period,
          Reporting_Grain: "Month",
          Channel: "Voice",
          Numerator: num,
          Denominator: den,
          Metric_Value: val,
          Data_Status: "Final",
          Source_Platform_ID: dep.Platform_ID,
          Extract_ID: "EXT-OPS-202611",
        });
        n++;
      }
    });
  }
  return rows;
}

function buildClientCapabilities() {
  const rows = [];
  let n = 1;
  // Stronger maturity on GoO EPCR; Fed weaker QM; Test thin
  const maturityByDep = {
    "DEP-001": 0.85,
    "DEP-002": 0.7,
    "DEP-003": 0.8,
    "DEP-004": 0.75,
    "DEP-005": 0.78,
    "DEP-006": 0.55,
    "DEP-007": 0.35,
    "DEP-008": 0.35,
    "DEP-009": 0.4,
  };
  for (const dep of deployments) {
    const m = maturityByDep[dep.Deployment_ID];
    capabilities.forEach((cap, i) => {
      const activated = i / capabilities.length < m;
      const entitled = i / capabilities.length < Math.min(1, m + 0.15);
      const score = activated ? (entitled ? 1 : 0.5) : entitled ? 0.25 : 0;
      rows.push({
        Deployment_Capability_ID: `DC-${String(n).padStart(4, "0")}`,
        Client_ID: dep.Client_ID,
        Deployment_ID: dep.Deployment_ID,
        Capability_ID: cap.Capability_ID,
        Entitled: entitled ? "Y" : "N",
        Activated: activated ? "Y" : "N",
        Adoption_Status: activated ? "Adopted" : entitled ? "Entitled only" : "Not entitled",
        Assessment_Date: "2026-11-15",
        Evidence_Source: "CSM assessment",
        Domain_ID: cap.Domain_ID,
        Maturity_Weight: cap.Maturity_Weight,
        Adoption_Score: score,
        Weighted_Score: +(score * cap.Maturity_Weight).toFixed(4),
        Weighted_Max: entitled ? cap.Maturity_Weight : 0,
      });
      n++;
    });
  }
  return rows;
}

function buildOutcomesLayer() {
  const engagements = [
    {
      Engagement_ID: "ENG-001",
      Client_ID: "C001",
      Program_Area_ID: "PA001",
      Engagement_Date: "2026-09-12",
      Engagement_Type: "QBRs",
      CSM_ID: "CSM001",
      Customer_Participants: "OPGT Ops Director; WFM Lead",
      Customer_Priorities: "Stabilize SL; improve guardian-case FCR",
      Key_Observations: "Seasonal volume spikes in estate season",
      Decisions_Agreed: "Pilot callback on top queues",
      Next_Review_Date: "2026-12-12",
    },
    {
      Engagement_ID: "ENG-002",
      Client_ID: "C001",
      Program_Area_ID: "PA002",
      Engagement_Date: "2026-10-03",
      Engagement_Type: "Workshop",
      CSM_ID: "CSM002",
      Customer_Participants: "LECA Intake Manager",
      Customer_Priorities: "Reduce ASA; explain rising AHT",
      Key_Observations: "AHT up due to richer first-contact investigations",
      Decisions_Agreed: "Do not treat higher AHT as failure; track FCR + SL together",
      Next_Review_Date: "2027-01-08",
    },
    {
      Engagement_ID: "ENG-003",
      Client_ID: "C001",
      Program_Area_ID: "PA003",
      Engagement_Date: "2026-08-20",
      Engagement_Type: "QBRs",
      CSM_ID: "CSM003",
      Customer_Participants: "OPSSC Service Owner",
      Customer_Priorities: "Grow IVR containment without hurting CSAT",
      Key_Observations: "IVR already strong; bot handoff gaps",
      Decisions_Agreed: "Lex intent expansion Q4",
      Next_Review_Date: "2026-11-20",
    },
    {
      Engagement_ID: "ENG-004",
      Client_ID: "C002",
      Program_Area_ID: "",
      Engagement_Date: "2026-10-18",
      Engagement_Type: "Renewal prep",
      CSM_ID: "CSM002",
      Customer_Participants: "Bison CX VP",
      Customer_Priorities: "Renewal value proof; keep SL ≥ 85%",
      Key_Observations: "Commercial pressure; ops stable",
      Decisions_Agreed: "Package WFM optimization case study",
      Next_Review_Date: "2026-12-01",
    },
    {
      Engagement_ID: "ENG-005",
      Client_ID: "C003",
      Program_Area_ID: "",
      Engagement_Date: "2026-09-28",
      Engagement_Type: "Deep dive",
      CSM_ID: "CSM003",
      Customer_Participants: "NBP FCR working group",
      Customer_Priorities: "Lift FCR; cut transfers",
      Key_Observations: "Knowledge gaps on product launches",
      Decisions_Agreed: "KB refresh + coaching plan",
      Next_Review_Date: "2026-12-05",
    },
    {
      Engagement_ID: "ENG-006",
      Client_ID: "C004",
      Program_Area_ID: "",
      Engagement_Date: "2026-11-05",
      Engagement_Type: "Onboarding",
      CSM_ID: "CSM001",
      Customer_Participants: "Fed Gov CC Program Lead",
      Customer_Priorities: "Stand up QM; improve SL from 72%",
      Key_Observations: "QM not enabled; WFM early",
      Decisions_Agreed: "Enable evaluation forms by Jan",
      Next_Review_Date: "2027-01-15",
    },
  ];

  const outcomes = [
    {
      Outcome_ID: "OUT-001",
      Client_ID: "C001",
      Program_Area_ID: "PA001",
      Engagement_ID: "ENG-001",
      Outcome_Name: "OPGT service level ≥ 80%",
      Outcome_Description: "Sustain SL through estate season",
      Strategic_Priority: "High",
      Customer_Sponsor_Role: "Ops Director",
      CSM_ID: "CSM001",
      Agreed_Date: "2026-09-12",
      Target_Date: "2027-03-31",
      Outcome_Status: "On Track",
      Est_Financial_Value_CAD: 120000,
      Value_Type: "Risk avoidance",
      Customer_Validated: "Y",
      Raised_By: "OPGT Ops Director",
      Raised_Date: "2026-09-12",
      Measuring: "Service level (MET-012)",
      Last_Updated: "2026-11-30",
    },
    {
      Outcome_ID: "OUT-002",
      Client_ID: "C001",
      Program_Area_ID: "PA002",
      Engagement_ID: "ENG-002",
      Outcome_Name: "LECA ASA under 45s with healthy FCR",
      Outcome_Description: "Improve accessibility without punishing investigative AHT",
      Strategic_Priority: "Critical",
      Customer_Sponsor_Role: "Intake Manager",
      CSM_ID: "CSM002",
      Agreed_Date: "2026-10-03",
      Target_Date: "2027-02-28",
      Outcome_Status: "At Risk",
      Est_Financial_Value_CAD: 80000,
      Value_Type: "Citizen experience",
      Customer_Validated: "Y",
      Raised_By: "LECA Intake Manager",
      Raised_Date: "2026-10-03",
      Measuring: "ASA (MET-010), FCR (MET-022), AHT context (MET-015)",
      Last_Updated: "2026-11-28",
    },
    {
      Outcome_ID: "OUT-003",
      Client_ID: "C001",
      Program_Area_ID: "PA003",
      Engagement_ID: "ENG-003",
      Outcome_Name: "OPSSC IVR containment ≥ 50%",
      Outcome_Description: "Grow self-service without CSAT regression",
      Strategic_Priority: "High",
      Customer_Sponsor_Role: "Service Owner",
      CSM_ID: "CSM003",
      Agreed_Date: "2026-08-20",
      Target_Date: "2027-01-31",
      Outcome_Status: "On Track",
      Est_Financial_Value_CAD: 200000,
      Value_Type: "Cost to serve",
      Customer_Validated: "Y",
      Raised_By: "OPSSC Service Owner",
      Raised_Date: "2026-08-20",
      Measuring: "Self-service / IVR containment (MET-045)",
      Last_Updated: "2026-11-20",
    },
    {
      Outcome_ID: "OUT-004",
      Client_ID: "C002",
      Program_Area_ID: "",
      Engagement_ID: "ENG-004",
      Outcome_Name: "Bison renewal: demonstrate CSM ROI",
      Outcome_Description: "Document SL stability + WFM value for renewal pack",
      Strategic_Priority: "Critical",
      Customer_Sponsor_Role: "CX VP",
      CSM_ID: "CSM002",
      Agreed_Date: "2026-10-18",
      Target_Date: "2026-12-15",
      Outcome_Status: "On Track",
      Est_Financial_Value_CAD: 410000,
      Value_Type: "Renewal protection",
      Customer_Validated: "N",
      Raised_By: "Angela W",
      Raised_Date: "2026-10-18",
      Measuring: "Service level, adherence, commercial variance",
      Last_Updated: "2026-11-25",
    },
    {
      Outcome_ID: "OUT-005",
      Client_ID: "C003",
      Program_Area_ID: "",
      Engagement_ID: "ENG-005",
      Outcome_Name: "NBP FCR to 68%+",
      Outcome_Description: "Cut transfers and lift first-contact resolution",
      Strategic_Priority: "Critical",
      Customer_Sponsor_Role: "VP CX",
      CSM_ID: "CSM003",
      Agreed_Date: "2026-09-28",
      Target_Date: "2027-03-31",
      Outcome_Status: "At Risk",
      Est_Financial_Value_CAD: 150000,
      Value_Type: "Experience + efficiency",
      Customer_Validated: "Y",
      Raised_By: "NBP FCR working group",
      Raised_Date: "2026-09-28",
      Measuring: "FCR (MET-022), Transfer rate (MET-007)",
      Last_Updated: "2026-11-29",
    },
    {
      Outcome_ID: "OUT-006",
      Client_ID: "C004",
      Program_Area_ID: "",
      Engagement_ID: "ENG-006",
      Outcome_Name: "Fed Gov enable QM + SL 78%",
      Outcome_Description: "Stand up evaluations and lift service level",
      Strategic_Priority: "High",
      Customer_Sponsor_Role: "Program Lead",
      CSM_ID: "CSM001",
      Agreed_Date: "2026-11-05",
      Target_Date: "2027-06-30",
      Outcome_Status: "On Track",
      Est_Financial_Value_CAD: 95000,
      Value_Type: "Capability maturity",
      Customer_Validated: "N",
      Raised_By: "Ahmed A",
      Raised_Date: "2026-11-05",
      Measuring: "Service level (MET-012), QA score (MET-027)",
      Last_Updated: "2026-11-20",
    },
  ];

  const outcomeKpis = [
    {
      Outcome_KPI_ID: "OK-001",
      Outcome_ID: "OUT-001",
      Client_ID: "C001",
      Deployment_ID: "DEP-001",
      Metric_ID: "MET-012",
      KPI_Role: "Primary",
      Desired_Direction: "Up",
      Baseline_Value: 78,
      Baseline_Period: "2026-06",
      Target_Value: 80,
      Target_Period: "2027-03",
      Tolerance_Pct: 2,
      Current_Value: 82,
      Progress_Pct: 100,
      Status_Flag: "Green",
    },
    {
      Outcome_KPI_ID: "OK-002",
      Outcome_ID: "OUT-002",
      Client_ID: "C001",
      Deployment_ID: "DEP-002",
      Metric_ID: "MET-010",
      KPI_Role: "Primary",
      Desired_Direction: "Down",
      Baseline_Value: 62,
      Baseline_Period: "2026-08",
      Target_Value: 45,
      Target_Period: "2027-02",
      Tolerance_Pct: 5,
      Current_Value: 55,
      Progress_Pct: 41,
      Status_Flag: "Amber",
    },
    {
      Outcome_KPI_ID: "OK-003",
      Outcome_ID: "OUT-002",
      Client_ID: "C001",
      Deployment_ID: "DEP-002",
      Metric_ID: "MET-015",
      KPI_Role: "Context",
      Desired_Direction: "Hold",
      Baseline_Value: 540,
      Baseline_Period: "2026-08",
      Target_Value: 600,
      Target_Period: "2027-02",
      Tolerance_Pct: 10,
      Current_Value: 610,
      Progress_Pct: null,
      Status_Flag: "Context — higher OK if FCR up",
    },
    {
      Outcome_KPI_ID: "OK-004",
      Outcome_ID: "OUT-003",
      Client_ID: "C001",
      Deployment_ID: "DEP-003",
      Metric_ID: "MET-045",
      KPI_Role: "Primary",
      Desired_Direction: "Up",
      Baseline_Value: 42,
      Baseline_Period: "2026-07",
      Target_Value: 50,
      Target_Period: "2027-01",
      Tolerance_Pct: 2,
      Current_Value: 48,
      Progress_Pct: 75,
      Status_Flag: "Green",
    },
    {
      Outcome_KPI_ID: "OK-005",
      Outcome_ID: "OUT-005",
      Client_ID: "C003",
      Deployment_ID: "DEP-005",
      Metric_ID: "MET-022",
      KPI_Role: "Primary",
      Desired_Direction: "Up",
      Baseline_Value: 55,
      Baseline_Period: "2026-07",
      Target_Value: 68,
      Target_Period: "2027-03",
      Tolerance_Pct: 3,
      Current_Value: 58,
      Progress_Pct: 23,
      Status_Flag: "Red",
    },
    {
      Outcome_KPI_ID: "OK-006",
      Outcome_ID: "OUT-005",
      Client_ID: "C003",
      Deployment_ID: "DEP-005",
      Metric_ID: "MET-007",
      KPI_Role: "Supporting",
      Desired_Direction: "Down",
      Baseline_Value: 24,
      Baseline_Period: "2026-07",
      Target_Value: 15,
      Target_Period: "2027-03",
      Tolerance_Pct: 2,
      Current_Value: 21,
      Progress_Pct: 33,
      Status_Flag: "Amber",
    },
    {
      Outcome_KPI_ID: "OK-007",
      Outcome_ID: "OUT-006",
      Client_ID: "C004",
      Deployment_ID: "DEP-006",
      Metric_ID: "MET-012",
      KPI_Role: "Primary",
      Desired_Direction: "Up",
      Baseline_Value: 70,
      Baseline_Period: "2026-09",
      Target_Value: 78,
      Target_Period: "2027-06",
      Tolerance_Pct: 2,
      Current_Value: 72,
      Progress_Pct: 25,
      Status_Flag: "Amber",
    },
    {
      Outcome_KPI_ID: "OK-008",
      Outcome_ID: "OUT-004",
      Client_ID: "C002",
      Deployment_ID: "DEP-004",
      Metric_ID: "MET-012",
      KPI_Role: "Primary",
      Desired_Direction: "Hold",
      Baseline_Value: 85,
      Baseline_Period: "2026-08",
      Target_Value: 85,
      Target_Period: "2026-12",
      Tolerance_Pct: 1,
      Current_Value: 85,
      Progress_Pct: 100,
      Status_Flag: "Green",
    },
  ];

  const actions = [
    {
      Action_ID: "ACT-001",
      Outcome_ID: "OUT-001",
      Client_ID: "C001",
      Program_Area_ID: "PA001",
      Origin_Engagement_ID: "ENG-001",
      Action_Description: "Enable callback on OPGT top 3 queues",
      Action_Type: "Platform config",
      Related_Capability_ID: "CAP-002",
      Action_Owner: "OPGT WFM Lead",
      Owner_Type: "Customer",
      Priority: "High",
      Due_Date: "2026-12-20",
      Action_Status: "In Progress",
      Completion_Date: "",
      Evidence_Notes: "Sandbox validated",
      Raised_By: "Ahmed A",
      Raised_Date: "2026-09-12",
      Measuring: "SL, ASA",
      Last_Updated: "2026-11-20",
    },
    {
      Action_ID: "ACT-002",
      Outcome_ID: "OUT-002",
      Client_ID: "C001",
      Program_Area_ID: "PA002",
      Origin_Engagement_ID: "ENG-002",
      Action_Description: "Publish LECA AHT polarity insight for leadership",
      Action_Type: "Advisory",
      Related_Capability_ID: "",
      Action_Owner: "Angela W",
      Owner_Type: "CSM",
      Priority: "Critical",
      Due_Date: "2026-11-15",
      Action_Status: "Completed",
      Completion_Date: "2026-11-10",
      Evidence_Notes: "Insight T21-002 linked",
      Raised_By: "Angela W",
      Raised_Date: "2026-10-03",
      Measuring: "AHT context + ASA",
      Last_Updated: "2026-11-10",
    },
    {
      Action_ID: "ACT-003",
      Outcome_ID: "OUT-002",
      Client_ID: "C001",
      Program_Area_ID: "PA002",
      Origin_Engagement_ID: "ENG-002",
      Action_Description: "Add overflow skill for LECA peak hours",
      Action_Type: "Routing",
      Related_Capability_ID: "CAP-001",
      Action_Owner: "LECA Intake Manager",
      Owner_Type: "Customer",
      Priority: "High",
      Due_Date: "2026-12-31",
      Action_Status: "Open",
      Completion_Date: "",
      Evidence_Notes: "",
      Raised_By: "Angela W",
      Raised_Date: "2026-10-03",
      Measuring: "ASA, SL",
      Last_Updated: "2026-11-01",
    },
    {
      Action_ID: "ACT-004",
      Outcome_ID: "OUT-003",
      Client_ID: "C001",
      Program_Area_ID: "PA003",
      Origin_Engagement_ID: "ENG-003",
      Action_Description: "Expand Lex intents for password / status FAQs",
      Action_Type: "Automation",
      Related_Capability_ID: "CAP-012",
      Action_Owner: "OPSSC Digital Lead",
      Owner_Type: "Customer",
      Priority: "High",
      Due_Date: "2027-01-15",
      Action_Status: "In Progress",
      Completion_Date: "",
      Evidence_Notes: "3 intents in UAT",
      Raised_By: "Mark R",
      Raised_Date: "2026-08-20",
      Measuring: "IVR containment",
      Last_Updated: "2026-11-18",
    },
    {
      Action_ID: "ACT-005",
      Outcome_ID: "OUT-004",
      Client_ID: "C002",
      Program_Area_ID: "",
      Origin_Engagement_ID: "ENG-004",
      Action_Description: "Draft Bison renewal one-pager with SL + adherence proof",
      Action_Type: "Commercial support",
      Related_Capability_ID: "",
      Action_Owner: "Angela W",
      Owner_Type: "CSM",
      Priority: "Critical",
      Due_Date: "2026-12-05",
      Action_Status: "In Progress",
      Completion_Date: "",
      Evidence_Notes: "",
      Raised_By: "Angela W",
      Raised_Date: "2026-10-18",
      Measuring: "Renewal readiness",
      Last_Updated: "2026-11-22",
    },
    {
      Action_ID: "ACT-006",
      Outcome_ID: "OUT-005",
      Client_ID: "C003",
      Program_Area_ID: "",
      Origin_Engagement_ID: "ENG-005",
      Action_Description: "Refresh NBP knowledge articles for Q3 product launch",
      Action_Type: "Knowledge",
      Related_Capability_ID: "CAP-013",
      Action_Owner: "NBP KB Owner",
      Owner_Type: "Customer",
      Priority: "Critical",
      Due_Date: "2026-12-15",
      Action_Status: "In Progress",
      Completion_Date: "",
      Evidence_Notes: "12 articles drafted",
      Raised_By: "Mark R",
      Raised_Date: "2026-09-28",
      Measuring: "FCR, Transfer rate",
      Last_Updated: "2026-11-27",
    },
    {
      Action_ID: "ACT-007",
      Outcome_ID: "OUT-005",
      Client_ID: "C003",
      Program_Area_ID: "",
      Origin_Engagement_ID: "ENG-005",
      Action_Description: "Coach floor on transfer avoidance playbook",
      Action_Type: "Coaching",
      Related_Capability_ID: "",
      Action_Owner: "NBP Team Leads",
      Owner_Type: "Customer",
      Priority: "High",
      Due_Date: "2027-01-31",
      Action_Status: "Open",
      Completion_Date: "",
      Evidence_Notes: "",
      Raised_By: "Mark R",
      Raised_Date: "2026-09-28",
      Measuring: "Transfer rate",
      Last_Updated: "2026-10-15",
    },
    {
      Action_ID: "ACT-008",
      Outcome_ID: "OUT-006",
      Client_ID: "C004",
      Program_Area_ID: "",
      Origin_Engagement_ID: "ENG-006",
      Action_Description: "Enable Genesys evaluation forms (QM)",
      Action_Type: "Platform config",
      Related_Capability_ID: "CAP-009",
      Action_Owner: "Fed Gov QM Lead",
      Owner_Type: "Customer",
      Priority: "High",
      Due_Date: "2027-01-31",
      Action_Status: "Open",
      Completion_Date: "",
      Evidence_Notes: "QM currently off on deployment",
      Raised_By: "Ahmed A",
      Raised_Date: "2026-11-05",
      Measuring: "QA score availability",
      Last_Updated: "2026-11-05",
    },
  ];

  const links = [
    {
      Link_ID: "LNK-001",
      Client_ID: "C001",
      Outcome_ID: "OUT-001",
      Action_ID: "ACT-001",
      Contribution: "Primary",
    },
    {
      Link_ID: "LNK-002",
      Client_ID: "C001",
      Outcome_ID: "OUT-002",
      Action_ID: "ACT-002",
      Contribution: "Primary",
    },
    {
      Link_ID: "LNK-003",
      Client_ID: "C001",
      Outcome_ID: "OUT-002",
      Action_ID: "ACT-003",
      Contribution: "Supporting",
    },
    {
      Link_ID: "LNK-004",
      Client_ID: "C001",
      Outcome_ID: "OUT-003",
      Action_ID: "ACT-004",
      Contribution: "Primary",
    },
    {
      Link_ID: "LNK-005",
      Client_ID: "C002",
      Outcome_ID: "OUT-004",
      Action_ID: "ACT-005",
      Contribution: "Primary",
    },
    {
      Link_ID: "LNK-006",
      Client_ID: "C003",
      Outcome_ID: "OUT-005",
      Action_ID: "ACT-006",
      Contribution: "Primary",
    },
    {
      Link_ID: "LNK-007",
      Client_ID: "C003",
      Outcome_ID: "OUT-005",
      Action_ID: "ACT-007",
      Contribution: "Supporting",
    },
    {
      Link_ID: "LNK-008",
      Client_ID: "C004",
      Outcome_ID: "OUT-006",
      Action_ID: "ACT-008",
      Contribution: "Primary",
    },
    // M:N demo — callback action also supports LECA ASA outcome narrative at GoO
    {
      Link_ID: "LNK-009",
      Client_ID: "C001",
      Outcome_ID: "OUT-002",
      Action_ID: "ACT-001",
      Contribution: "Supporting",
    },
  ];

  const insights = [
    {
      Insight_ID: "INS-001",
      Client_ID: "C001",
      Deployment_ID: "DEP-002",
      Metric_ID: "MET-015",
      Observation_Start: "2026-08-01",
      Observation_End: "2026-10-31",
      Observed_Change: "AHT rose ~12% while FCR improved slightly",
      Interpretation: "Positive / context-dependent",
      Context_Explanation:
        "LECA agents spending more time on first contact to avoid callbacks on complex complaints. Higher AHT is acceptable while ASA/SL remain the risk metrics.",
      Linked_Outcome_ID: "OUT-002",
      Linked_Engagement_ID: "ENG-002",
      Financial_Link: "Avoids repeat-contact cost; protects citizen experience",
      Recorded_By_CSM_ID: "CSM002",
      Recorded_Date: "2026-11-10",
      Review_Date: "2027-01-08",
      Insight_Key: "LECA-AHT-CONTEXT",
    },
    {
      Insight_ID: "INS-002",
      Client_ID: "C003",
      Deployment_ID: "DEP-005",
      Metric_ID: "MET-022",
      Observation_Start: "2026-07-01",
      Observation_End: "2026-11-01",
      Observed_Change: "FCR stuck ~58% with elevated transfers",
      Interpretation: "Negative",
      Context_Explanation:
        "Product launch knowledge gaps driving transfers. Not a platform outage — process / KB issue.",
      Linked_Outcome_ID: "OUT-005",
      Linked_Engagement_ID: "ENG-005",
      Financial_Link: "Repeat contacts inflate cost to serve",
      Recorded_By_CSM_ID: "CSM003",
      Recorded_Date: "2026-11-12",
      Review_Date: "2026-12-05",
      Insight_Key: "NBP-FCR-RISK",
    },
    {
      Insight_ID: "INS-003",
      Client_ID: "C001",
      Deployment_ID: "DEP-003",
      Metric_ID: "MET-045",
      Observation_Start: "2026-08-01",
      Observation_End: "2026-11-01",
      Observed_Change: "IVR containment climbed toward 48%",
      Interpretation: "Positive",
      Context_Explanation: "OPSSC FAQ trees performing; Lex expansion should close gap to 50%.",
      Linked_Outcome_ID: "OUT-003",
      Linked_Engagement_ID: "ENG-003",
      Financial_Link: "Deflection reduces agent handle cost",
      Recorded_By_CSM_ID: "CSM003",
      Recorded_Date: "2026-11-18",
      Review_Date: "2026-11-20",
      Insight_Key: "OPSSC-IVR-UP",
    },
    {
      Insight_ID: "INS-004",
      Client_ID: "C002",
      Deployment_ID: "DEP-004",
      Metric_ID: "MET-012",
      Observation_Start: "2026-09-01",
      Observation_End: "2026-11-01",
      Observed_Change: "SL held at ~85% amid flat revenue",
      Interpretation: "Positive for renewal narrative",
      Context_Explanation: "Ops stable; commercial renewal is the risk, not delivery.",
      Linked_Outcome_ID: "OUT-004",
      Linked_Engagement_ID: "ENG-004",
      Financial_Link: "Supports ACV retention story",
      Recorded_By_CSM_ID: "CSM002",
      Recorded_Date: "2026-11-22",
      Review_Date: "2026-12-01",
      Insight_Key: "BIS-RENEWAL-SL",
    },
  ];

  return { engagements, outcomes, outcomeKpis, actions, links, insights };
}

function buildSourceMap() {
  return [
    {
      Client_ID: "C001",
      Source_System: "Salesforce",
      Source_Natural_Key: "SF-GOO-001",
      Notes: "Parent GoO account",
    },
    {
      Client_ID: "C001",
      Source_System: "Amazon Connect / EPCR",
      Source_Natural_Key: "epcr-opgt-prod;epcr-leca-prod;epcr-opssc-prod",
      Notes: "Three EPCR tenants",
    },
    {
      Client_ID: "C002",
      Source_System: "Salesforce",
      Source_Natural_Key: "SF-BIS-002",
      Notes: "",
    },
    {
      Client_ID: "C002",
      Source_System: "NICE CXone",
      Source_Natural_Key: "bison-cxone",
      Notes: "",
    },
    {
      Client_ID: "C003",
      Source_System: "Salesforce",
      Source_Natural_Key: "SF-NBP-003",
      Notes: "",
    },
    {
      Client_ID: "C003",
      Source_System: "NICE CXone",
      Source_Natural_Key: "nbp-cxone",
      Notes: "",
    },
    {
      Client_ID: "C004",
      Source_System: "Salesforce",
      Source_Natural_Key: "SF-FED-004",
      Notes: "",
    },
    {
      Client_ID: "C004",
      Source_System: "Genesys Cloud",
      Source_Natural_Key: "fedgov-gc",
      Notes: "",
    },
    {
      Client_ID: "C005",
      Source_System: "NICE CXone",
      Source_Natural_Key: "test1-nice",
      Notes: "Test",
    },
    {
      Client_ID: "C006",
      Source_System: "Genesys Cloud",
      Source_Natural_Key: "test2-gen",
      Notes: "Test",
    },
    {
      Client_ID: "C007",
      Source_System: "Amazon Connect",
      Source_Natural_Key: "test3-amz",
      Notes: "Test",
    },
  ];
}

function buildT15() {
  const rows = [];
  for (const m of metrics) {
    for (const p of ["NICE", "AMZ", "GEN"]) {
      rows.push({
        Metric_ID: m.Metric_ID,
        Platform_ID: p,
        Source_Metric_Name: metricAliases[m.Metric_ID][p],
        Source_Field_Code: "",
        OOTB_Report_Location:
          p === "AMZ"
            ? "Historical Metrics / CTR"
            : p === "NICE"
              ? "Skill Performance / Agent Summary"
              : "Queues / Agents Performance views",
        Unit_As_Source: m.Unit,
        Transform_Notes:
          m.Metric_ID === "MET-015"
            ? "Map talk+hold+ACW components when available; keep weighted AHT"
            : "",
        Validation_Status: "Demo mapped",
      });
    }
  }
  return rows;
}

function buildT12() {
  const rows = [];
  for (const cap of capabilities) {
    for (const p of platforms) {
      rows.push({
        Capability_ID: cap.Capability_ID,
        Platform_ID: p.Platform_ID,
        Support_Level: supportLevel(cap.Capability_ID, p.Platform_ID),
        Notes: "",
      });
    }
  }
  return rows;
}

// ── Assemble workbook ────────────────────────────────────────────
const { engagements, outcomes, outcomeKpis, actions, links, insights } = buildOutcomesLayer();
const revenue = buildRevenue();
const opsFacts = buildOpsFacts();
const clientCaps = buildClientCapabilities();

const readme = [
  {
    Topic: "Purpose",
    Detail:
      "Cleaned curated-layer dummy data for Power BI MVP (or MySQL load). One sheet = one foundation table.",
  },
  {
    Topic: "As-of",
    Detail: asOf,
  },
  {
    Topic: "Window",
    Detail: `${months[0]} → ${months[months.length - 1]} (12 months)`,
  },
  {
    Topic: "Parent clients",
    Detail:
      "C001 GoO (hierarchy), C002 Bison (NICE), C003 NBP (NICE), C004 Fed Gov (Genesys), C005 Test1 (NICE), C006 Test2 (Genesys), C007 Test3 (Connect)",
  },
  {
    Topic: "GoO program profiles (Client 360)",
    Detail: "PA001 OPGT, PA002 LECA, PA003 OPSSC — all EPCR / Amazon Connect",
  },
  {
    Topic: "CSM assignment",
    Detail:
      "Ahmed A → OPGT + Fed Gov; Angela W → LECA + Bison; Mark R → OPSSC + NBP. Test clients unassigned.",
  },
  {
    Topic: "Demo highlights",
    Detail:
      "LECA at-risk ASA + AHT polarity insight; NBP FCR at risk; Bison renewal window; Fed Gov QM off; OPSSC IVR growth; M:N outcome-action links",
  },
  {
    Topic: "Power BI",
    Detail:
      "Import each T* sheet as a table. Relate on Client_ID, Deployment_ID, Metric_ID, Outcome_ID, CSM_ID, Program_Area_ID, Extract_ID. Do not average Metric_Value — use Numerator/Denominator.",
  },
];

const wb = XLSX.utils.book_new();
sheet(wb, "README", readme);
sheet(wb, "T01_Client", clients);
sheet(wb, "T02_Ministry", ministries);
sheet(wb, "T03_Program_Area", programs);
sheet(wb, "T04_CSM", csms);
sheet(wb, "T05_CSM_Allocation", allocations);
sheet(wb, "T06_Contract", contracts);
sheet(wb, "T07_Client_Revenue", revenue);
sheet(wb, "T08_Platform", platforms);
sheet(wb, "T09_Deployment", deployments);
sheet(wb, "T10_Capability_Domain", capDomains);
sheet(wb, "T11_Capability_Catalogue", capabilities);
sheet(wb, "T12_Capability_Platform_Support", buildT12());
sheet(wb, "T13_Client_Capability", clientCaps);
sheet(wb, "T14_Metric_Catalogue", metrics);
sheet(wb, "T15_Metric_Platform_Source", buildT15());
sheet(wb, "T16_Operational_KPI_Fact", opsFacts);
sheet(wb, "T17_Engagement", engagements);
sheet(wb, "T18_Business_Outcome", outcomes);
sheet(wb, "T19_Outcome_KPI", outcomeKpis);
sheet(wb, "T20_Action", actions);
sheet(wb, "Outcome_Action_Link", links);
sheet(wb, "T21_Insight_Context", insights);
sheet(wb, "T22_ETL_Load_Log", etlLogs);
sheet(wb, "T23_Client_Source_Map", buildSourceMap());

mkdirSync(path.dirname(outPath), { recursive: true });
XLSX.writeFile(wb, outPath);

console.log(`Wrote ${outPath}`);
console.log(
  JSON.stringify(
    {
      clients: clients.length,
      ministries: ministries.length,
      programs: programs.length,
      deployments: deployments.length,
      revenueRows: revenue.length,
      opsFacts: opsFacts.length,
      outcomes: outcomes.length,
      actions: actions.length,
      sheets: wb.SheetNames.length,
    },
    null,
    2,
  ),
);
