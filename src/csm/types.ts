export type Client = {
  Client_ID: string;
  Client_Name: string;
  Client_Type: string;
  Uses_Ministry_Hierarchy: string;
  Segment: string;
  Industry: string;
  Region: string;
  Account_Owner: string;
  CSM_Coverage_Status: string;
  Client_Status: string;
  Salesforce_Account_ID: string;
  Client_Since: string;
  /** Who to contact at the client (free text / names) */
  Contact_Who?: string;
  /** Contact details — emails, phones, roles (free text) */
  Contact_Details?: string;
  /** Reference material, links, SharePoint notes, etc. (free text) */
  Reference_Notes?: string;
};

export type Ministry = {
  Ministry_ID: string;
  Client_ID: string;
  Ministry_Name: string;
  Ministry_Short_Name: string;
  Ministry_Status: string;
};

export type ProgramArea = {
  Program_Area_ID: string;
  Ministry_ID: string;
  Client_ID: string;
  Program_Area_Name: string;
  Program_Short_Name: string;
  LOB_Code: string;
  Program_Area_Status: string;
};

export type CsmPerson = {
  CSM_ID: string;
  CSM_Name: string;
  CSM_Role: string;
  CSM_Team: string;
  Monthly_Capacity_Days: number | null;
  CSM_Status: string;
};

export type CsmAllocation = {
  Allocation_ID: string;
  Client_ID: string;
  Program_Area_ID: string;
  CSM_ID: string;
  Allocation_Start: string;
  Allocation_End: string;
  Allocated_Days_Per_Month: number | null;
  Allocation_Type: string;
  Allocation_Status: string;
  Notes: string;
};

export type Contract = {
  Contract_ID: string;
  Client_ID: string;
  Product_Service: string;
  Contract_Start: string;
  Contract_End: string;
  Renewal_Date: string;
  Annual_Contract_Value_CAD: number | null;
  CSM_Commitment: string;
  CSM_Committed_Days_Per_Month: number | null;
  Contract_Status: string;
  Salesforce_Opportunity_ID: string;
};

export type RevenueRow = {
  Revenue_ID: string;
  Client_ID: string;
  Period_Start: string;
  Revenue_Category: string;
  Actual_Revenue_CAD: number | null;
  Expected_Revenue_CAD: number | null;
  Revenue_Status: string;
  Source_System: string;
  Extract_ID: string;
};

export type Platform = {
  Platform_ID: string;
  Platform_Name: string;
  Vendor: string;
  Platform_Type: string;
  Is_Benchmark: string;
  Notes: string;
};

export type Deployment = {
  Deployment_ID: string;
  Client_ID: string;
  Platform_ID: string;
  Program_Area_ID: string;
  Deployment_Name: string;
  Platform_Variant: string;
  Environment: string;
  Instance_Tenant_ID: string;
  Go_Live_Date: string;
  Deployment_Status: string;
  WFM_Enabled: string;
  QM_Enabled: string;
  Deployment_Key: string;
};

export type CapabilityDomain = {
  Domain_ID: string;
  Domain_Name: string;
  Architecture_Layer: string;
  Sort_Order: number | string;
  Feature_Count: number | string;
};

export type Capability = {
  Capability_ID: string;
  Domain_ID: string;
  Feature_Name: string;
  Description: string;
  Platform_Component: string;
  Capability_Tier: string;
  Maturity_Weight: number | null;
  Benchmark_Source: string;
  Validation_Status: string;
};

export type ClientCapability = {
  Deployment_Capability_ID: string;
  Client_ID: string;
  Deployment_ID: string;
  Capability_ID: string;
  Entitled: string;
  Activated: string;
  Adoption_Status: string;
  Assessment_Date: string;
  Evidence_Source: string;
  Domain_ID: string;
  Maturity_Weight: number | null;
  Adoption_Score: number | null;
  Weighted_Score: number | null;
  Weighted_Max: number | null;
};

export type Metric = {
  Metric_ID: string;
  Operational_Domain: string;
  Metric_Name: string;
  Business_Definition: string;
  What_It_Measures: string;
  Unit: string;
  Calculation_Logic: string;
  Aggregation_Method: string;
  Availability_Classification: string;
  Polarity: string;
  Comparability_Notes: string;
  In_MVP: string;
};

/** Bridge: platform raw / OOTB name → canonical Metric_ID (T14). */
export type MetricPlatformSource = {
  Metric_ID: string;
  Platform_ID: string;
  /** As named in raw extract or OOTB report */
  Source_Metric_Name?: string;
  Source_Field_Code?: string;
  OOTB_Report_Location: string;
  Unit_As_Source?: string;
  Transform_Notes?: string;
  Validation_Status: string;
};

export type MetricFact = {
  Fact_ID: string;
  Client_ID: string;
  Deployment_ID: string;
  Metric_ID: string;
  Period_Start: string;
  Reporting_Grain: string;
  Channel: string;
  Numerator: number | null;
  Denominator: number | null;
  Metric_Value: number | null;
  Data_Status: string;
  Source_Platform_ID: string;
  Extract_ID: string;
};

