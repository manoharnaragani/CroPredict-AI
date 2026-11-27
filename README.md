# CroPredict AI — Agriculture Decision Support System

**CroPredict AI** is a full-stack TypeScript, React, Vite, and Express/Vercel agriculture decision support system built for Indian farmers and agronomists. It combines live Open-Meteo weather forecasts, all-India 36 State/UT historical APY & LGD datasets, interactive agricultural insights, ICAR Soil Health Card (SHC) NPK & stoichiometric fertilizer calculators, regional State Agricultural University (SAU) crop & fertilizer recommendations, and calibrated **CNN-BiGRU + PSO-NSPSO** crop yield prediction, foliar disease diagnosis, and multi-objective Pareto optimization.

Repository: [https://github.com/manoharnaragani/CroPredict-AI](https://github.com/manoharnaragani/CroPredict-AI)

---

## 1. Key Features

1. **Overview Dashboard** ([`OverviewSection.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/OverviewSection.tsx)): Quick summary of live local weather, GPS detection, historical yield metrics, and fast navigation across farm tools.
2. **Weather Forecast & Risk** ([`WeatherTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/WeatherTab.tsx)): Live Open-Meteo 24-hour temperature and rain-probability forecasts with browser GPS geolocation, reverse geocoding, village/mandi search, and Indian farm-belt presets.
3. **Historical Yield & Area Analytics** ([`HistoricalYieldTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/HistoricalYieldTab.tsx)): Official Ministry of Agriculture (APY) and Karnataka DES records across all **36 States and Union Territories**, custom CSV upload/export, and 4-tier LGD hierarchy browsing ([`LgdSelector.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/LgdSelector.tsx)).
4. **Agricultural Insights** ([`AgriculturalInsightsTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/AgriculturalInsightsTab.tsx)): Interactive Crop, State/UT, District, and Reporting Year slicers powering KPI tiles, state/district production bars, crop-wise yield comparison, year-wise production trends, and actual vs. predicted yield charts.
5. **Yield Prediction** ([`CropYieldPredictionTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/CropYieldPredictionTab.tsx)): Calibrated **CNN-BiGRU + PSO-NSPSO** yield prediction reporting **t/ha**, **kg/ha**, confidence intervals, total farm production (`t/ha × acres × 0.404686`), and statutory 54-acre Land Ceiling advisory notes.
6. **Crop Disease Detection** ([`DiseaseDetectionTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/DiseaseDetectionTab.tsx)): Browser-side RGBA pixel biomarker extraction (ExG, chlorophyll ratio, necrosis/chlorosis area, GLCM contrast, lesion eccentricity, water-soaked margins), non-leaf image rejection, dynamic confidence scoring, and ICAR treatment guidance.
7. **Soil Health & Fertilizer Calculator** ([`SoilHealthTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/SoilHealthTab.tsx)): Soil Health Card (SHC) pH & NPK status evaluation identifying both deficits and excesses, plus a dynamic crop-specific stoichiometric Urea / DAP / MOP dosage and bag calculator.
8. **Crop & Regional Fertilizer Recommendations** ([`RecommendationsTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/RecommendationsTab.tsx)): Suitability scoring and SAU-calibrated fertilizer schedules (PAU Ludhiana, UAS Bangalore, MPKV Rahuri, ANGRAU) with rain-delay advisories.
9. **Smart Optimization** ([`SmartOptimizationTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/SmartOptimizationTab.tsx)): **PSO-NSPSO Multi-Objective Feature Selection** explorer comparing Before vs. After Pareto selection across Yield Regressor (`12 / 24` features retained) and Foliar Disease Classifier (`8 / 32` features retained), Pareto trade-off frontier, pruned redundant channels, interactive exclude/restore controls, and Pareto JSON export.
10. **Multilingual & Theme Support** ([`i18n.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/i18n.ts), [`theme.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/theme.ts)): English plus all **22 Eighth Schedule Indian languages**, and Light / Dark / System theme persistence.

---

## 2. Complete Project Folder Structure

```text
CroPredict-AI/
├── .env.example                                   # Optional environment variable template
├── .github/
│   └── workflows/
│       └── deploy.yml                             # GitHub Actions CI: unit tests, Vite build, API checks
├── .gitignore
├── index.html                                     # HTML entry point and OpenGraph metadata
├── metadata.json                                  # Applet metadata & permissions
├── package.json                                   # Dependencies & npm scripts
├── README.md                                      # Project documentation
├── server.ts                                      # Express + Vite dev/prod server on port 3000
├── tsconfig.json                                  # TypeScript configuration
├── vercel.json                                    # Vercel serverless & SPA rewrite rules
├── vite.config.ts                                 # Vite + React + Tailwind v4 configuration
├── api/                                           # Vercel Serverless Function entrypoints
│   ├── _types.ts                                  # Minimal request/response types for Vercel functions
│   ├── index.ts                                   # Catch-all /api/* serverless router
│   ├── smart-optimization.ts                      # GET /api/smart-optimization handler
│   ├── detect/
│   │   └── disease.ts                             # GET/POST /api/detect/disease handler
│   ├── models/
│   │   └── status.ts                              # GET /api/models/status handler
│   └── predict/
│       └── yield.ts                               # GET/POST /api/predict/yield handler
├── scripts/
│   └── verify_deployment.sh                       # Curl-based verification for deployed/local APIs
└── src/
    ├── App.tsx                                    # Root application state, routing & layout shell
    ├── index.css                                  # Tailwind CSS v4 global stylesheet
    ├── main.tsx                                   # React 19 entry point
    ├── components/
    │   ├── AgriculturalInsightsTab.tsx            # Interactive dataset KPIs, slicers & 4 charts
    │   ├── CompactHeader.tsx                      # Header with title, weather chip, theme & language menus
    │   ├── CropYieldPredictionTab.tsx             # Yield prediction form & results view
    │   ├── DiseaseDetectionTab.tsx                # Leaf photo upload, presets & biomarker diagnosis UI
    │   ├── HistoricalYieldTab.tsx                 # CSV import/export, LGD browser & coverage audit
    │   ├── LgdSelector.tsx                        # 4-tier LGD State/District/Subdistrict/Village selector
    │   ├── ModelEndpointModal.tsx                 # Endpoint URL settings & live connection tester
    │   ├── OverviewSection.tsx                    # Home summary dashboard & weather/yield cards
    │   ├── PipelineArchitectureModal.tsx          # Pipeline specification modal component
    │   ├── RecommendationsTab.tsx                 # Crop suitability & regional SAU fertilizer planner
    │   ├── Sidebar.tsx                            # Responsive navigation sidebar
    │   ├── SmartOptimizationTab.tsx               # PSO-NSPSO feature selection & Pareto explorer
    │   ├── SoilHealthTab.tsx                      # SHC N-P-K evaluation & Urea/DAP/MOP calculator
    │   └── WeatherTab.tsx                         # Open-Meteo 24h forecast & location search
    ├── data/
    │   ├── lgdData.ts                             # All 36 States/UTs LGD master hierarchy
    │   └── sampleYieldData.ts                     # Official APY / DES Karnataka CSV & coverage report
    ├── models/                                    # Saved model weights, scalers, masks & metadata JSON
    │   ├── disease/
    │   │   ├── disease_labels.json                # 10 foliar class labels & ICAR treatment metadata
    │   │   ├── disease_model_weights.json         # Saved disease classifier weights
    │   │   ├── model_metadata.json                # Disease training counts & held-out F1/accuracy metrics
    │   │   ├── pso_disease_features.json          # 32 candidate & 8 PSO-NSPSO selected feature indices
    │   │   └── scaler_params.json                 # Feature standardization means & stds
    │   ├── optimization/
    │   │   └── smart_optimization_results.json    # Complete Yield & Disease PSO-NSPSO Pareto results
    │   └── yield/
    │       ├── model_metadata.json                # Yield dataset split & before/after MAE, RMSE, R²
    │       ├── pso_yield_features.json            # 24 candidate & 12 PSO-NSPSO selected feature indices
    │       ├── scaler_params.json                 # 24-feature standardization means & stds
    │       └── yield_model_weights.json           # Trained 1D-Conv + BiGRU + Dense/Proj weights
    ├── server/
    │   └── predictionHandlers.ts                  # Shared server inference, optimization & status handlers
    ├── types/
    │   └── index.ts                               # Core TypeScript domain & navigation interfaces
    └── utils/
        ├── csv.ts                                 # Quoted CSV parser & yearly/taluk yield aggregation
        ├── i18n.ts                                # 23-language translation dictionary & helpers
        ├── i18n.test.ts                           # Unit tests for 22 Scheduled languages & coverage
        ├── imageAnalysis.ts                       # Pixel RGBA/HSV biomarker extraction & disease rules
        ├── insights.ts                            # Pure filtering, KPI & chart aggregations for Insights
        ├── insights.test.ts                       # Unit tests for soil calculator & agricultural insights
        ├── modelInference.ts                      # Browser fallback CNN-BiGRU yield & disease inference
        ├── pipeline.ts                            # Endpoint config, API calls & automatic local fallback
        ├── pipeline.test.ts                       # End-to-end unit tests (CSV, SHC, inference, LGD)
        ├── recommendations.ts                     # Crop matching & PAU/UAS/MPKV/ANGRAU fertilizer logic
        ├── sampleLeafImages.ts                    # Bundled preset foliar & non-leaf test samples
        ├── soil.ts                                # SHC thresholds, excesses/deficits & NPK stoichiometry
        ├── theme.ts                               # Light/dark/system theme resolver & persistence
        └── weather.ts                             # Open-Meteo live forecast, search & reverse geocoding
```

---

## 3. Source Code Overview

### Frontend Source (`src/`)
- **Shell & Navigation**: [`src/App.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/App.tsx), [`src/components/Sidebar.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/Sidebar.tsx), [`src/components/CompactHeader.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/CompactHeader.tsx), and [`src/types/index.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/types/index.ts) manage hash/localStorage section state, theme/language selection, live weather loading, and shared soil/yield state.
- **Feature Views**: Modular tab components live under [`src/components/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/src/components), with pure business logic decoupled into [`src/utils/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/src/utils).
- **Client Inference & Resilience**: [`src/utils/pipeline.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/pipeline.ts) invokes `/api/predict/yield` and `/api/detect/disease` with automatic fallback to [`src/utils/modelInference.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/modelInference.ts) so predictions remain available even in static deployments.

### Backend & Serverless API (`server.ts`, `src/server/`, `api/`)
- **Express Server**: [`server.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/server.ts) exposes `/api/models/status`, `/api/smart-optimization`, `/api/predict/yield` (`GET` & `POST`), and `/api/detect/disease` (`GET` & `POST`), mounting Vite middleware in development and serving `dist/` in production.
- **Shared Handlers**: [`src/server/predictionHandlers.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/server/predictionHandlers.ts) loads the saved JSON weights, scalers, PSO feature masks, and optimization results, runs the 1D-Conv + BiGRU forward pass, and evaluates foliar biomarkers.
- **Vercel Serverless Functions**: [`api/index.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/index.ts), [`api/models/status.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/models/status.ts), [`api/predict/yield.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/predict/yield.ts), [`api/detect/disease.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/detect/disease.ts), and [`api/smart-optimization.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/smart-optimization.ts) mirror the Express endpoints using [`api/_types.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/_types.ts).

---

## 4. ML Models, CNN-BiGRU, PSO-NSPSO & Disease Implementation

> **Note on Training Scripts vs. Saved Model Artifacts**: All runtime inference and optimization artifacts in this repository are stored as serialized JSON weights, scalers, feature masks, and metadata under [`src/models/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/src/models) and executed directly in TypeScript/Node.js without external Python runtime dependencies. Standalone Python (`.py`) training scripts are not included in this repository snapshot.

### CNN-BiGRU & PSO-NSPSO Locations
- **Forward Pass Inference (Server & Client)**:
  - Server CNN-BiGRU 1D-Conv (`conv_w`, `conv_b`, ReLU) + Bidirectional GRU (`gru_f_*`, `gru_b_*`) + Dense/Projection layer with PSO-NSPSO feature masking: [`src/server/predictionHandlers.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/server/predictionHandlers.ts)
  - Client fallback CNN-BiGRU + PSO-NSPSO inference engine: [`src/utils/modelInference.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/modelInference.ts)
  - Pipeline orchestration & response validation: [`src/utils/pipeline.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/pipeline.ts)
- **Saved Yield Weights & Masks** ([`src/models/yield/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/src/models/yield)):
  - [`yield_model_weights.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/yield/yield_model_weights.json) — 1D Conv, Forward/Backward GRU, Dense, and Projection weights (`in_features: 24`, `conv_filters: 4`, `gru_hidden: 6`)
  - [`pso_yield_features.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/yield/pso_yield_features.json) — 24 candidate features, **12 retained Pareto features** (`50%` sparsity reduction)
  - [`scaler_params.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/yield/scaler_params.json) — Z-score normalization means & standard deviations
  - [`model_metadata.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/yield/model_metadata.json) — Dataset split (`716` total: `585` train, `56` val, `75` held-out test) & held-out MAE (`0.659 → 0.511 t/ha`, **22.5% MAE improvement**), RMSE (`0.798 → 0.685`), R² (`0.483 → 0.618`)
- **Smart Optimization (PSO-NSPSO Explorer & API)**:
  - UI Component: [`src/components/SmartOptimizationTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/SmartOptimizationTab.tsx)
  - Architecture Modal: [`src/components/PipelineArchitectureModal.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/PipelineArchitectureModal.tsx)
  - Backend Endpoint: [`api/smart-optimization.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/api/smart-optimization.ts) (`handleSmartOptimization` in [`src/server/predictionHandlers.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/server/predictionHandlers.ts))
  - Optimization Results Artifact: [`src/models/optimization/smart_optimization_results.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/optimization/smart_optimization_results.json)

### Foliar Disease Detection Locations
- **Biomarker Extraction & Classification**: [`src/utils/imageAnalysis.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/imageAnalysis.ts) extracts RGB/HSV, ExG vegetation index, chlorophyll/necrosis/chlorosis ratios, GLCM texture contrast, lesion density/eccentricity, concentric rings, curl angle, and water-soaked margins directly from image pixels (independent of filename) and rejects non-leaf images below the vegetative threshold.
- **UI & Preset Samples**: [`src/components/DiseaseDetectionTab.tsx`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/components/DiseaseDetectionTab.tsx) and [`src/utils/sampleLeafImages.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/sampleLeafImages.ts).
- **Saved Disease Model Artifacts** ([`src/models/disease/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/src/models/disease)):
  - [`disease_labels.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/disease/disease_labels.json)
  - [`disease_model_weights.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/disease/disease_model_weights.json)
  - [`pso_disease_features.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/disease/pso_disease_features.json) — 32 candidate features pruned to **8 retained Pareto features** (`75%` redundancy reduction)
  - [`scaler_params.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/disease/scaler_params.json)
  - [`model_metadata.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/models/disease/model_metadata.json) — Dataset split (`720` total: `560` train, `60` val, `100` held-out test, `10` classes)

---

## 5. Datasets & Configuration Locations

- **Datasets**:
  - [`src/data/lgdData.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/data/lgdData.ts) — Complete Local Government Directory (LGD) hierarchy for all **28 States + 8 Union Territories**.
  - [`src/data/sampleYieldData.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/data/sampleYieldData.ts) — Preloaded official APY / Karnataka DES historical yield CSV and coverage audit metadata.
- **Configuration & Build Files**:
  - [`package.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/package.json) — Scripts and npm dependencies.
  - [`vite.config.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/vite.config.ts) — Vite + `@vitejs/plugin-react` + `@tailwindcss/vite`.
  - [`tsconfig.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/tsconfig.json) — TypeScript compiler options.
  - [`vercel.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/vercel.json) — Serverless `includeFiles: "src/**"` & `/api/*` vs SPA fallback rewrites.
  - [`metadata.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/metadata.json) — App permissions (`geolocation`).
  - [`.env.example`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/.env.example) — Optional `GEMINI_API_KEY` template.
  - [`.github/workflows/deploy.yml`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/.github/workflows/deploy.yml) — CI validation workflow.

---

## 6. Dependencies & Environment Variables

### Dependencies ([`package.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/package.json))
- **Runtime**: `react` (`^19.0.1`), `react-dom` (`^19.0.1`), `express` (`^4.21.2`), `lucide-react` (`^0.546.0`), `motion` (`^12.23.24`), `dotenv` (`^17.2.3`), `@google/genai` (`^2.4.0`), `vite` (`^8.3.0`), `@vitejs/plugin-react` (`^6.1.1`), `@tailwindcss/vite` (`^4.3.3`).
- **Development**: `typescript` (`^7.0.2`), `tsx` (`^4.21.0`), `tailwindcss` (`^4.3.3`), `autoprefixer` (`^10.4.21`), `esbuild` (`^0.28.0`), `@types/node`, `@types/react`, `@types/react-dom`, `@types/express`.

### Environment Variables ([`.env.example`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/.env.example))
- `GEMINI_API_KEY` (optional) — Server-side Gemini API key if enabling Gemini features; all core weather, soil, insights, yield prediction, disease detection, and smart optimization features work without any API key.
- `NODE_ENV` (`development` | `production`) — Controls Vite dev middleware vs. serving compiled `dist/` static assets in [`server.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/server.ts).
- `VERCEL` (`1` on Vercel) — Prevents automatic `.listen()` when importing [`server.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/server.ts) in serverless runtimes.

---

## 7. Installation, Running, Testing & Deployment

### Installation & Local Development
```bash
npm install
npm run dev
```
Starts the Express + Vite server at `http://localhost:3000`.

### Unit Tests & Type Checking
```bash
npm test            # runs: tsx --test src/utils/*.test.ts
npm run lint        # runs: tsc --noEmit
```
Test suites:
- [`src/utils/pipeline.test.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/pipeline.test.ts) — CSV parsing, soil evaluation, crop/regional SAU fertilizer guidance, pipeline validation, acreage ceiling logic, pixel biomarker classification, and 36 State/UT LGD integrity.
- [`src/utils/insights.test.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/insights.test.ts) — Soil nutrient excess/deficit checks, stoichiometric Urea/DAP/MOP calculator, and Agricultural Insights slicing & aggregations.
- [`src/utils/i18n.test.ts`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/src/utils/i18n.test.ts) — 22 Scheduled Indian languages, branding invariants, crop/season translations, and theme resolution.

### API Endpoint Verification
With the server running on port `3000`:
```bash
npm run verify:api
# or directly against a custom URL:
bash scripts/verify_deployment.sh http://localhost:3000
```
Verifies HTTP `200 OK` JSON responses on `/api/models/status`, `POST /api/predict/yield`, and `POST /api/detect/disease` ([`scripts/verify_deployment.sh`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/scripts/verify_deployment.sh)). You can also verify Smart Optimization via `GET /api/smart-optimization`.

### Production Build & Deployment
```bash
npm run build       # builds Vite bundle into dist/
NODE_ENV=production npm run dev   # or run compiled server / Vercel deployment
```
- **Vercel**: [`vercel.json`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/vercel.json) routes `/api/*` directly to [`api/`](https://github.com/manoharnaragani/CroPredict-AI/tree/main/api) serverless functions with `"includeFiles": "src/**"`, and falls back non-API paths to `/index.html`.
- **GitHub Actions**: [`.github/workflows/deploy.yml`](https://github.com/manoharnaragani/CroPredict-AI/blob/main/.github/workflows/deploy.yml) automatically runs `npx tsx --test src/utils/*.test.ts`, `npm run build`, starts the server, and runs `./scripts/verify_deployment.sh http://localhost:3000` on pushes and pull requests to `main`.
