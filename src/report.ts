import type { WorkspaceSummary } from "./types.js";

export function formatWorkspace(summary: WorkspaceSummary): string {
  const lines = [
    "Synthetic Factory Intelligence Workspace",
    `Generated: ${summary.generatedAt}`,
    `Planning window: ${summary.planningWindowHours} hours`,
    "",
    "Fleet Summary",
    `- Average OEE-like health: ${formatPercent(summary.fleet.averageOee)}`,
    `- Average first-pass yield: ${formatPercent(summary.fleet.averageYield)}`,
    `- Good units: ${summary.fleet.totalGoodUnits}`,
    `- Scrap units: ${summary.fleet.totalScrapUnits}`,
    `- Rework units: ${summary.fleet.totalReworkUnits}`,
    `- Unplanned downtime: ${summary.fleet.totalUnplannedDowntimeMinutes} minutes`,
    `- Bottleneck line: ${summary.fleet.bottleneckLineId}`,
    "",
    "Line Health"
  ];

  for (const line of summary.lines) {
    lines.push(
      `- ${line.name}: ${formatPercent(line.oee)} health, ${formatPercent(line.qualityYield)} yield, ${line.goodUnits} good units, ${line.unplannedDowntimeMinutes} unplanned minutes`
    );
  }

  lines.push("", "Top Downtime Hotspots");

  for (const hotspot of summary.downtimeHotspots.slice(0, 5)) {
    lines.push(
      `- ${hotspot.reason} (${hotspot.code}, ${hotspot.category}): ${hotspot.minutes} minutes across ${hotspot.lineIds.length} line(s)`
    );
  }

  lines.push("", "Alerts");

  for (const alert of summary.alerts.slice(0, 8)) {
    lines.push(`- [${alert.severity.toUpperCase()}] ${alert.source}: ${alert.title} - ${alert.detail}`);
  }

  lines.push("", "Recommended Actions");

  for (const action of summary.actions) {
    lines.push(`- [${action.priority.toUpperCase()}] ${action.owner}: ${action.title} - ${action.detail}`);
  }

  lines.push("", "Clean-room notice: synthetic data only; no real third-party services are called.");

  return `${lines.join("\n")}\n`;
}

