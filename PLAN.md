# Korso Public Clean-Room Implementation Plan

## Scope

Build an original TypeScript web app demonstrating a manufacturing intelligence layer inspired only by public descriptions of Korso as a YC 2026 company. The app will cover onboarding, plant/workcell setup, synthetic production metrics, anomaly explanations, maintenance/task workflow, role-aware status management, and mocked ERP/MES/SCADA integration status.

## Clean-Room Boundaries

- Do not copy proprietary source code, private data, trademarks, logos, visual design, marketing copy, or assets from any product or company.
- Use generic terminology and original UI/report wording.
- Keep integrations mocked and offline; do not call real third-party APIs or bypass access controls.
- Treat all production, quality, and maintenance records as synthetic examples.
- Include clear disclaimers that this project is non-regulated, not operational advice, and not affiliated with any named product or vendor.
- Do not implement hardware control, real factory data ingestion, SCADA/MES access, safety-critical recommendations, regulated compliance determinations, or procurement execution.

## Implementation Steps

1. Create a TypeScript Node web app with a lightweight HTTP server and static HTML generated from typed analytics.
2. Add synthetic manufacturing seed data for lines, shifts, downtime, quality checks, maintenance events, and mocked connector health.
3. Implement analytics for throughput, OEE-like performance, downtime hotspots, anomaly explanations, role-aware task status, quality yield, alerts, and suggested next actions.
4. Serve a responsive browser workspace with onboarding, plant setup, anomaly dashboard, task board, role view switcher, and mocked integration panels.
5. Add validation tests for deterministic metrics, alert generation, and report output.
6. Document install, run, validation, seed data, and clean-room limitations in `README.md`.
7. Verify with `npm test`, commit on `main`, push to `origin`, and confirm local `HEAD` matches `origin/main` with a clean worktree.

## Deliverables

- `src/` TypeScript implementation for analytics and web serving.
- `data/seed-factory.json` synthetic dataset.
- `tests/` validation scripts.
- `README.md` with run instructions and disclaimers.
- Browser app served locally from compiled TypeScript.
