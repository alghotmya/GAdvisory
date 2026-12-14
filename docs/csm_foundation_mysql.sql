-- =============================================================================
-- CSM Intelligence — curated foundation schema (MySQL 8+)
-- One database · three lenses · Client_ID is the master join key
-- =============================================================================
-- Usage:
--   mysql -u root -p < docs/csm_foundation_mysql.sql
-- Or:
--   SOURCE /path/to/csm_foundation_mysql.sql;
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS csm_intelligence
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE csm_intelligence;

-- Drop in reverse dependency order (safe re-run)
DROP TABLE IF EXISTS Outcome_Action_Link;
DROP TABLE IF EXISTS T21_Insight_Context;
DROP TABLE IF EXISTS T20_Action;
DROP TABLE IF EXISTS T19_Outcome_KPI;
DROP TABLE IF EXISTS T18_Business_Outcome;
DROP TABLE IF EXISTS T17_Engagement;
DROP TABLE IF EXISTS T16_Operational_KPI_Fact;
DROP TABLE IF EXISTS T15_Metric_Platform_Source;
DROP TABLE IF EXISTS T13_Client_Capability;
DROP TABLE IF EXISTS T12_Capability_Platform_Support;
DROP TABLE IF EXISTS T11_Capability_Catalogue;
DROP TABLE IF EXISTS T10_Capability_Domain;
DROP TABLE IF EXISTS T09_Deployment;
DROP TABLE IF EXISTS T07_Client_Revenue;
DROP TABLE IF EXISTS T06_Contract;
DROP TABLE IF EXISTS T05_CSM_Allocation;
DROP TABLE IF EXISTS T03_Program_Area;
DROP TABLE IF EXISTS T02_Ministry;
DROP TABLE IF EXISTS T23_Client_Source_Map;
DROP TABLE IF EXISTS T14_Metric_Catalogue;
DROP TABLE IF EXISTS T08_Platform;
DROP TABLE IF EXISTS T04_CSM;
DROP TABLE IF EXISTS T01_Client;
DROP TABLE IF EXISTS T22_ETL_Load_Log;

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- Governance (create early so facts can FK to Extract_ID)
-- -----------------------------------------------------------------------------

CREATE TABLE T22_ETL_Load_Log (
  Extract_ID      VARCHAR(64)  NOT NULL,
  Source_System   VARCHAR(64)  NULL,
  Loaded_At       DATETIME     NULL,
  Row_Count       INT          NULL,
  Load_Status     VARCHAR(32)  NULL,
  Notes           TEXT         NULL,
  PRIMARY KEY (Extract_ID)
) ENGINE=InnoDB COMMENT='Extract/load lineage for financial and ops facts';

-- -----------------------------------------------------------------------------
-- Shared masters
-- -----------------------------------------------------------------------------

CREATE TABLE T01_Client (
  Client_ID                 VARCHAR(32)  NOT NULL,
  Client_Name               VARCHAR(255) NOT NULL,
  Client_Type               VARCHAR(64)  NULL,
  Uses_Ministry_Hierarchy   CHAR(1)      NOT NULL DEFAULT 'N'
                            COMMENT 'Y = GoO-style hierarchy; N = flat client',
  Segment                   VARCHAR(64)  NULL,
  Industry                  VARCHAR(128) NULL,
  Region                    VARCHAR(128) NULL,
  Account_Owner             VARCHAR(128) NULL,
  CSM_Coverage_Status       VARCHAR(64)  NULL,
  Client_Status             VARCHAR(64)  NULL,
  Salesforce_Account_ID     VARCHAR(64)  NULL,
  Client_Since              DATE         NULL,
  Contact_Who               TEXT         NULL,
  Contact_Details           TEXT         NULL,
  Reference_Notes           TEXT         NULL,
  PRIMARY KEY (Client_ID),
  UNIQUE KEY uq_t01_sf_account (Salesforce_Account_ID)
) ENGINE=InnoDB COMMENT='Master customer — all lenses join on Client_ID';

