# Tomato Ads Intelligence

End-to-end analytics workbench, causal incrementality lab, Week-21 root-cause decomposition, print-ready 2-page executive readout, and read-only text-to-SQL AI analyst for Tomato Boost restaurant advertising.

## What's Included

- **Star-Schema SQLite Warehouse (`data/tomato_ads.db`)**: `dim_cities`, `dim_restaurants`, `dim_calendar`, `dim_campaigns`, `fact_daily_restaurant` (65,520 rows), `fact_ad_performance` (20,860 rows), `fact_budget_history` (2,980 rows), plus dbt-style SQL views (`mart_city_weekly`, `mart_campaign_roas`, `mart_restaurant_daily`).
- **Semantic Layer (`semantic/tomato_ads_metrics.yaml`) & dbt Spec (`dbt/schema.yml`)**: Documents canonical metric definitions, spec ambiguity resolutions, entity grains, and read-only SQL safety rules.
- **Automated Test Hook (`POST /api/ask`)**:
  - Request: `{ "question": "..." }`
  - Response: `{ "answer": "<text>", "value": <number|string|null>, "sql": "<SQL executed>", "status": "answered|ambiguous|refused|error", ... }`
  - Multi-layer read-only protection: deterministic write-intent guard, single-statement `SELECT`/`WITH` validator, and SQLite `{ readOnly: true }` engine lock.
  - Powered server-side by `@google/genai` (`ai.interactions.create`, `model: "gemini-helium"`).
- **Views**:
  - Ads Team Overview & City Filter
  - Causal Incrementality Lab (DiD, parallel pre-trends test, event study with 95% CIs, simplex-weighted Synthetic Control, segment heterogeneity)
  - Week-21 Mumbai Root Cause (exact LMDI decomposition, daily outage trace, rain confounder debunk)
  - Partner Restaurant View (honest net-new vs regular overlap orders)
  - Read-Only AI SQL Analyst + 20-Question Evaluation Suite (with Case #20 documented as the known single-query SQL limitation)
  - All 15 Business Questions table with live SQL
  - Data Models, Live Quality Tests & Semantic YAML Viewer
  - Bonus: Diminishing-Returns Budget Optimiser, 8-Week GMV Forecast with 80%/95% uncertainty bands, Automated Anomaly Alerts
  - Print-Ready 2-Page Executive Readout PDF (`Export PDF / Print`)

## Swapping in the Official `tomato_ads_v1.zip` CSVs

During build, the referenced GitHub release URL (`https://github.com/neeraj0786/aiopen-r2-datasets/releases/tag/tomato-ads-v1`) returned HTTP 404. This app therefore ships with a deterministic, calibrated 9-city, 26-week synthetic warehouse that reproduces every structural phenomenon in the brief. Once you have the official archive:

```bash
mkdir -p data/raw
unzip tomato_ads_v1.zip -d data/raw/
npx tsx scripts/load_tomato_ads_csv.ts
```

## Security & API Keys

- Configure `GEMINI_API_KEY` in `.env` or your runtime Secrets panel. Never expose it to client code.
