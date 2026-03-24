# GRC-Tool Backlog

> Stand: 2026-03-23

---

## Phase 1 — Asset-Import (abgeschlossen)

- [x] JSM Schema "GRC Strukturanalyse" mit 7 Objekttypen erstellt
- [x] 515 Assets aus Excel importiert (70 GP + 207 Gran + 90 Info + 83 Anw + 52 IT + 13 Räume)
- [x] Granulare Prozesse mit Parent-Referenzen zu Geschäftsprozessen verknüpft
- [x] Supabase Edge Function `sync-jira-assets` deployed
- [x] Frontend mit 12 Modul-Seiten, 10 Hooks, 13 UI-Komponenten

---

## Phase 2 — Schutzbedarfsvererbung (nächster Schritt)

### 2.1 Datenmodell (Supabase)

- [ ] Tabelle `asset_information_assignments`: Informationswert ↔ Asset-Zuweisung auf jeder Ebene
- [ ] Tabelle `asset_dependencies`: Abhängigkeitsketten zwischen Assets (Parent-Child)
- [ ] Tabelle `protection_requirements`: Berechneter Schutzbedarf pro Asset (C/I/A × Stufe)
- [ ] Vererbungs-Engine: Stored Procedure oder Edge Function für Maximalprinzip-Berechnung
- [ ] RLS-Policies + Audit-Log-Trigger für alle schreibenden Operationen

### 2.2 GRC-Dashboard UI

- [ ] Schutzbedarfs-Übersicht: Heatmap/Matrix aller Assets nach C/I/A
- [ ] Abhängigkeitsketten-Visualisierung (Graph-Darstellung)
- [ ] Informationswert-Zuweisung pro Asset-Ebene (Drag & Drop oder Select)
- [ ] Maximalprinzip-Berechnung live in der UI anzeigen
- [ ] DORA Criticality Rating pro Asset anzeigen

### 2.3 JSM-Erweiterungen

- [ ] IDV-Objekttyp anlegen (Spreadsheets, Skripte, lokale Tools)
- [ ] Dienstleister importieren und mit Anwendungen verknüpfen
- [ ] App-zu-App-Referenzen befüllen (Attribut 122: Übergeordnete Anwendung)
- [ ] IT-System → Räumlichkeit Referenzen befüllen (Attribut 123: Standort)
- [ ] Scope/Subscope klären: eigene Objekttypen oder Attribut-basiert?

---

## Phase 3 — Procurement / Intake Workflow

### JSM Service Request Workflow

Ziel: Strukturierter Eingangskanal für neue Tool-/Service-Anfragen mit 4 Review-Stufen.

```
Ticket erstellt (Mitarbeiter braucht neues Tool)
    ↓
1. Business Review — Fachliche Notwendigkeit, Use Case, Alternativen
    ↓
2. Financial Review — Kosten, Budget, Vertragslaufzeit
    ↓
3. IT Review — Technische Integration, Sicherheit, Architektur
    ↓
4. Compliance Review — DORA-Relevanz, Datenschutz, Outsourcing-Prüfung
    ↓
Genehmigt → Asset wird in JSM angelegt → Sync ins GRC-Dashboard
```

### Zu klären

- [ ] JSM Service Request Type und Workflow konfigurieren
- [ ] Custom Fields für jede Review-Stufe definieren
- [ ] Automatische Klassifizierung bei Anlage (App-Typ, Criticality-Vorschlag)
- [ ] Integration: Genehmigte Assets automatisch als JSM Asset anlegen
- [ ] Evaluation der Kritikalität im Procurement-Prozess effizient gestalten

---

## Phase 4 — Vertiefung

### Workshop-Durchführung

- [ ] Workshop-Template in Confluence erstellen (6 Leitfragen)
- [ ] Scope-Workshops pro Bereich planen (DAO, IT-OPS, PD, LCM, etc.)
- [ ] IDV-Fälle identifizieren (Spreadsheets, Skripte, lokale Tools)
- [ ] SPOF-Identifikation für kritische Unterstützungsfunktionen
- [ ] Distributed Secrets Modellierung (Key-Splitting als eigenständige Assets)

### BSI-Baustein-Zuordnung

- [ ] BSI-Bausteine auf Asset-Ebene zuweisen (SYS.1.1, APP.3.2, INF.2, etc.)
- [ ] Anforderungsstufen setzen (basis/standard/erhöht)
- [ ] Maßnahmen-Tracking mit BSI- und DORA-Verknüpfung

### BCM (Business Continuity Management)

- [ ] BIA-Daten aus Excel integrieren (RTO, RPO, MTPD)
- [ ] Prozess-Abhängigkeiten aus BIA abbilden
- [ ] BCM-Pläne mit GRC-Dashboard verknüpfen

---

## Technische Schulden

- [ ] Vitest-Tests für alle Hooks und Seiten
- [ ] Supabase RLS-Policies für alle Tabellen
- [ ] Prisma Schema mit JSM-Sync-Tabellen aktualisieren
- [ ] Error Handling in sync-jira-assets Edge Function verbessern
