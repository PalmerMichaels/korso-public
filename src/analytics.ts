import type {
  AlertSeverity,
  Connector,
  ConnectorInsight,
  DowntimeHotspot,
  LineInsight,
  ManufacturingDataset,
  ProductionLine,
  RecommendedAction,
  WorkspaceAlert,
  WorkOrder,
  WorkspaceSummary
} from "./types.js";

export function createWorkspaceSummary(dataset: ManufacturingDataset): WorkspaceSummary {
  const lines = dataset.lines.map(createLineInsight);
  const downtimeHotspots = createDowntimeHotspots(dataset.lines);
  const connectors = dataset.connectors.map(createConnectorInsight);
  const alerts = createAlerts(dataset.lines, lines, connectors);
  const fleet = createFleetSummary(lines);
  const actions = createRecommendedActions(lines, downtimeHotspots, alerts, connectors);

  return {
    generatedAt: dataset.generatedAt,
    planningWindowHours: dataset.planningWindowHours,
    onboarding: dataset.onboarding,
    roles: dataset.roles,
    fleet,
    lines,
    downtimeHotspots,
    connectors,
    tasks: dataset.tasks,
    anomalies: dataset.anomalies,
    alerts,
    actions
  };
}

export function createLineInsight(line: ProductionLine): LineInsight {
  const totalUnits = line.goodUnits + line.scrapUnits + line.reworkUnits;
  const downtimeMinutes = sum(line.downtime.map((event) => event.minutes));
  const unplannedDowntimeMinutes = sum(
    line.downtime
      .filter((event) => event.category === "unplanned")
      .map((event) => event.minutes)
  );
  const availability = safeDivide(line.runtimeHours, line.plannedHours);
  const performance = safeDivide(totalUnits, line.targetUnitsPerHour * line.runtimeHours);
  const qualityYield = safeDivide(line.goodUnits, totalUnits);
  const completionRatio = safeDivide(
    sum(line.orders.map((order) => order.completedUnits)),
    sum(line.orders.map((order) => order.plannedUnits))
  );
  const maintenanceRiskScore = Math.max(0, ...line.maintenance.map((event) => event.riskScore));
  const topDowntime = [...line.downtime].sort((a, b) => b.minutes - a.minutes)[0];

  return {
    id: line.id,
    name: line.name,
    area: line.area,
    targetUnitsPerHour: line.targetUnitsPerHour,
    plannedHours: line.plannedHours,
    runtimeHours: line.runtimeHours,
    goodUnits: line.goodUnits,
    scrapUnits: line.scrapUnits,
    reworkUnits: line.reworkUnits,
    totalUnits,
    throughputPerHour: round(safeDivide(line.goodUnits, line.runtimeHours)),
    availability: round(availability),
    performance: round(performance),
    qualityYield: round(qualityYield),
    oee: round(availability * performance * qualityYield),
    downtimeMinutes,
    unplannedDowntimeMinutes,
    completionRatio: round(completionRatio),
    maintenanceRiskScore: round(maintenanceRiskScore),
    topDowntimeReason: topDowntime ? topDowntime.reason : null,
    ordersAtRisk: line.orders.filter(isOrderAtRisk).map((order) => order.sku)
  };
}

function createFleetSummary(lines: LineInsight[]): WorkspaceSummary["fleet"] {
  const totalGoodUnits = sum(lines.map((line) => line.goodUnits));
  const totalScrapUnits = sum(lines.map((line) => line.scrapUnits));
  const totalReworkUnits = sum(lines.map((line) => line.reworkUnits));
  const totalUnits = totalGoodUnits + totalScrapUnits + totalReworkUnits;
  const bottleneck = [...lines].sort((a, b) => a.oee - b.oee)[0];

  return {
    averageOee: round(average(lines.map((line) => line.oee))),
    averageYield: round(safeDivide(totalGoodUnits, totalUnits)),
    totalGoodUnits,
    totalScrapUnits,
    totalReworkUnits,
    totalUnplannedDowntimeMinutes: sum(lines.map((line) => line.unplannedDowntimeMinutes)),
    bottleneckLineId: bottleneck?.id ?? "none"
  };
}

function createDowntimeHotspots(lines: ProductionLine[]): DowntimeHotspot[] {
  const hotspots = new Map<string, DowntimeHotspot>();

  for (const line of lines) {
    for (const event of line.downtime) {
      const key = `${event.code}:${event.reason}:${event.category}`;
      const current = hotspots.get(key);

      if (current) {
        current.minutes += event.minutes;
        current.lineIds.push(line.id);
      } else {
        hotspots.set(key, {
          code: event.code,
          reason: event.reason,
          category: event.category,
          minutes: event.minutes,
          lineIds: [line.id]
        });
      }
    }
  }

  return [...hotspots.values()].sort((a, b) => b.minutes - a.minutes);
}

function createConnectorInsight(connector: Connector): ConnectorInsight {
  let risk: AlertSeverity = "info";

  if (connector.status === "offline") {
    risk = "critical";
  } else if (connector.status === "delayed" || connector.lastSyncMinutesAgo > 30) {
    risk = "warning";
  }

  return {
    ...connector,
    risk
  };
}

