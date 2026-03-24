import type {
  ProtectionLevel,
  AssetLayer,
  MeasureStatus,
  RequirementLevel,
  ControlType,
  ControlFrequency,
  ControlResult,
  RiskLikelihood,
  RiskImpact,
  RiskLevel,
  CriticalityRating,
  DoraReportStatus,
  FindingStatus,
} from './enums'

// Base fields shared by all entities
export interface BaseEntity {
  id: string
  created_at: string
  updated_at: string
  created_by: string
  tenant_id: string
}

// Protection needs per C/I/A/AU dimensions
export interface ProtectionNeeds {
  vertraulichkeit: ProtectionLevel
  integritaet: ProtectionLevel
  verfuegbarkeit: ProtectionLevel
  authentizitaet: ProtectionLevel
}

// ─── Assets ──────────────────────────────────────────────────────────

export interface Asset extends BaseEntity {
  name: string
  description: string | null
  layer: AssetLayer
  parent_asset_id: string | null
  jira_asset_id: string | null
  jira_object_key: string | null
  // Protection needs (C/I/A/AU)
  vertraulichkeit: ProtectionLevel
  integritaet: ProtectionLevel
  verfuegbarkeit: ProtectionLevel
  authentizitaet: ProtectionLevel
  // Inherited protection needs (via Maximalprinzip)
  inherited_vertraulichkeit: ProtectionLevel | null
  inherited_integritaet: ProtectionLevel | null
  inherited_verfuegbarkeit: ProtectionLevel | null
  inherited_authentizitaet: ProtectionLevel | null
  // DORA
  criticality_rating: CriticalityRating | null
  // JSM metadata
  scope: string | null
  categorization: string | null
  classification: string | null
  grouped_name: string | null
  app_type: string | null
  protection_level_label: string | null
}

export interface AssetDependency extends BaseEntity {
  source_asset_id: string
  target_asset_id: string
  dependency_type: string
}

// ─── BSI Building Blocks (Bausteine) ─────────────────────────────────

export interface BsiBaustein extends BaseEntity {
  identifier: string // e.g. "SYS.1.1", "APP.3.2"
  title: string
  description: string | null
  layer: string // ISMS, APP, SYS, NET, INF, OPS, etc.
}

export interface BsiRequirement extends BaseEntity {
  baustein_id: string
  identifier: string // e.g. "SYS.1.1.A1"
  title: string
  description: string | null
  level: RequirementLevel
}

export interface AssetBausteinAssignment extends BaseEntity {
  asset_id: string
  baustein_id: string
}

// ─── DORA Requirements ───────────────────────────────────────────────

export interface DoraArticle extends BaseEntity {
  chapter: string
  article_number: string
  title: string
  description: string | null
}

// ─── Measures (Maßnahmen) ────────────────────────────────────────────

export interface Measure extends BaseEntity {
  title: string
  description: string | null
  status: MeasureStatus
  asset_id: string | null
  responsible_user_id: string | null
  bsi_requirement_id: string | null
  dora_article_id: string | null
  due_date: string | null
  completed_at: string | null
}

// ─── Controls (Kontrollen) ───────────────────────────────────────────

export interface Control extends BaseEntity {
  title: string
  description: string | null
  measure_id: string
  control_type: ControlType
  frequency: ControlFrequency
  last_executed_at: string | null
  next_due_at: string | null
}

export interface ControlExecution extends BaseEntity {
  control_id: string
  executed_at: string
  executed_by: string
  result: ControlResult
  evidence: string | null
  notes: string | null
}

// ─── Risk Assessments ────────────────────────────────────────────────

export interface RiskAssessment extends BaseEntity {
  asset_id: string
  title: string
  description: string | null
  likelihood: RiskLikelihood
  impact: RiskImpact
  risk_level: RiskLevel
  risk_owner_id: string | null
  treatment_strategy: 'vermeiden' | 'vermindern' | 'uebertragen' | 'akzeptieren'
  residual_risk_level: RiskLevel | null
}

// ─── DORA Incidents ──────────────────────────────────────────────────

export interface DoraIncident extends BaseEntity {
  title: string
  description: string | null
  dora_reportable: boolean
  detected_at: string
  initial_report_at: string | null
  interim_report_at: string | null
  final_report_at: string | null
  report_status: DoraReportStatus | null
  affected_asset_ids: string[]
}

// ─── ICT Third-Party Providers (Dienstleister) ──────────────────────

export interface IctProvider extends BaseEntity {
  name: string
  description: string | null
  criticality_rating: CriticalityRating
  contract_end: string | null
  exit_strategy: string | null
  asset_id: string | null
}

// ─── BCM ─────────────────────────────────────────────────────────────

export interface BusinessImpactAnalysis extends BaseEntity {
  process_asset_id: string
  rto_hours: number
  rpo_hours: number
  mtpd_hours: number | null
  impact_description: string | null
}

// ─── Audit Findings ──────────────────────────────────────────────────

export interface AuditFinding extends BaseEntity {
  title: string
  description: string | null
  source: string // e.g. "internal_audit", "external_audit", "control_execution"
  status: FindingStatus
  related_measure_id: string | null
  due_date: string | null
}

// ─── KPIs / Metrics ──────────────────────────────────────────────────

export interface KpiSnapshot extends BaseEntity {
  snapshot_date: string
  measure_implementation_rate: number // 0-100
  control_effectiveness_rate: number // 0-100
  maturity_level: number // 1-5
  open_findings_count: number
  overdue_measures_count: number
  risk_score_avg: number
}
