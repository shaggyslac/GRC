# GRC-Tool — ISMS nach BSI IT-Grundschutz mit DORA-Overlay

GRC-Plattform für Finanzunternehmen: Strukturanalyse, Schutzbedarfsfeststellung, Maßnahmen-Tracking, Kontrollen, KPIs und BCM — referenziert auf BSI 200-1/200-2/200-4 und DORA (EU 2022/2554).

## Stack

- Frontend: React 18 + TypeScript + Tailwind CSS + shadcn/ui
- Backend: Supabase (PostgreSQL, Auth, Row-Level-Security)
- ORM: Prisma
- Asset-Quelle: Jira Service Management (Assets/Insight)
- Deployment: Vercel (Frontend) / Supabase Cloud (Backend)
- Paketmanager: pnpm

## Befehle

```bash
pnpm dev              # Starte Frontend Dev-Server
pnpm build            # Produktions-Build
pnpm lint             # ESLint + tsc --noEmit
pnpm test             # Vitest Unit-Tests
pnpm db:migrate       # Prisma Migrations anwenden
pnpm db:generate      # Prisma Client generieren
pnpm db:seed          # BSI-Bausteine + DORA-Katalog laden
```

## Ordnerstruktur

frontend/src/components/ — shadcn/ui + eigene Komponenten
frontend/src/pages/ — Routing-Seiten
frontend/src/hooks/ — Custom React Hooks
frontend/src/lib/ — Supabase-Client, Utilities
frontend/src/types/ — TypeScript-Typen
backend/migrations/ — SQL-Migrations (Prisma)
backend/functions/ — Supabase Edge Functions
docs/ — Domänendokumentation (per @docs/dateiname.md referenzieren)

## Asset-Hierarchie (Athereon Schutzbedarfsvererbungsmodell)

Vererbung folgt BSI 200-2 Maximumprinzip. Vollständige Hierarchie mit 10 Ebenen:

1. Scope → Institution (Tangany GmbH) — gesamter Informationsverbund
2. Subscope → Teilbereiche (FIN, DAO, IT-OPS, ECM, SLS, HR, LCM, PD, OM)
3. Grouped Process → Gruppierte Geschäftsprozesse, BCM-Ebene: BIA, RTO, RPO
4. Process (= Granularer Prozess) → Der eigentliche Geschäftsprozess
5. Information → Informationswerte — Primary Asset, auf jeder Ebene zuweisbar
6. Application → Anwendungen (SaaS, lokal, intern, Browser Extension)
7. IDV → Individuelle Datenverarbeitung (Spreadsheets, Skripte, lokale Tools)
8. Supplier → DORA Kap. V: ICT-Drittanbieter mit Exit-Strategie
9. IT Infrastructure → Server, Cloud, Netzwerk, Clients
10. Physical Infrastructure → RZ, Büros, Serverräume

Schutzziele: Vertraulichkeit (C), Integrität (I), Verfügbarkeit (A), Authentizität (AU)
Stufen: `normal` | `hoch` | `sehr_hoch`

Detaillierte Dokumentation: @docs/schutzbedarfskonzept.md

Jedes Asset erhält Schutzbedarf pro Schutzziel (C, I, A, AU) mit Stufe: `normal` | `hoch` | `sehr_hoch`. Informationswerte werden auf jeder Asset-Ebene separat zugewiesen (nicht nur auf Prozessebene). Höchster Wert entlang der Abhängigkeitskette bestimmt per Maximalprinzip den Gesamtschutzbedarf des Prozesses.

## BSI-Domänenregeln

- Weise BSI-Bausteine auf Asset-Ebene zu (z.B. SYS.1.1, APP.3.2, INF.2)
- Baustein-Anforderungsstufen: `basis` | `standard` | `erhoeht`
- Setze Maßnahmen-Status: `geplant` | `in_umsetzung` | `umgesetzt` | `entbehrlich`
- Berechne Risiko als: Eintrittswahrscheinlichkeit × Schadensausmaß → Risikostufe
- Verknüpfe jede Maßnahme mit: Anforderung (BSI/DORA), Asset, Verantwortlicher
- Verknüpfe jede Kontrolle mit: Maßnahme, Kontrolltyp, Frequenz, Ergebnis
- Erfasse KPIs: Umsetzungsgrad, Reifegrad, Kontroll-Effektivität

## DORA-Kurzregeln

- Alle Assets erhalten eine `criticality_rating` (DORA Kap. II)
- Incidents mit `dora_reportable = true` → Meldefristen: initial 4h, Zwischenbericht 72h, Abschluss 1 Monat
- ICT-Drittanbieter: `criticality_rating`, `contract_end`, `exit_strategy` pflichtfelder
- Für Details siehe @docs/dora-anforderungen.md

## Datenbankkonventionen

- Tabellennamen: snake_case, Englisch (z.B. `risk_assessments`, `control_measures`)
- Jede Tabelle: `id UUID PK DEFAULT gen_random_uuid()`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `created_by UUID REFERENCES auth.users`
- Foreign Keys: `<entity>_id` (z.B. `asset_id`, `measure_id`)
- Enums: lowercase mit Unterstrichen
- Erstelle Indizes für alle Foreign Keys und gefilterte Spalten
- Aktiviere RLS auf jeder Tabelle mit Mandanten-Trennung (`tenant_id`)

## Coding-Regeln

Verwende strikte TypeScript — kein `any`, nutze `unknown` + Type Guards.
Schreibe funktionale React-Komponenten mit expliziten Props-Interfaces.
Benenne Hooks mit `use`-Prefix, Komponenten in PascalCase.
Exportiere Types aus `types/`-Dateien, nie inline in Komponenten.
Nutze React Hook Form + Zod für alle Formulare.
Bevorzuge shadcn/ui-Komponenten, erfinde keine eigenen.
Führe alle DB-Operationen über Supabase-Client aus, kein direktes SQL im Frontend.
Cache keine sensitiven Felder (`risk_score`, `classification`) im Client-State.
Gib REST-Routen englisch, Ressourcen im Plural (`/api/risk-assessments`).
Gib HTTP 201 bei Create, 204 bei Delete, 422 bei Validierungsfehler.
Gib Fehler als `{ error: string, code: string }` zurück.

## Sprache

- UI-Labels und nutzer-sichtbare Texte: Deutsch
- Code, Variablen, Komponentennamen, Commits: Englisch
- Code-Kommentare: Englisch

## Sicherheit

- Keine Secrets im Repository — nur `.env.example` committen
- Validiere Input immer serverseitig mit Zod, auch bei clientseitiger Validierung
- Schreibe Audit-Log-Trigger für alle schreibenden Ops auf kritischen Tabellen
- Speichere personenbezogene Daten nur mit expliziter Rechtsgrundlage

## Regeln für Claude

- Erstelle bei neuen Tabellen immer: Migration + RLS-Policy + Prisma-Schema-Update
- Vereinfache nie die Schutzbedarfs-Vererbungslogik — Maximumprinzip ist regulatorisch bindend
- Frage explizit nach vor Änderungen an: Auth-Config, RLS-Policies, Tenant-Logik
- Referenziere Domänenwissen per @docs/dateiname.md statt hier zu duplizieren
- Prüfe bei jeder neuen Maßnahme: Ist sie mit BSI-Anforderung UND/ODER DORA-Artikel verknüpft?
- Erstelle bei neuen Features immer einen Vitest-Test
