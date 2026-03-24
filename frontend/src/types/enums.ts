// Protection levels (Schutzbedarf) per BSI 200-2
export type ProtectionLevel = 'normal' | 'hoch' | 'sehr_hoch'

// Protection goal dimensions (Schutzziele) — 4 per BSI 200-2 + Authentizität
export type ProtectionGoal = 'vertraulichkeit' | 'integritaet' | 'verfuegbarkeit' | 'authentizitaet'

// Asset hierarchy layers — 10 levels per Athereon model (+ legacy geschaeftsprozess)
export type AssetLayer =
  | 'scope'
  | 'subscope'
  | 'grouped_process'
  | 'geschaeftsprozess' // legacy alias for grouped_process
  | 'granularer_prozess'
  | 'informationswert'
  | 'anwendung'
  | 'idv'
  | 'dienstleister'
  | 'it_system'
  | 'raeumlichkeit'

// Measure implementation status
export type MeasureStatus = 'geplant' | 'in_umsetzung' | 'umgesetzt' | 'entbehrlich'

// BSI building block requirement levels
export type RequirementLevel = 'basis' | 'standard' | 'erhoeht'

// Control types
export type ControlType = 'manuell' | 'automatisiert' | 'semi_automatisiert'

// Control frequency
export type ControlFrequency = 'taeglich' | 'monatlich' | 'quartalsweise' | 'jaehrlich'

// Control result
export type ControlResult = 'bestanden' | 'nicht_bestanden' | 'teilweise_bestanden' | 'ausstehend'

// Risk likelihood
export type RiskLikelihood = 'sehr_gering' | 'gering' | 'mittel' | 'hoch' | 'sehr_hoch'

// Risk impact
export type RiskImpact = 'sehr_gering' | 'gering' | 'mittel' | 'hoch' | 'sehr_hoch'

// Risk level (calculated)
export type RiskLevel = 'gering' | 'mittel' | 'hoch' | 'sehr_hoch'

// DORA criticality rating (Chapter II) — legacy, replaced by CIF model
export type CriticalityRating = 'niedrig' | 'mittel' | 'hoch' | 'kritisch'

// Process categories per Tangany DORA model
export type ProcessCategory =
  | 'kernprozess'           // Core process — always CIF
  | 'kritischer_unterstuetzungsprozess' // Critical support — CIF if SPOF
  | 'unterstuetzungsprozess' // Support — never CIF
  | 'managementprozess'     // Management — never CIF

// Anforderungsstufe (BSI-Analogie: Basis / Standard / Kern)
export type AnforderungsStufe = 'basis' | 'standard' | 'kern'

// CIF status — derived from ProcessCategory + SPOF analysis
export type CifStatus = 'cif' | 'kein_cif' | 'pruefung_erforderlich'

// Impact types per Tangany Information Classification Policy
export type ImpactType =
  | 'financial'
  | 'operational'
  | 'governance'
  | 'reputation'
  | 'social'
  | 'environmental'

// DORA pillar (5 Säulen)
export type DoraPillar =
  | 'ict_risk_management'    // Art. 5-16
  | 'incident_reporting'     // Art. 17-23
  | 'resilience_testing'     // Art. 24-27
  | 'third_party_risk'       // Art. 28-44
  | 'information_sharing'    // Art. 45

// DORA incident report status
export type DoraReportStatus = 'initial' | 'zwischenbericht' | 'abschluss'

// Audit finding status
export type FindingStatus = 'offen' | 'in_bearbeitung' | 'geschlossen'