export function renderHtmlReport(summary: WorkspaceSummary): string {
  const alertCards = summary.alerts
    .map(
      (alert) => `
        <article class="alert ${escapeHtml(alert.severity)}">
          <strong>${escapeHtml(alert.severity.toUpperCase())}</strong>
          <h3>${escapeHtml(alert.title)}</h3>
          <p>${escapeHtml(alert.source)}: ${escapeHtml(alert.detail)}</p>
          <small>${escapeHtml(alert.recommendation)}</small>
        </article>`
    )
    .join("\n");

  const lineRows = summary.lines
    .map(
      (line) => `
        <tr>
          <td>${escapeHtml(line.name)}</td>
          <td>${escapeHtml(line.area)}</td>
          <td>${formatPercent(line.oee)}</td>
          <td>${formatPercent(line.qualityYield)}</td>
          <td>${line.goodUnits}</td>
          <td>${line.unplannedDowntimeMinutes}</td>
          <td>${escapeHtml(line.topDowntimeReason ?? "None")}</td>
        </tr>`
    )
    .join("\n");

  const hotspots = summary.downtimeHotspots
    .slice(0, 6)
    .map(
      (hotspot) => `
        <li>
          <span>${escapeHtml(hotspot.reason)}</span>
          <strong>${hotspot.minutes} min</strong>
        </li>`
    )
    .join("\n");

  const actions = summary.actions
    .map(
      (action) => `
        <li>
          <strong>${escapeHtml(action.title)}</strong>
          <span>${escapeHtml(action.owner)} - ${escapeHtml(action.detail)}</span>
        </li>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Synthetic Factory Intelligence Workspace</title>
    <style>
      :root {
        color-scheme: light;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f5f1e8;
        color: #18231f;
      }

      body {
        margin: 0;
        background: radial-gradient(circle at top left, #d7efe3, transparent 34rem), #f5f1e8;
      }

      main {
        max-width: 1180px;
        margin: 0 auto;
        padding: 32px 18px 48px;
      }

      .hero {
        display: grid;
        gap: 20px;
        grid-template-columns: 1.4fr 0.8fr;
        align-items: stretch;
      }

      .panel,
      .alert,
      table {
        background: rgba(255, 252, 244, 0.86);
        border: 1px solid rgba(24, 35, 31, 0.12);
        border-radius: 22px;
        box-shadow: 0 18px 50px rgba(24, 35, 31, 0.08);
      }

      .panel {
        padding: 24px;
      }

      h1 {
        font-size: clamp(2.2rem, 6vw, 5.2rem);
        line-height: 0.95;
        margin: 0 0 18px;
        letter-spacing: -0.08em;
      }

      h2 {
        margin-top: 34px;
      }

      .metrics {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .metric {
        border-left: 4px solid #2d6a4f;
        padding-left: 12px;
      }

      .metric strong {
        display: block;
        font-size: 1.8rem;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        overflow: hidden;
      }

      th,
      td {
        padding: 14px 16px;
        text-align: left;
        border-bottom: 1px solid rgba(24, 35, 31, 0.1);
      }

      th {
        color: #486158;
        font-size: 0.78rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }

      .split {
        display: grid;
        gap: 18px;
        grid-template-columns: 1fr 1fr;
      }

      .alerts {
        display: grid;
        gap: 12px;
      }

      .alert {
        padding: 16px;
      }

      .alert.critical {
        border-color: rgba(159, 42, 42, 0.45);
      }

      .alert.warning {
        border-color: rgba(173, 105, 18, 0.45);
      }

      ul.clean {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      ul.clean li {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 0;
        border-bottom: 1px solid rgba(24, 35, 31, 0.1);
      }

      .notice {
        margin-top: 28px;
        color: #5d625f;
        font-size: 0.92rem;
      }

      @media (max-width: 820px) {
        .hero,
        .split,
        .metrics {
          grid-template-columns: 1fr;
        }

        table {
          display: block;
          overflow-x: auto;
          white-space: nowrap;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <section class="hero">
        <div class="panel">
          <p>Clean-room demo workspace</p>
          <h1>Synthetic factory intelligence</h1>
          <p>Offline TypeScript analytics over seeded production, quality, downtime, and maintenance records.</p>
        </div>
        <aside class="panel">
          <h2>Fleet Pulse</h2>
          <div class="metrics">
            <div class="metric"><span>OEE-like</span><strong>${formatPercent(summary.fleet.averageOee)}</strong></div>
            <div class="metric"><span>Yield</span><strong>${formatPercent(summary.fleet.averageYield)}</strong></div>
            <div class="metric"><span>Good units</span><strong>${summary.fleet.totalGoodUnits}</strong></div>
            <div class="metric"><span>Downtime</span><strong>${summary.fleet.totalUnplannedDowntimeMinutes}m</strong></div>
          </div>
        </aside>
      </section>

      <h2>Line Health</h2>
      <table>
        <thead>
          <tr>
            <th>Line</th>
            <th>Area</th>
            <th>Health</th>
            <th>Yield</th>
            <th>Good Units</th>
            <th>Unplanned Min</th>
            <th>Top Reason</th>
          </tr>
        </thead>
        <tbody>${lineRows}</tbody>
      </table>

      <section class="split">
        <div class="panel">
          <h2>Hotspots</h2>
          <ul class="clean">${hotspots}</ul>
        </div>
        <div class="panel">
          <h2>Recommended Actions</h2>
          <ul class="clean">${actions}</ul>
        </div>
      </section>

      <h2>Alerts</h2>
      <section class="alerts">${alertCards}</section>

      <p class="notice">Clean-room notice: this report uses synthetic seed data and mocked connector freshness only. It is not affiliated with any vendor, not a regulated system, and not operational or safety advice.</p>
    </main>
  </body>
</html>`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
