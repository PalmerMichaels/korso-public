import type { AlertSeverity, TaskStatus, WorkspaceSummary } from "./types.js";

export function renderWebApp(summary: WorkspaceSummary): string {
  const roleOptions = summary.roles
    .map((role) => `<option value="${escapeHtml(role.id)}">${escapeHtml(role.label)}</option>`)
    .join("");

  const onboardingSteps = [...summary.onboarding.completedSteps, ...summary.onboarding.nextSteps]
    .map((step, index) => {
      const complete = index < summary.onboarding.completedSteps.length;
      return `<li class="${complete ? "complete" : "pending"}"><span>${complete ? "Done" : "Next"}</span>${escapeHtml(step)}</li>`;
    })
    .join("");

  const workcells = summary.lines
    .map(
      (line) => `<article class="workcell" data-line="${escapeHtml(line.id)}">
        <div>
          <p>${escapeHtml(line.area)}</p>
          <h3>${escapeHtml(line.name)}</h3>
        </div>
        <strong>${formatPercent(line.oee)}</strong>
        <span>${line.goodUnits} good units</span>
        <span>${line.unplannedDowntimeMinutes} unplanned min</span>
      </article>`
    )
    .join("");

  const anomalies = summary.anomalies
    .map((anomaly) => {
      const line = summary.lines.find((item) => item.id === anomaly.lineId);
      return `<article class="anomaly ${escapeHtml(anomaly.severity)}">
        <div class="row"><strong>${escapeHtml(anomaly.code)}</strong><span>${escapeHtml(anomaly.severity)}</span></div>
        <h3>${escapeHtml(anomaly.signal)}</h3>
        <p>${escapeHtml(anomaly.explanation)}</p>
        <small>${escapeHtml(line?.name ?? anomaly.lineId)} · ${(anomaly.confidence * 100).toFixed(0)}% synthetic confidence</small>
      </article>`;
    })
    .join("");

  const tasks = summary.tasks
    .map((task) => {
      const line = summary.lines.find((item) => item.id === task.lineId);
      const role = summary.roles.find((item) => item.id === task.ownerRole);
      return `<article class="task" data-role="${escapeHtml(task.ownerRole)}" data-status="${escapeHtml(task.status)}">
        <div>
          <strong>${escapeHtml(task.title)}</strong>
          <p>${escapeHtml(line?.name ?? task.lineId)} · ${escapeHtml(role?.label ?? task.ownerRole)}</p>
        </div>
        <label>Status
          <select data-task-status="${escapeHtml(task.id)}">
            ${statusOption(task.status, "open")}
            ${statusOption(task.status, "in-progress")}
            ${statusOption(task.status, "blocked")}
            ${statusOption(task.status, "ready-for-review")}
            ${statusOption(task.status, "done")}
          </select>
        </label>
        <span class="pill ${escapeHtml(task.severity)}">Due in ${task.dueInHours}h</span>
      </article>`;
    })
    .join("");

  const connectors = summary.connectors
    .map(
      (connector) => `<article class="connector ${escapeHtml(connector.risk)}">
        <strong>${escapeHtml(connector.name)}</strong>
        <span>${escapeHtml(connector.type)}</span>
        <p>${escapeHtml(connector.status)} · synced ${connector.lastSyncMinutesAgo}m ago · mocked</p>
      </article>`
    )
    .join("");

  const alerts = summary.alerts
    .slice(0, 6)
    .map((alert) => `<li><strong>${escapeHtml(alert.title)}</strong><span>${escapeHtml(alert.source)} · ${escapeHtml(alert.severity)}</span></li>`)
    .join("");

  const apiJson = JSON.stringify(summary).replaceAll("<", "\\u003c");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Korso Public Clean-Room Demo</title>
    <style>${styles()}</style>
  </head>
  <body>
    <main>
      <section class="hero">
        <div>
          <p class="eyebrow">Clean-room manufacturing intelligence layer</p>
          <h1>Explain plant signals before small misses become shift problems.</h1>
          <p class="lede">A synthetic web app for onboarding plants, mapping workcells, explaining anomalies, tracking maintenance tasks, and viewing mocked ERP/MES/SCADA connector status.</p>
          <div class="disclaimer">Synthetic data only. No hardware control, real factory access, procurement execution, regulated compliance determinations, or safety-critical recommendations.</div>
        </div>
        <aside class="scorecard">
          <span>${escapeHtml(summary.onboarding.plantName)}</span>
          <strong>${formatPercent(summary.fleet.averageOee)}</strong>
          <p>Fleet OEE-like health across ${summary.planningWindowHours} synthetic hours</p>
        </aside>
      </section>

      <section class="controls">
        <label>Role view
          <select id="roleFilter">${roleOptions}</select>
        </label>
        <a href="/api/summary">Open JSON summary</a>
      </section>

      <section class="grid two">
        <article class="panel onboarding">
          <div class="section-title"><span>01</span><h2>Onboarding</h2></div>
          <p>Plant setup phase: <strong>${escapeHtml(summary.onboarding.phase)}</strong></p>
          <ol>${onboardingSteps}</ol>
        </article>
        <article class="panel">
          <div class="section-title"><span>02</span><h2>Plant Metrics</h2></div>
          <div class="metrics">
            <div><strong>${summary.fleet.totalGoodUnits}</strong><span>Good units</span></div>
            <div><strong>${formatPercent(summary.fleet.averageYield)}</strong><span>Yield</span></div>
            <div><strong>${summary.fleet.totalUnplannedDowntimeMinutes}m</strong><span>Unplanned downtime</span></div>
            <div><strong>${escapeHtml(summary.fleet.bottleneckLineId)}</strong><span>Bottleneck</span></div>
          </div>
        </article>
      </section>

      <section class="panel">
        <div class="section-title"><span>03</span><h2>Workcells</h2></div>
        <div class="workcells">${workcells}</div>
      </section>

      <section class="grid two">
        <article class="panel">
          <div class="section-title"><span>04</span><h2>Anomaly Explanations</h2></div>
          <div class="stack">${anomalies}</div>
        </article>
        <article class="panel">
          <div class="section-title"><span>05</span><h2>Maintenance Tasks</h2></div>
          <div id="tasks" class="stack">${tasks}</div>
        </article>
      </section>

      <section class="grid two">
        <article class="panel">
          <div class="section-title"><span>06</span><h2>Mock Integrations</h2></div>
          <div class="connectors">${connectors}</div>
        </article>
        <article class="panel">
          <div class="section-title"><span>07</span><h2>Status Brief</h2></div>
          <ul class="brief">${alerts}</ul>
        </article>
      </section>
    </main>
    <script id="summary-data" type="application/json">${apiJson}</script>
    <script>
      const roleFilter = document.querySelector('#roleFilter');
      const tasks = [...document.querySelectorAll('.task')];

      function applyRole() {
        const selected = roleFilter.value;
        tasks.forEach((task) => {
          task.hidden = task.dataset.role !== selected;
        });
      }

      roleFilter.addEventListener('change', applyRole);
      document.querySelectorAll('[data-task-status]').forEach((select) => {
        select.addEventListener('change', () => {
          select.closest('.task').dataset.status = select.value;
        });
      });
      applyRole();
    </script>
  </body>
</html>`;
}

function statusOption(current: TaskStatus, value: TaskStatus): string {
  return `<option value="${value}"${current === value ? " selected" : ""}>${value}</option>`;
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

function styles(): string {
  return `
    :root {
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #101411;
      color: #f5f2e9;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: radial-gradient(circle at 20% 0%, rgba(111, 222, 168, 0.25), transparent 30rem), linear-gradient(135deg, #101411, #1e2a24 55%, #33281b); }
    main { width: min(1220px, calc(100% - 32px)); margin: 0 auto; padding: 32px 0 56px; }
    .hero { display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 22px; align-items: stretch; min-height: 420px; }
    h1 { margin: 0; font-size: clamp(2.5rem, 7vw, 6.5rem); line-height: 0.9; letter-spacing: -0.075em; max-width: 900px; }
    h2, h3, p { margin-top: 0; }
    .eyebrow { color: #9ee8bd; text-transform: uppercase; letter-spacing: 0.14em; font-size: 0.78rem; }
    .lede { color: #d6d3c9; max-width: 760px; font-size: 1.15rem; line-height: 1.7; }
    .disclaimer { border: 1px solid rgba(245, 242, 233, 0.18); background: rgba(245, 242, 233, 0.08); border-radius: 18px; padding: 14px 16px; color: #d8c9a5; max-width: 860px; }
    .scorecard, .panel, .controls { border: 1px solid rgba(245, 242, 233, 0.16); background: rgba(245, 242, 233, 0.08); backdrop-filter: blur(16px); border-radius: 28px; box-shadow: 0 20px 70px rgba(0, 0, 0, 0.22); }
    .scorecard { padding: 28px; display: flex; flex-direction: column; justify-content: flex-end; }
    .scorecard strong { display: block; font-size: clamp(4rem, 12vw, 8rem); letter-spacing: -0.08em; color: #9ee8bd; }
    .controls { margin: 24px 0; padding: 16px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    select { border: 1px solid rgba(245, 242, 233, 0.24); background: #18231f; color: #f5f2e9; padding: 9px 12px; border-radius: 12px; }
    a { color: #9ee8bd; }
    .grid { display: grid; gap: 18px; margin-top: 18px; }
    .two { grid-template-columns: 1fr 1fr; }
    .panel { padding: 22px; }
    .section-title { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .section-title span { color: #101411; background: #9ee8bd; border-radius: 999px; padding: 6px 10px; font-weight: 800; }
    .section-title h2 { margin: 0; }
    .onboarding ol { padding: 0; list-style: none; display: grid; gap: 10px; }
    .onboarding li { display: flex; gap: 10px; align-items: center; padding: 12px; border-radius: 14px; background: rgba(255,255,255,0.06); }
    .onboarding li span { min-width: 48px; color: #9ee8bd; font-size: 0.76rem; text-transform: uppercase; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .metrics div, .workcell, .anomaly, .task, .connector { background: rgba(16, 20, 17, 0.56); border: 1px solid rgba(245, 242, 233, 0.12); border-radius: 18px; padding: 16px; }
    .metrics strong { display: block; font-size: 1.7rem; color: #9ee8bd; }
    .metrics span, small, .connector span { color: #c8c2b0; }
    .workcells { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .workcell strong { color: #9ee8bd; font-size: 2rem; display: block; }
    .stack { display: grid; gap: 12px; }
    .row { display: flex; justify-content: space-between; gap: 12px; }
    .critical { border-color: rgba(255, 115, 115, 0.5); }
    .warning { border-color: rgba(255, 190, 98, 0.5); }
    .info { border-color: rgba(118, 180, 255, 0.45); }
    .task { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; }
    .pill { border: 1px solid currentColor; border-radius: 999px; padding: 6px 10px; font-size: 0.8rem; }
    .connectors { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .brief { list-style: none; padding: 0; display: grid; gap: 10px; }
    .brief li { display: flex; justify-content: space-between; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid rgba(245,242,233,0.1); }
    @media (max-width: 900px) { .hero, .two, .workcells, .connectors, .metrics { grid-template-columns: 1fr; } .task, .controls, .brief li { display: flex; flex-direction: column; align-items: stretch; } }
  `;
}
