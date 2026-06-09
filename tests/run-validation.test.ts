import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { createWorkspaceSummary } from "../src/analytics.js";
import { formatWorkspace, renderHtmlReport } from "../src/report.js";
import type { ManufacturingDataset } from "../src/types.js";

const datasetPath = resolve("data/seed-factory.json");
const dataset = JSON.parse(await readFile(datasetPath, "utf8")) as ManufacturingDataset;
const summary = createWorkspaceSummary(dataset);

assert.equal(summary.lines.length, 4, "expected four synthetic production lines");
assert.equal(summary.roles.length, 3, "expected role-aware workspace definitions");
assert.equal(summary.tasks.length, 4, "expected synthetic maintenance/task workflow items");
assert.equal(summary.anomalies.length, 4, "expected synthetic anomaly explanations");
assert.equal(summary.fleet.totalGoodUnits, 2380, "expected deterministic total good units");
assert.equal(summary.fleet.totalScrapUnits, 106, "expected deterministic total scrap units");
assert.equal(summary.fleet.totalReworkUnits, 70, "expected deterministic total rework units");
assert.equal(summary.fleet.totalUnplannedDowntimeMinutes, 257, "expected deterministic unplanned downtime");
assert.equal(summary.fleet.bottleneckLineId, "packaging-line-d", "expected lowest health line as bottleneck");

const lineA = summary.lines.find((line) => line.id === "assembly-line-a");
assert.ok(lineA, "line A should exist");
assert.ok(Math.abs(lineA.oee - 0.839) < 0.002, `line A OEE-like health was ${lineA.oee}`);
assert.ok(Math.abs(lineA.qualityYield - 0.953) < 0.002, `line A yield was ${lineA.qualityYield}`);

assert.equal(summary.downtimeHotspots[0]?.code, "DT-FEEDER", "expected feeder gap fault as top hotspot");
assert.ok(summary.alerts.some((alert) => alert.severity === "critical"), "expected at least one critical alert");
assert.ok(summary.alerts.some((alert) => alert.title === "Mock connector freshness issue"), "expected mocked connector freshness alert");
assert.ok(summary.connectors.every((connector) => connector.mocked), "all connectors must remain mocked");
assert.ok(summary.tasks.some((task) => task.status === "blocked"), "expected role-aware blocked task state");
assert.ok(summary.anomalies.some((anomaly) => anomaly.code === "ANOM-FEEDER-DRIFT"), "expected feeder anomaly explanation");

const text = formatWorkspace(summary);
assert.match(text, /Fleet Summary/, "console report should include a fleet summary");
assert.match(text, /Clean-room notice/, "console report should include clean-room notice");

const html = renderHtmlReport(summary);
assert.match(html, /Synthetic Factory Intelligence Workspace/, "HTML report should include the workspace title");
assert.match(html, /synthetic seed data and mocked connector freshness/i, "HTML report should include the synthetic data disclaimer");

const webModule = await import("../src/web.js");
const webApp = webModule.renderWebApp(summary);
assert.match(webApp, /Korso Public Clean-Room Demo/, "web app should include target demo title");
assert.match(webApp, /Role view/, "web app should expose role-aware filtering");
assert.match(webApp, /Mock Integrations/, "web app should include mocked ERP\/MES\/SCADA-style connector status");
assert.match(webApp, /No hardware control/, "web app should state hardware and safety limitations");

console.log("Validation passed: analytics, web app, role workflow, anomaly explanations, reports, and mocked connector constraints are deterministic.");