CREATE TABLE T02_Ministry (
  Ministry_ID          VARCHAR(32)  NOT NULL,
  Client_ID            VARCHAR(32)  NOT NULL,
  Ministry_Name        VARCHAR(255) NOT NULL,
  Ministry_Short_Name  VARCHAR(64)  NULL,
  Ministry_Status      VARCHAR(64)  NULL,
  PRIMARY KEY (Ministry_ID),
  KEY ix_t02_client (Client_ID),
  CONSTRAINT fk_t02_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Optional ministry under hierarchical client';

CREATE TABLE T03_Program_Area (
  Program_Area_ID      VARCHAR(32)  NOT NULL,
  Ministry_ID          VARCHAR(32)  NOT NULL,
  Client_ID            VARCHAR(32)  NOT NULL,
  Program_Area_Name    VARCHAR(255) NOT NULL,
  Program_Short_Name   VARCHAR(64)  NULL,
  LOB_Code             VARCHAR(64)  NULL,
  Program_Area_Status  VARCHAR(64)  NULL,
  PRIMARY KEY (Program_Area_ID),
  KEY ix_t03_ministry (Ministry_ID),
  KEY ix_t03_client (Client_ID),
  CONSTRAINT fk_t03_ministry
    FOREIGN KEY (Ministry_ID) REFERENCES T02_Ministry (Ministry_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t03_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Program area / LOB — independent Client 360 profile when used';

CREATE TABLE T04_CSM (
  CSM_ID                 VARCHAR(32)  NOT NULL,
  CSM_Name               VARCHAR(128) NOT NULL,
  CSM_Role               VARCHAR(64)  NULL,
  CSM_Team               VARCHAR(64)  NULL,
  Monthly_Capacity_Days  DECIMAL(8,2) NULL,
  CSM_Status             VARCHAR(64)  NULL,
  PRIMARY KEY (CSM_ID)
) ENGINE=InnoDB COMMENT='CSM person master';

CREATE TABLE T23_Client_Source_Map (
  Client_ID           VARCHAR(32)  NOT NULL,
  Source_System       VARCHAR(64)  NOT NULL,
  Source_Natural_Key  VARCHAR(128) NULL,
  Notes               TEXT         NULL,
  PRIMARY KEY (Client_ID, Source_System),
  CONSTRAINT fk_t23_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Which raw systems feed each client';

-- -----------------------------------------------------------------------------
-- Financial
-- -----------------------------------------------------------------------------

CREATE TABLE T05_CSM_Allocation (
  Allocation_ID              VARCHAR(32)  NOT NULL,
  Client_ID                  VARCHAR(32)  NOT NULL,
  Program_Area_ID            VARCHAR(32)  NULL COMMENT 'Nullable — required only when scoped to a PA',
  CSM_ID                     VARCHAR(32)  NOT NULL,
  Allocation_Start           DATE         NOT NULL,
  Allocation_End             DATE         NULL,
  Allocated_Days_Per_Month   DECIMAL(8,2) NULL,
  Allocation_Type            VARCHAR(64)  NULL,
  Allocation_Status          VARCHAR(64)  NULL,
  Notes                      TEXT         NULL,
  PRIMARY KEY (Allocation_ID),
  KEY ix_t05_client (Client_ID),
  KEY ix_t05_csm (CSM_ID),
  KEY ix_t05_program (Program_Area_ID),
  CONSTRAINT fk_t05_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t05_csm
    FOREIGN KEY (CSM_ID) REFERENCES T04_CSM (CSM_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t05_program
    FOREIGN KEY (Program_Area_ID) REFERENCES T03_Program_Area (Program_Area_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='CSM days allocated to client / optional program';

CREATE TABLE T06_Contract (
  Contract_ID                   VARCHAR(32)     NOT NULL,
  Client_ID                     VARCHAR(32)     NOT NULL,
  Product_Service               VARCHAR(255)    NULL,
  Contract_Start                DATE            NULL,
  Contract_End                  DATE            NULL,
  Renewal_Date                  DATE            NULL,
  Annual_Contract_Value_CAD     DECIMAL(14,2)   NULL,
  CSM_Commitment                VARCHAR(128)    NULL,
  CSM_Committed_Days_Per_Month  DECIMAL(8,2)    NULL,
  Contract_Status               VARCHAR(64)     NULL,
  Salesforce_Opportunity_ID     VARCHAR(64)     NULL,
  PRIMARY KEY (Contract_ID),
  KEY ix_t06_client (Client_ID),
  KEY ix_t06_renewal (Renewal_Date),
  CONSTRAINT fk_t06_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Commercial contract and CSM commitment';

CREATE TABLE T07_Client_Revenue (
  Revenue_ID            VARCHAR(32)     NOT NULL,
  Client_ID             VARCHAR(32)     NOT NULL,
  Period_Start          DATE            NOT NULL COMMENT 'Month start',
  Revenue_Category      VARCHAR(64)     NULL,
  Actual_Revenue_CAD    DECIMAL(14,2)   NULL,
  Expected_Revenue_CAD  DECIMAL(14,2)   NULL,
  Revenue_Status        VARCHAR(64)     NULL,
  Source_System         VARCHAR(64)     NULL,
  Extract_ID            VARCHAR(64)     NULL,
  PRIMARY KEY (Revenue_ID),
  KEY ix_t07_client_period (Client_ID, Period_Start),
  CONSTRAINT fk_t07_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t07_extract
    FOREIGN KEY (Extract_ID) REFERENCES T22_ETL_Load_Log (Extract_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Monthly actual vs expected revenue';

-- -----------------------------------------------------------------------------
-- Operations
-- -----------------------------------------------------------------------------

CREATE TABLE T08_Platform (
  Platform_ID     VARCHAR(32)  NOT NULL COMMENT 'NICE | AMZ | GEN',
  Platform_Name   VARCHAR(128) NOT NULL,
  Vendor          VARCHAR(128) NULL,
  Platform_Type   VARCHAR(64)  NULL,
  Is_Benchmark    CHAR(1)      NULL DEFAULT 'N',
  Notes           TEXT         NULL,
  PRIMARY KEY (Platform_ID)
) ENGINE=InnoDB COMMENT='Platform catalogue (NICE, Genesys, Amazon Connect)';

CREATE TABLE T09_Deployment (
  Deployment_ID        VARCHAR(32)  NOT NULL,
  Client_ID            VARCHAR(32)  NOT NULL,
  Platform_ID          VARCHAR(32)  NOT NULL,
  Program_Area_ID      VARCHAR(32)  NULL,
  Deployment_Name      VARCHAR(255) NULL,
  Platform_Variant     VARCHAR(64)  NULL COMMENT 'e.g. EPCR for GoO Connect',
  Environment          VARCHAR(64)  NULL,
  Instance_Tenant_ID   VARCHAR(128) NULL,
  Go_Live_Date         DATE         NULL,
  Deployment_Status    VARCHAR(64)  NULL,
  WFM_Enabled          CHAR(1)      NULL,
  QM_Enabled           CHAR(1)      NULL,
  Deployment_Key       VARCHAR(128) NULL,
  PRIMARY KEY (Deployment_ID),
  KEY ix_t09_client (Client_ID),
  KEY ix_t09_platform (Platform_ID),
  KEY ix_t09_program (Program_Area_ID),
  CONSTRAINT fk_t09_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t09_platform
    FOREIGN KEY (Platform_ID) REFERENCES T08_Platform (Platform_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t09_program
    FOREIGN KEY (Program_Area_ID) REFERENCES T03_Program_Area (Program_Area_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Live platform instance for a client';

CREATE TABLE T10_Capability_Domain (
  Domain_ID           VARCHAR(32)  NOT NULL,
  Domain_Name         VARCHAR(128) NOT NULL,
  Architecture_Layer  VARCHAR(64)  NULL,
  Sort_Order          INT          NULL,
  Feature_Count       INT          NULL,
  PRIMARY KEY (Domain_ID)
) ENGINE=InnoDB COMMENT='Capability domain grouping';

CREATE TABLE T11_Capability_Catalogue (
  Capability_ID       VARCHAR(32)  NOT NULL,
  Domain_ID           VARCHAR(32)  NOT NULL,
  Feature_Name        VARCHAR(255) NOT NULL,
  Description         TEXT         NULL,
  Platform_Component  VARCHAR(128) NULL,
  Capability_Tier     VARCHAR(64)  NULL,
  Maturity_Weight     DECIMAL(8,4) NULL,
  Benchmark_Source    VARCHAR(128) NULL,
  Validation_Status   VARCHAR(64)  NULL,
  PRIMARY KEY (Capability_ID),
  KEY ix_t11_domain (Domain_ID),
  CONSTRAINT fk_t11_domain
    FOREIGN KEY (Domain_ID) REFERENCES T10_Capability_Domain (Domain_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Canonical capability / feature catalogue';

CREATE TABLE T12_Capability_Platform_Support (
  Capability_ID   VARCHAR(32)  NOT NULL,
  Platform_ID     VARCHAR(32)  NOT NULL,
  Support_Level   VARCHAR(64)  NULL COMMENT 'Native | Partial | Via add-on | N/A',
  Notes           TEXT         NULL,
  PRIMARY KEY (Capability_ID, Platform_ID),
  CONSTRAINT fk_t12_capability
    FOREIGN KEY (Capability_ID) REFERENCES T11_Capability_Catalogue (Capability_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_t12_platform
    FOREIGN KEY (Platform_ID) REFERENCES T08_Platform (Platform_ID)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Capability support by platform';

CREATE TABLE T13_Client_Capability (
  Deployment_Capability_ID  VARCHAR(32)  NOT NULL,
  Client_ID                 VARCHAR(32)  NOT NULL,
  Deployment_ID             VARCHAR(32)  NOT NULL,
  Capability_ID             VARCHAR(32)  NOT NULL,
  Entitled                  CHAR(1)      NULL,
  Activated                 CHAR(1)      NULL,
  Adoption_Status           VARCHAR(64)  NULL,
  Assessment_Date           DATE         NULL,
  Evidence_Source           VARCHAR(128) NULL,
  Domain_ID                 VARCHAR(32)  NULL,
  Maturity_Weight           DECIMAL(8,4) NULL,
  Adoption_Score            DECIMAL(8,4) NULL,
  Weighted_Score            DECIMAL(12,4) NULL,
  Weighted_Max              DECIMAL(12,4) NULL,
  PRIMARY KEY (Deployment_Capability_ID),
  UNIQUE KEY uq_t13_dep_cap (Deployment_ID, Capability_ID),
  KEY ix_t13_client (Client_ID),
  CONSTRAINT fk_t13_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t13_deployment
    FOREIGN KEY (Deployment_ID) REFERENCES T09_Deployment (Deployment_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_t13_capability
    FOREIGN KEY (Capability_ID) REFERENCES T11_Capability_Catalogue (Capability_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Per-deployment capability assessment';

CREATE TABLE T14_Metric_Catalogue (
  Metric_ID                     VARCHAR(32)  NOT NULL COMMENT 'e.g. MET-015',
  Operational_Domain            VARCHAR(128) NULL,
  Metric_Name                   VARCHAR(255) NOT NULL,
  Business_Definition           TEXT         NOT NULL,
  What_It_Measures              TEXT         NULL,
  Unit                          VARCHAR(64)  NULL,
  Calculation_Logic             TEXT         NULL,
  Aggregation_Method            VARCHAR(128) NULL COMMENT 'Prefer weighted ratio',
  Availability_Classification   VARCHAR(64)  NULL,
  Polarity                      VARCHAR(64)  NULL COMMENT 'Higher / Lower / Context-dependent',
  Comparability_Notes           TEXT         NULL,
  In_MVP                        CHAR(1)      NULL DEFAULT 'N',
  PRIMARY KEY (Metric_ID)
) ENGINE=InnoDB COMMENT='Canonical operational KPI dictionary — one row per business metric';

CREATE TABLE T15_Metric_Platform_Source (
  Metric_ID            VARCHAR(32)  NOT NULL,
  Platform_ID          VARCHAR(32)  NOT NULL,
  Source_Metric_Name   VARCHAR(255) NULL COMMENT 'As named in raw/OOTB extract',
  Source_Field_Code    VARCHAR(128) NULL,
  OOTB_Report_Location TEXT         NULL,
  Unit_As_Source       VARCHAR(64)  NULL,
  Transform_Notes      TEXT         NULL,
  Validation_Status    VARCHAR(64)  NULL,
  PRIMARY KEY (Metric_ID, Platform_ID),
  CONSTRAINT fk_t15_metric
    FOREIGN KEY (Metric_ID) REFERENCES T14_Metric_Catalogue (Metric_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_t15_platform
    FOREIGN KEY (Platform_ID) REFERENCES T08_Platform (Platform_ID)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Maps NICE/Genesys/Connect raw names to one Metric_ID';

CREATE TABLE T16_Operational_KPI_Fact (
  Fact_ID             VARCHAR(64)     NOT NULL,
  Client_ID           VARCHAR(32)     NOT NULL,
  Deployment_ID       VARCHAR(32)     NOT NULL,
  Metric_ID           VARCHAR(32)     NOT NULL,
  Period_Start        DATE            NOT NULL COMMENT 'Month start for MVP',
  Reporting_Grain     VARCHAR(32)     NULL COMMENT 'Month | Day | Interval',
  Channel             VARCHAR(64)     NULL,
  Numerator           DECIMAL(18,4)   NULL,
  Denominator         DECIMAL(18,4)   NULL,
  Metric_Value        DECIMAL(18,6)   NULL COMMENT 'Do not average across rows in BI',
  Data_Status         VARCHAR(64)     NULL,
  Source_Platform_ID  VARCHAR(32)     NULL,
  Extract_ID          VARCHAR(64)     NULL,
  PRIMARY KEY (Fact_ID),
  KEY ix_t16_client_metric_period (Client_ID, Metric_ID, Period_Start),
  KEY ix_t16_deployment_period (Deployment_ID, Period_Start),
  CONSTRAINT fk_t16_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t16_deployment
    FOREIGN KEY (Deployment_ID) REFERENCES T09_Deployment (Deployment_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t16_metric
    FOREIGN KEY (Metric_ID) REFERENCES T14_Metric_Catalogue (Metric_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t16_platform
    FOREIGN KEY (Source_Platform_ID) REFERENCES T08_Platform (Platform_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t16_extract
    FOREIGN KEY (Extract_ID) REFERENCES T22_ETL_Load_Log (Extract_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Cleaned operational KPI facts';

-- -----------------------------------------------------------------------------
-- Outcomes
-- -----------------------------------------------------------------------------

CREATE TABLE T17_Engagement (
  Engagement_ID          VARCHAR(32)  NOT NULL,
  Client_ID              VARCHAR(32)  NOT NULL,
  Program_Area_ID        VARCHAR(32)  NULL,
  Engagement_Date        DATE         NOT NULL,
  Engagement_Type        VARCHAR(64)  NULL,
  CSM_ID                 VARCHAR(32)  NULL,
  Customer_Participants  TEXT         NULL,
  Customer_Priorities    TEXT         NULL,
  Key_Observations       TEXT         NULL,
  Decisions_Agreed       TEXT         NULL,
  Next_Review_Date       DATE         NULL,
  PRIMARY KEY (Engagement_ID),
  KEY ix_t17_client (Client_ID),
  KEY ix_t17_csm (CSM_ID),
  CONSTRAINT fk_t17_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t17_program
    FOREIGN KEY (Program_Area_ID) REFERENCES T03_Program_Area (Program_Area_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t17_csm
    FOREIGN KEY (CSM_ID) REFERENCES T04_CSM (CSM_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='CSM engagement / conversation record';

CREATE TABLE T18_Business_Outcome (
  Outcome_ID               VARCHAR(32)     NOT NULL,
  Client_ID                VARCHAR(32)     NOT NULL,
  Program_Area_ID          VARCHAR(32)     NULL,
  Engagement_ID            VARCHAR(32)     NULL,
  Outcome_Name             VARCHAR(255)    NOT NULL,
  Outcome_Description      TEXT            NULL,
  Strategic_Priority       VARCHAR(64)     NULL,
  Customer_Sponsor_Role    VARCHAR(128)    NULL,
  CSM_ID                   VARCHAR(32)     NULL,
  Agreed_Date              DATE            NULL,
  Target_Date              DATE            NULL,
  Outcome_Status           VARCHAR(64)     NULL,
  Est_Financial_Value_CAD  DECIMAL(14,2)   NULL,
  Value_Type               VARCHAR(64)     NULL,
  Customer_Validated       CHAR(1)         NULL,
  Outcome_Key              VARCHAR(64)     NULL,
  Raised_By                VARCHAR(128)    NULL,
  Raised_Date              DATE            NULL,
  Measuring                TEXT            NULL,
  Last_Updated             DATETIME        NULL,
  PRIMARY KEY (Outcome_ID),
  KEY ix_t18_client (Client_ID),
  KEY ix_t18_status (Outcome_Status),
  CONSTRAINT fk_t18_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t18_program
    FOREIGN KEY (Program_Area_ID) REFERENCES T03_Program_Area (Program_Area_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t18_engagement
    FOREIGN KEY (Engagement_ID) REFERENCES T17_Engagement (Engagement_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t18_csm
    FOREIGN KEY (CSM_ID) REFERENCES T04_CSM (CSM_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Agreed business outcomes';

CREATE TABLE T19_Outcome_KPI (
  Outcome_KPI_ID    VARCHAR(32)     NOT NULL,
  Outcome_ID        VARCHAR(32)     NOT NULL,
  Client_ID         VARCHAR(32)     NOT NULL,
  Deployment_ID     VARCHAR(32)     NULL,
  Metric_ID         VARCHAR(32)     NOT NULL,
  KPI_Role          VARCHAR(64)     NULL,
  Desired_Direction VARCHAR(32)     NULL COMMENT 'Up | Down | Hold',
  Baseline_Value    DECIMAL(18,6)   NULL,
  Baseline_Period   VARCHAR(32)     NULL,
  Target_Value      DECIMAL(18,6)   NULL,
  Target_Period     VARCHAR(32)     NULL,
  Tolerance_Pct     DECIMAL(8,4)    NULL,
  Current_Value     DECIMAL(18,6)   NULL,
  Progress_Pct      DECIMAL(8,4)    NULL,
  Status_Flag       VARCHAR(64)     NULL,
  PRIMARY KEY (Outcome_KPI_ID),
  KEY ix_t19_outcome (Outcome_ID),
  KEY ix_t19_metric (Metric_ID),
  CONSTRAINT fk_t19_outcome
    FOREIGN KEY (Outcome_ID) REFERENCES T18_Business_Outcome (Outcome_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_t19_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t19_deployment
    FOREIGN KEY (Deployment_ID) REFERENCES T09_Deployment (Deployment_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t19_metric
    FOREIGN KEY (Metric_ID) REFERENCES T14_Metric_Catalogue (Metric_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bridge: outcome evidence against canonical Metric_ID';

CREATE TABLE T20_Action (
  Action_ID              VARCHAR(32)  NOT NULL,
  Outcome_ID             VARCHAR(32)  NULL COMMENT 'Primary/legacy link; M:N via Outcome_Action_Link',
  Client_ID              VARCHAR(32)  NOT NULL,
  Program_Area_ID        VARCHAR(32)  NULL,
  Origin_Engagement_ID   VARCHAR(32)  NULL,
  Action_Description     TEXT         NOT NULL,
  Action_Type            VARCHAR(64)  NULL,
  Related_Capability_ID  VARCHAR(32)  NULL,
  Action_Owner           VARCHAR(128) NULL,
  Owner_Type             VARCHAR(64)  NULL,
  Priority               VARCHAR(32)  NULL,
  Due_Date               DATE         NULL,
  Action_Status          VARCHAR(64)  NULL,
  Completion_Date        DATE         NULL,
  Evidence_Notes         TEXT         NULL,
  Raised_By              VARCHAR(128) NULL,
  Raised_Date            DATE         NULL,
  Measuring              TEXT         NULL,
  Last_Updated           DATETIME     NULL,
  PRIMARY KEY (Action_ID),
  KEY ix_t20_client (Client_ID),
  KEY ix_t20_status (Action_Status),
  CONSTRAINT fk_t20_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t20_outcome
    FOREIGN KEY (Outcome_ID) REFERENCES T18_Business_Outcome (Outcome_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t20_program
    FOREIGN KEY (Program_Area_ID) REFERENCES T03_Program_Area (Program_Area_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t20_engagement
    FOREIGN KEY (Origin_Engagement_ID) REFERENCES T17_Engagement (Engagement_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t20_capability
    FOREIGN KEY (Related_Capability_ID) REFERENCES T11_Capability_Catalogue (Capability_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Actions that deliver outcomes';

CREATE TABLE Outcome_Action_Link (
  Link_ID       VARCHAR(32)  NOT NULL,
  Client_ID     VARCHAR(32)  NOT NULL,
  Outcome_ID    VARCHAR(32)  NOT NULL,
  Action_ID     VARCHAR(32)  NOT NULL,
  Contribution  VARCHAR(64)  NULL COMMENT 'Primary | Supporting',
  PRIMARY KEY (Link_ID),
  UNIQUE KEY uq_outcome_action (Outcome_ID, Action_ID),
  CONSTRAINT fk_oal_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_oal_outcome
    FOREIGN KEY (Outcome_ID) REFERENCES T18_Business_Outcome (Outcome_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_oal_action
    FOREIGN KEY (Action_ID) REFERENCES T20_Action (Action_ID)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Many-to-many outcomes ↔ actions';

CREATE TABLE T21_Insight_Context (
  Insight_ID            VARCHAR(32)  NOT NULL,
  Client_ID             VARCHAR(32)  NOT NULL,
  Deployment_ID         VARCHAR(32)  NULL,
  Metric_ID             VARCHAR(32)  NOT NULL,
  Observation_Start     DATE         NULL,
  Observation_End       DATE         NULL,
  Observed_Change       TEXT         NULL,
  Interpretation        TEXT         NULL,
  Context_Explanation   TEXT         NULL,
  Linked_Outcome_ID     VARCHAR(32)  NULL,
  Linked_Engagement_ID  VARCHAR(32)  NULL,
  Financial_Link        TEXT         NULL,
  Recorded_By_CSM_ID    VARCHAR(32)  NULL,
  Recorded_Date         DATE         NULL,
  Review_Date           DATE         NULL,
  Insight_Key           VARCHAR(64)  NULL,
  PRIMARY KEY (Insight_ID),
  KEY ix_t21_client_metric (Client_ID, Metric_ID),
  CONSTRAINT fk_t21_client
    FOREIGN KEY (Client_ID) REFERENCES T01_Client (Client_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t21_deployment
    FOREIGN KEY (Deployment_ID) REFERENCES T09_Deployment (Deployment_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t21_metric
    FOREIGN KEY (Metric_ID) REFERENCES T14_Metric_Catalogue (Metric_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_t21_outcome
    FOREIGN KEY (Linked_Outcome_ID) REFERENCES T18_Business_Outcome (Outcome_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t21_engagement
    FOREIGN KEY (Linked_Engagement_ID) REFERENCES T17_Engagement (Engagement_ID)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_t21_csm
    FOREIGN KEY (Recorded_By_CSM_ID) REFERENCES T04_CSM (CSM_ID)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Why a metric move is good or bad for this client';

-- =============================================================================
-- End of schema
-- =============================================================================
