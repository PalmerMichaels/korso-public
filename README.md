# Korso Public Clean-Room Demo

This repository is a clean-room TypeScript web app demonstrating an intelligence layer for manufacturing. It uses synthetic factory data to show onboarding, plant/workcell setup, OEE-like metrics, anomaly explanations, maintenance/task workflow, role-aware status management, mocked connector freshness, and recommended actions.

## Clean-Room Notice

- This is an original public implementation based on generic manufacturing analytics concepts and public descriptions of Korso.
- It does not copy proprietary source code, private data, trademarks, logos, branding, marketing copy, visual design, or assets.
- All production, quality, downtime, order, maintenance, and connector records are synthetic.
- Integrations are mocked and offline. The app does not call real third-party services.
- This is not a regulated manufacturing system, safety system, quality management system, hardware control system, compliance engine, procurement system, or operational recommendation engine.
- This project is not affiliated with, endorsed by, or connected to any vendor or product with a similar name.

## What It Demonstrates

- Browser-based onboarding and plant/workcell setup overview.
- Fleet-level health summary for an 8-hour synthetic planning window.
- Line-level OEE-like health, first-pass yield, throughput, completion ratio, and downtime.
- Anomaly/explanation dashboard using deterministic synthetic signals.
- Maintenance task board with role-aware filtering and local status changes.
- Downtime hotspot aggregation across lines.
- Mock connector freshness checks for synthetic ERP/MES/SCADA-style feeds.
- Alert prioritization and suggested follow-up actions.
- Browser app, JSON summary endpoint, console output, and optional static HTML report generation from the same analytics model.

## Requirements

- Node.js 20 or newer
- npm

## Install

```bash
npm install
```

## Validate

```bash
npm test
```

The validation script builds the TypeScript project and checks deterministic analytics, alert generation, report output, and the mocked connector constraint.

## Run

```bash
npm start
```

Open `http://localhost:3000` in a browser. Use `PORT=3001 npm start` to choose another port.

API summary endpoint:

```bash
curl http://localhost:3000/api/summary
```

Health endpoint:

```bash
curl http://localhost:3000/health
```

Console report:

```bash
npm run cli
```

Print JSON instead of the console workspace:

```bash
npm start -- --json
```

Generate a static HTML report:

```bash
npm run build
npm start -- --report dist/factory-report.html
```

Or use the convenience script:

```bash
npm run report
```

## Seed Data

The dataset lives in `data/seed-factory.json` and includes:

- Four synthetic production lines.
- Downtime events by category.
- Quality inspection counts.
- Maintenance status and risk scores.
- Role definitions and task workflow states.
- Anomaly explanations with synthetic confidence scores.
- Synthetic work orders.
- Mocked connector status for ERP/MES/SCADA-style production, quality, and maintenance feeds.

Use another synthetic dataset with the same shape:

```bash
npm start -- --data path/to/synthetic-dataset.json
```

## Scope Limitations

- OEE-like health is simplified for demonstration and should not be used as a plant KPI definition.
- Recommendations are deterministic heuristics, not optimization, scheduling, safety, regulatory, or maintenance advice.
- No authentication, authorization, persistence, external APIs, procurement execution, SCADA/MES access, or live machine connectivity are implemented.
- Generated files under `dist/` are build artifacts and are not committed.
