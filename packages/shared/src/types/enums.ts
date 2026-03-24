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

// DORA criticality rating (Chapter II)
export type CriticalityRating = 'niedrig' | 'mittel' | 'hoch' | 'kritisch'

// DORA incident report status
export type DoraReportStatus = 'initial' | 'zwischenbericht' | 'abschluss'

// Audit finding status
export type FindingStatus = 'offen' | 'in_bearbeitung' | 'geschlossen'