function createAlerts(
  rawLines: ProductionLine[],
  lines: LineInsight[],
  connectors: ConnectorInsight[]
): WorkspaceAlert[] {
  const alerts: WorkspaceAlert[] = [];

  for (const line of lines) {
    if (line.oee < 0.65) {
      alerts.push({
        severity: "critical",
        source: line.name,
        title: "Line health below target",
        detail: `${line.name} is running at ${formatPercent(line.oee)} OEE-like health with ${line.unplannedDowntimeMinutes} unplanned downtime minutes.`,
        recommendation: "Start a focused recovery review before adding more work to the line."
      });
    } else if (line.oee < 0.75) {
      alerts.push({
        severity: "warning",
        source: line.name,
        title: "Line health trending low",
        detail: `${line.name} is below the demo threshold at ${formatPercent(line.oee)} OEE-like health.`,
        recommendation: "Check the largest downtime reason and current order priority."
      });
    }

    if (line.qualityYield < 0.94) {
      alerts.push({
        severity: "warning",
        source: line.name,
        title: "Yield watch",
        detail: `${line.name} has ${formatPercent(line.qualityYield)} first-pass synthetic yield.`,
        recommendation: "Review quality samples and contain affected synthetic lots in the demo workflow."
      });
    }

    if (line.unplannedDowntimeMinutes > 60) {
      alerts.push({
        severity: "warning",
        source: line.name,
        title: "Unplanned downtime concentration",
        detail: `${line.name} recorded ${line.unplannedDowntimeMinutes} unplanned downtime minutes.`,
        recommendation: "Compare the downtime reason against current maintenance tasks."
      });
    }

    for (const sku of line.ordersAtRisk) {
      alerts.push({
        severity: "warning",
        source: line.name,
        title: "Priority order at risk",
        detail: `${sku} is below the completion threshold for this synthetic planning window.`,
        recommendation: "Rebalance work or update the mocked promise date in the planning view."
      });
    }
  }

  for (const rawLine of rawLines) {
    for (const event of rawLine.maintenance.filter((item) => item.status === "overdue")) {
      alerts.push({
        severity: event.riskScore > 0.85 ? "critical" : "warning",
        source: rawLine.name,
        title: "Maintenance task overdue",
        detail: `${event.asset} is overdue by ${Math.abs(event.dueInHours)} hours with risk score ${event.riskScore.toFixed(2)}.`,
        recommendation: event.note
      });
    }
  }

  for (const connector of connectors) {
    if (connector.risk !== "info") {
      alerts.push({
        severity: connector.risk,
        source: connector.name,
        title: "Mock connector freshness issue",
        detail: `${connector.name} is ${connector.status} and last synced ${connector.lastSyncMinutesAgo} minutes ago.`,
        recommendation: "Refresh the seeded connector snapshot before using the demo in a walkthrough."
      });
    }
  }

  return alerts.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

function createRecommendedActions(
  lines: LineInsight[],
  hotspots: DowntimeHotspot[],
  alerts: WorkspaceAlert[],
  connectors: ConnectorInsight[]
): RecommendedAction[] {
  const bottleneck = lines.find((line) => line.id === [...lines].sort((a, b) => a.oee - b.oee)[0]?.id);
  const topHotspot = hotspots.find((hotspot) => hotspot.category === "unplanned") ?? hotspots[0];
  const criticalCount = alerts.filter((alert) => alert.severity === "critical").length;
  const staleConnector = connectors.find((connector) => connector.risk !== "info");

  const actions: RecommendedAction[] = [];

  if (bottleneck) {
    actions.push({
      priority: "high",
      owner: "Operations",
      title: `Stabilize ${bottleneck.name}`,
      detail: `It is the lowest-health line at ${formatPercent(bottleneck.oee)} with top downtime reason ${bottleneck.topDowntimeReason ?? "none"}.`
    });
  }

  if (topHotspot) {
    actions.push({
      priority: "high",
      owner: "Maintenance",
      title: `Reduce ${topHotspot.reason}`,
      detail: `${topHotspot.minutes} synthetic minutes are tied to ${topHotspot.code}; confirm the asset checklist and restart criteria.`
    });
  }

  if (criticalCount > 0) {
    actions.push({
      priority: "medium",
      owner: "Plant Staff",
      title: "Review critical demo alerts",
      detail: `${criticalCount} critical alerts need a simulated response plan before the next planning window.`
    });
  }

  if (staleConnector) {
    actions.push({
      priority: "low",
      owner: "Data Steward",
      title: "Refresh mocked data snapshot",
      detail: `${staleConnector.name} is intentionally mocked; replace only with authorized non-production test data.`
    });
  }

  return actions;
}

function isOrderAtRisk(order: WorkOrder): boolean {
  return order.priority === "high" && safeDivide(order.completedUnits, order.plannedUnits) < 0.82;
}

function severityRank(severity: AlertSeverity): number {
  if (severity === "critical") {
    return 3;
  }

  if (severity === "warning") {
    return 2;
  }

  return 1;
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(values: number[]): number {
  return safeDivide(sum(values), values.length);
}

function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}
