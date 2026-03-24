// Asset Management
export {
  useAssets,
  useMutateAsset,
  useAssetDependencies,
  useAllAssetDependencies,
  useMutateAssetDependency,
  type UseAssetsOptions,
  type UseAssetsResponse,
  type UseAssetDependenciesResponse,
} from './useAssets'

// BSI Data
export {
  useBausteine,
  useRequirements,
  useBausteinAssignments,
  useMutateBausteinAssignment,
  type UseBausteine,
  type UseRequirementsResponse,
  type UseBausteinAssignmentsResponse,
} from './useBsiData'

// Measures
export {
  useMeasures,
  useMutateMeasure,
  type UseMeasuresOptions,
  type UseMeasuresResponse,
} from './useMeasures'

// Controls
export {
  useControls,
  useControlExecutions,
  useMutateControl,
  useMutateControlExecution,
  type UseControlsOptions,
  type UseControlsResponse,
  type UseControlExecutionsResponse,
} from './useControls'

// Risk Assessments
export {
  useRiskAssessments,
  useMutateRiskAssessment,
  type UseRiskAssessmentsOptions,
  type UseRiskAssessmentsResponse,
} from './useRisks'

// DORA Data
export {
  useDoraArticles,
  useDoraIncidents,
  useMutateDoraArticle,
  useMutateDoraIncident,
  type UseDoraArticlesResponse,
  type UseDoraIncidentsOptions,
  type UseDoraIncidentsResponse,
} from './useDoraData'

// ICT Providers
export {
  useIctProviders,
  useMutateIctProvider,
  type UseIctProvidersResponse,
} from './useIctProviders'

// Business Impact Analysis (BCM)
export {
  useBusinessImpactAnalyses,
  useBusinessImpactAnalysisByProcessAsset,
  useMutateBusinessImpactAnalysis,
  type UseBusinessImpactAnalysesResponse,
} from './useBcm'

// Audit Findings
export {
  useAuditFindings,
  useMutateAuditFinding,
  type UseAuditFindingsOptions,
  type UseAuditFindingsResponse,
} from './useAuditFindings'

// KPI Snapshots
export {
  useKpiSnapshots,
  useLatestKpiSnapshot,
  useKpiSnapshotsHistory,
  type UseKpiSnapshotsResponse,
  type UseLatestKpiSnapshotResponse,
  type UseKpiSnapshotsHistoryResponse,
} from './useKpiSnapshots'

// Protection Assessments
export {
  useProtectionAssessments,
  useAllProtectionAssessments,
  useMutateProtectionAssessment,
  type ProtectionAssessment,
  type UpsertAssessmentInput,
} from './useProtectionAssessments'

// AI Assistant
export {
  useAiAssistant,
  type ChatMessage,
  type AiAction,
  type AiCreateLinkAction,
  type AiCreateAssetAction,
  type AiSetProtectionAction,
  type UseAiAssistantReturn,
} from './useAiAssistant'

// Dashboard Data (existing statistics hooks)
export {
  useAssetStats,
  useMeasureStats,
  useRiskStats,
  useControlStats,
  useProtectionStats,
  useDoraIncidentStats,
  useFindingStats,
  type AssetStats,
  type MeasureStats,
  type RiskStats,
  type ControlStats,
  type ProtectionStats,
  type DoraIncidentStats,
  type FindingStats,
} from './useDashboardData'
