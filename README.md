# CSM Intelligence Dashboard

React prototype of the Enterprise CSM Intelligence dashboard. It matures the earlier EP Navigator / GoO advisory app into a three-layer CSM control tower that your internal team can replicate in Power BI and an internal database.

## Layers

1. **Financial** — Salesforce actual vs expected revenue, contracts, CSM allocation and commitment  
2. **Operational** — Platform-agnostic KPIs and EPCR benchmark capability maturity from NICE / Genesys / Amazon Connect  
3. **CSM outcome** — Engagements, outcomes, linked KPIs, actions, and insight context

## Run locally

```bash
npm install
npm run extract:csm   # regenerates src/csm/data/csmSeed.json from data/*.xlsx
npm run dev
```

Open the Design page (`/design`) for the entity map, challenges to the Claude pack, measure definitions, and Power BI replication checklist.

## Source artefacts

- `data/CSM_Dashboard_Data_Model_MVP.xlsx` — table-per-tab mock model  
- `data/Enterprise_CSM_Intelligence_Solution_Design.txt` — extracted text from the solution design Word doc  

Legacy EP Navigator screens remain under `/legacy`.
