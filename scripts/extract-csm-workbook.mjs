import XLSX from "xlsx";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const src =
  process.argv[2] ||
  path.join(root, "data", "CSM_Dashboard_Data_Model_MVP.xlsx");
const outDir = path.join(root, "src", "csm", "data");

const TABLE_SHEETS = [
  "T01_Client",
  "T02_Ministry",
  "T03_Program_Area",
  "T04_CSM",
  "T05_CSM_Allocation",
  "T06_Contract",
  "T07_Client_Revenue",
  "T08_Platform",
  "T09_Deployment",
  "T10_Capability_Domain",
  "T11_Capability_Catalogue",
  "T12_Capability_Platform_Support",
  "T13_Client_Capability",
  "T14_Metric_Catalogue",
  "T15_Metric_Platform_Source",
  "T16_Operational_KPI_Fact",
  "T17_Engagement",
  "T18_Business_Outcome",
  "T19_Outcome_KPI",
  "T20_Action",
  "Outcome_Action_Link",
  "T21_Insight_Context",
  "T22_ETL_Load_Log",
  "T23_Client_Source_Map",
];

function num(v) {
  if (v === "" || v === null || v === undefined) return null;
  if (typeof v === "number") return v;
  const cleaned = String(v).replace(/,/g, "").replace(/%/g, "").trim();
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function dateStr(v) {
  if (v === "" || v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return s;
}

function normalizeRow(sheet, row) {
  const out = { ...row };
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === "string") out[k] = v.trim();
  }

  if (sheet === "T07_Client_Revenue") {
    out.Actual_Revenue_CAD = num(out.Actual_Revenue_CAD);
    out.Expected_Revenue_CAD = num(out.Expected_Revenue_CAD);
    out.Period_Start = dateStr(out.Period_Start);
  }
  if (sheet === "T05_CSM_Allocation") {
    out.Allocated_Days_Per_Month = num(out.Allocated_Days_Per_Month);
    out.Allocation_Start = dateStr(out.Allocation_Start);
    out.Allocation_End = dateStr(out.Allocation_End);
  }
  if (sheet === "T06_Contract") {
    out.Annual_Contract_Value_CAD = num(out.Annual_Contract_Value_CAD);
    out.CSM_Committed_Days_Per_Month = num(out.CSM_Committed_Days_Per_Month);
    out.Contract_Start = dateStr(out.Contract_Start);
    out.Contract_End = dateStr(out.Contract_End);
    out.Renewal_Date = dateStr(out.Renewal_Date);
  }
  if (sheet === "T16_Operational_KPI_Fact") {
    out.Numerator = num(out.Numerator);
    out.Denominator = num(out.Denominator);
    out.Metric_Value = num(out.Metric_Value);
    out.Period_Start = dateStr(out.Period_Start);
  }
  if (sheet === "T13_Client_Capability") {
    out.Maturity_Weight = num(out.Maturity_Weight);
    out.Adoption_Score = num(out.Adoption_Score);
    out.Weighted_Score = num(out.Weighted_Score);
    out.Weighted_Max = num(out.Weighted_Max);
    out.Assessment_Date = dateStr(out.Assessment_Date);
  }
  if (sheet === "T18_Business_Outcome") {
    out.Est_Financial_Value_CAD = num(out.Est_Financial_Value_CAD);
    out.Agreed_Date = dateStr(out.Agreed_Date);
    out.Target_Date = dateStr(out.Target_Date);
  }
  if (sheet === "T19_Outcome_KPI") {
    out.Baseline_Value = num(out.Baseline_Value);
    out.Target_Value = num(out.Target_Value);
    out.Current_Value = num(out.Current_Value);
    out.Tolerance_Pct = num(out.Tolerance_Pct);
    const p = String(out.Progress_Pct ?? "").replace("%", "");
    out.Progress_Pct = num(p);
  }
  if (sheet === "T20_Action") {
    out.Due_Date = dateStr(out.Due_Date);
    out.Completion_Date = dateStr(out.Completion_Date);
  }
  if (sheet === "T04_CSM") {
    out.Monthly_Capacity_Days = num(out.Monthly_Capacity_Days);
  }
  if (sheet === "T11_Capability_Catalogue") {
    out.Maturity_Weight = num(out.Maturity_Weight);
  }
  return out;
}

const wb = XLSX.readFile(src, { cellDates: true, raw: false });
fs.mkdirSync(outDir, { recursive: true });

const bundle = {
  meta: {
    sourceFile: path.basename(src),
    extractedAt: new Date().toISOString(),
    asOfDate: "2026-12-01",
    latestMonth: "2026-11-01",
    windowStart: "2025-12-01",
    renewalWindowDays: 180,
  },
  tables: {},
};

for (const name of TABLE_SHEETS) {
  const ws = wb.Sheets[name];
  if (!ws) {
    console.warn("missing sheet", name);
    continue;
  }
  const rows = XLSX.utils
    .sheet_to_json(ws, { defval: "", raw: false })
    .map((r) => normalizeRow(name, r));
  bundle.tables[name] = rows;
  console.log(name, rows.length);
}

// Precompute maturity by deployment for fast Client 360
const maturity = {};
for (const row of bundle.tables.T13_Client_Capability || []) {
  const id = row.Deployment_ID;
  if (!maturity[id]) {
    maturity[id] = {
      Deployment_ID: id,
      Client_ID: row.Client_ID,
      entitled: 0,
      activated: 0,
      weightedScore: 0,
      weightedMax: 0,
      byStatus: {},
    };
  }
  const m = maturity[id];
  if (String(row.Entitled).toUpperCase() === "Y") m.entitled += 1;
  if (String(row.Activated).toUpperCase() === "Y") m.activated += 1;
  m.weightedScore += Number(row.Weighted_Score) || 0;
  m.weightedMax += Number(row.Weighted_Max) || 0;
  const st = row.Adoption_Status || "Unknown";
  m.byStatus[st] = (m.byStatus[st] || 0) + 1;
}
bundle.derived = {
  deploymentMaturity: Object.values(maturity).map((m) => ({
    ...m,
    maturityPct: m.weightedMax ? m.weightedScore / m.weightedMax : null,
  })),
};

const outPath = path.join(outDir, "csmSeed.json");
fs.writeFileSync(outPath, JSON.stringify(bundle));
console.log("wrote", outPath, (fs.statSync(outPath).size / 1024 / 1024).toFixed(2), "MB");