export type Engagement = {
  Engagement_ID: string;
  Client_ID: string;
  Program_Area_ID: string;
  Engagement_Date: string;
  Engagement_Type: string;
  CSM_ID: string;
  Customer_Participants: string;
  Customer_Priorities: string;
  Key_Observations: string;
  Decisions_Agreed: string;
  Next_Review_Date: string;
};

export type Outcome = {
  Outcome_ID: string;
  Client_ID: string;
  Program_Area_ID: string;
  Engagement_ID: string;
  Outcome_Name: string;
  Outcome_Description: string;
  Strategic_Priority: string;
  Customer_Sponsor_Role: string;
  CSM_ID: string;
  Agreed_Date: string;
  Target_Date: string;
  Outcome_Status: string;
  Est_Financial_Value_CAD: number | null;
  Value_Type: string;
  Customer_Validated: string;
  Outcome_Key?: string;
  /** Tracker: who raised the outcome */
  Raised_By?: string;
  /** Tracker: when it was raised */
  Raised_Date?: string;
  /** Tracker: what business/ops measure it targets */
  Measuring?: string;
  Last_Updated?: string;
};

export type OutcomeKpi = {
  Outcome_KPI_ID: string;
  Outcome_ID: string;
  Client_ID: string;
  Deployment_ID: string;
  Metric_ID: string;
  KPI_Role: string;
  Desired_Direction: string;
  Baseline_Value: number | null;
  Baseline_Period: string;
  Target_Value: number | null;
  Target_Period: string;
  Tolerance_Pct: number | null;
  Current_Value: number | null;
  Progress_Pct: number | null;
  Status_Flag: string;
};

export type ActionRow = {
  Action_ID: string;
  /** Primary/legacy outcome link; M:N links live in OutcomeActionLink */
  Outcome_ID: string;
  Client_ID: string;
  Program_Area_ID: string;
  Origin_Engagement_ID: string;
  Action_Description: string;
  Action_Type: string;
  Related_Capability_ID: string;
  Action_Owner: string;
  Owner_Type: string;
  Priority: string;
  Due_Date: string;
  Action_Status: string;
  Completion_Date: string;
  Evidence_Notes: string;
  /** Tracker: who raised the action */
  Raised_By?: string;
  /** Tracker: when it was raised */
  Raised_Date?: string;
  Measuring?: string;
  Last_Updated?: string;
};

export type OutcomeActionLink = {
  Link_ID: string;
  Client_ID: string;
  Outcome_ID: string;
  Action_ID: string;
  Contribution: string;
};

export type Insight = {
  Insight_ID: string;
  Client_ID: string;
  Deployment_ID: string;
  Metric_ID: string;
  Observation_Start: string;
  Observation_End: string;
  Observed_Change: string;
  Interpretation: string;
  Context_Explanation: string;
  Linked_Outcome_ID: string;
  Linked_Engagement_ID: string;
  Financial_Link: string;
  Recorded_By_CSM_ID: string;
  Recorded_Date: string;
  Review_Date: string;
  Insight_Key?: string;
};

export type DeploymentMaturity = {
  Deployment_ID: string;
  Client_ID: string;
  entitled: number;
  activated: number;
  weightedScore: number;
  weightedMax: number;
  byStatus: Record<string, number>;
  maturityPct: number | null;
};

export type PortfolioRow = {
  client: Client;
  actualT12: number;
  expectedT12: number;
  variancePct: number | null;
  allocatedDays: number;
  committedDays: number;
  allocationGap: number;
  nextRenewal: string;
  daysToRenewal: number | null;
  renewalFlag: boolean;
  deployments: number;
  maturityPct: number | null;
  openActions: number;
  outcomesAtRisk: number;
};

export type CsmSeed = {
  meta: {
    sourceFile: string;
    extractedAt: string;
    asOfDate: string;
    latestMonth: string;
    windowStart: string;
    renewalWindowDays: number;
  };
  tables: {
    T01_Client: Client[];
    T02_Ministry: Ministry[];
    T03_Program_Area: ProgramArea[];
    T04_CSM: CsmPerson[];
    T05_CSM_Allocation: CsmAllocation[];
    T06_Contract: Contract[];
    T07_Client_Revenue: RevenueRow[];
    T08_Platform: Platform[];
    T09_Deployment: Deployment[];
    T10_Capability_Domain: CapabilityDomain[];
    T11_Capability_Catalogue: Capability[];
    T12_Capability_Platform_Support: Record<string, unknown>[];
    T13_Client_Capability: ClientCapability[];
    T14_Metric_Catalogue: Metric[];
    T15_Metric_Platform_Source: MetricPlatformSource[];
    T16_Operational_KPI_Fact: MetricFact[];
    T17_Engagement: Engagement[];
    T18_Business_Outcome: Outcome[];
    T19_Outcome_KPI: OutcomeKpi[];
    T20_Action: ActionRow[];
    Outcome_Action_Link?: OutcomeActionLink[];
    T21_Insight_Context: Insight[];
    T22_ETL_Load_Log: Record<string, unknown>[];
    T23_Client_Source_Map: Record<string, unknown>[];
  };
  derived: {
    deploymentMaturity: DeploymentMaturity[];
  };
};
