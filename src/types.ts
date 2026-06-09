export type DowntimeCategory = "planned" | "unplanned" | "changeover";
export type MaintenanceStatus = "scheduled" | "overdue" | "completed";
export type Priority = "low" | "medium" | "high";
export type ConnectorStatus = "healthy" | "delayed" | "offline";
export type AlertSeverity = "info" | "warning" | "critical";
export type TaskStatus = "open" | "in-progress" | "blocked" | "ready-for-review" | "done";

export interface DowntimeEvent {
  code: string;
  reason: string;
  minutes: number;
  category: DowntimeCategory;
}

export interface QualityCheck {
  metric: string;
  passed: number;
  failed: number;
}

export interface MaintenanceEvent {
  asset: string;
  status: MaintenanceStatus;
  dueInHours: number;
  riskScore: number;
  note: string;
}

export interface WorkOrder {
  sku: string;
  dueDate: string;
  priority: Priority;
  plannedUnits: number;
  completedUnits: number;
}

export interface ProductionLine {
  id: string;
  name: string;
  area: string;
  targetUnitsPerHour: number;
  plannedHours: number;
  runtimeHours: number;
  goodUnits: number;
  scrapUnits: number;
  reworkUnits: number;
  downtime: DowntimeEvent[];
  qualityChecks: QualityCheck[];
  maintenance: MaintenanceEvent[];
  orders: WorkOrder[];
}

export interface Connector {
  name: string;
  type: string;
  status: ConnectorStatus;
  lastSyncMinutesAgo: number;
  mocked: boolean;
}

export interface OnboardingState {
  plantName: string;
  phase: string;
  completedSteps: string[];
  nextSteps: string[];
}

export interface RoleDefinition {
  id: string;
  label: string;
  permissions: string[];
}

export interface WorkflowTask {
  id: string;
  title: string;
  lineId: string;
  ownerRole: string;
  status: TaskStatus;
  severity: AlertSeverity;
  linkedAnomalyCode: string;
  dueInHours: number;
}

export interface AnomalyExplanation {
  code: string;
  lineId: string;
  signal: string;
  explanation: string;
  confidence: number;
  severity: AlertSeverity;
}

export interface ManufacturingDataset {
  generatedAt: string;
  planningWindowHours: number;
  onboarding: OnboardingState;
  roles: RoleDefinition[];
  lines: ProductionLine[];
  connectors: Connector[];
  tasks: WorkflowTask[];
  anomalies: AnomalyExplanation[];
}

export interface LineInsight {
  id: string;
  name: string;
  area: string;
  targetUnitsPerHour: number;
  plannedHours: number;
  runtimeHours: number;
  goodUnits: number;
  scrapUnits: number;
  reworkUnits: number;
  totalUnits: number;
  throughputPerHour: number;
  availability: number;
  performance: number;
  qualityYield: number;
  oee: number;
  downtimeMinutes: number;
  unplannedDowntimeMinutes: number;
  completionRatio: number;
  maintenanceRiskScore: number;
  topDowntimeReason: string | null;
  ordersAtRisk: string[];
}

export interface DowntimeHotspot {
  code: string;
  reason: string;
  category: DowntimeCategory;
  minutes: number;
  lineIds: string[];
}

export interface ConnectorInsight extends Connector {
  risk: AlertSeverity;
}

export interface WorkspaceAlert {
  severity: AlertSeverity;
  source: string;
  title: string;
  detail: string;
  recommendation: string;
}

export interface RecommendedAction {
  priority: Priority;
  owner: string;
  title: string;
  detail: string;
}

export interface FleetSummary {
  averageOee: number;
  averageYield: number;
  totalGoodUnits: number;
  totalScrapUnits: number;
  totalReworkUnits: number;
  totalUnplannedDowntimeMinutes: number;
  bottleneckLineId: string;
}

export interface WorkspaceSummary {
  generatedAt: string;
  planningWindowHours: number;
  onboarding: OnboardingState;
  roles: RoleDefinition[];
  fleet: FleetSummary;
  lines: LineInsight[];
  downtimeHotspots: DowntimeHotspot[];
  connectors: ConnectorInsight[];
  tasks: WorkflowTask[];
  anomalies: AnomalyExplanation[];
  alerts: WorkspaceAlert[];
  actions: RecommendedAction[];
}
