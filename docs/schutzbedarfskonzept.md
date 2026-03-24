# Schutzbedarfskonzept — Athereon-Vererbungsmodell für Tangany GRC

> Referenz: BSI 200-2 Strukturanalyse, BSI IT-Grundschutz, DORA (EU 2022/2554)
> Stand: 2026-03-23
> Status: Konzeptphase — Grundlage für GRC-Dashboard-Implementation

---

## 1. Grundprinzip der Schutzbedarfsbewertung

Schutzanforderungen werden für jeden einzelnen **Informationswert** (Information Value) individuell definiert. Diese Anforderungen werden entlang der Asset-Hierarchie an die zugehörigen Assets vererbt — an Anwendungen (Applications), IT-Systeme (IT Systems), Lieferanten (Supplier) und Einrichtungen (Facilities), die mit Geschäftsprozessen verknüpft sind.

Das zentrale Prinzip ist das **Maximalprinzip**: Jeder Prozess trägt automatisch die aggregierten, also die höchsten Schutzanforderungen aller seiner darunterliegenden Assets. Wenn eine von drei Anwendungen innerhalb eines Prozesses einen höheren Vertraulichkeitsbedarf hat als die anderen beiden, erhält der Prozess als Ganzes den höchsten dieser Werte.

### Schutzziele und Stufen

Jeder Informationswert wird nach vier Schutzzielen bewertet:

| Schutzziel | Kürzel | Beschreibung |
|---|---|---|
| Vertraulichkeit | C | Schutz vor unberechtigtem Zugriff |
| Integrität | I | Schutz vor unberechtigter Veränderung |
| Verfügbarkeit | A | Sicherstellung der Nutzbarkeit bei Bedarf |
| Authentizität | AU | Echtheit und Überprüfbarkeit einer Identität, Nachricht oder Datenquelle |

Jedes Schutzziel erhält eine der drei Stufen:

| Stufe | Wert | Bedeutung |
|---|---|---|
| normal | 1 | Schadensauswirkungen sind begrenzt und überschaubar |
| hoch | 2 | Schadensauswirkungen können beträchtlich sein |
| sehr_hoch | 3 | Schadensauswirkungen können existenzbedrohend oder katastrophal sein |

---

## 2. Primäre und Sekundäre Assets

Die Asset-Struktur unterscheidet zwischen Primary Assets und Secondary Assets. Diese Unterscheidung ist grundlegend für die Vererbungslogik.

### Primary Assets (Schutzgegenstand)

- **Prozesse (Processes)**: Geschäftsprozesse, die Informationswerte nutzen und verarbeiten (z.B. Transaction Management, HR-Onboarding)
- **Informationen (Information Values)**: Die eigentlichen Werte — personenbezogene Daten, Private Keys, Login-Daten, Transaktionsdaten

### Secondary Assets (unterstützende Infrastruktur)

- **Applikationen (Applications)**: Software-Anwendungen die im Prozess eingesetzt werden (z.B. Personio, Fireblocks, Jira)
- **IDV (Individuelle Datenverarbeitung)**: Spreadsheets, Skripte, lokale Tools die Geschäftsdaten verarbeiten
- **Dienstleister (Supplier)**: ICT-Drittanbieter gemäß DORA Kap. V
- **IT-Systeme (IT Infrastructure)**: Server, Laptops, Cloud-Infrastruktur, Datenbanken
- **Räumlichkeiten (Physical Infrastructure)**: Serverräume, Büros, Rechenzentren

---

## 3. Granulare Schutzbedarfsdefinition auf jeder Asset-Ebene

Ein zentrales Merkmal des Athereon-Modells: Informationswerte werden **nicht nur auf Prozessebene** zugewiesen, sondern auf **jeder einzelnen Asset-Ebene** separat:

- Prozesse haben eigene zugewiesene Informationswerte
- Applikationen haben eigene zugewiesene Informationswerte
- IT-Systeme haben eigene zugewiesene Informationswerte
- Facilities haben eigene zugewiesene Informationswerte

Dadurch können sich zwei Anwendungen innerhalb desselben Prozesses in ihrem Schutzbedarf unterscheiden, weil ihnen unterschiedliche Informationswerte zugeordnet sind.

### Beispiel

Der Prozess "Transaction Management" hat zwei Anwendungen:

- **Anwendung A** verarbeitet Private Keys → Vertraulichkeit: **sehr hoch**
- **Anwendung B** verarbeitet allgemeine Transaktionslogs → Vertraulichkeit: **normal**

Der Prozess "Transaction Management" erbt den Maximalwert → Vertraulichkeit: **sehr hoch**. Aber die einzelnen Anwendungen behalten ihre spezifischen, granularen Schutzbedarfswerte.

---

## 4. Die zehn Asset-Ebenen (Tangany-Modell)

Das Athereon-Basismodell definiert 7 Typen. Für Tangany erweitern wir um Grouped Process, IDV und Supplier zu insgesamt 10 Ebenen:

### Vollständige Hierarchie

```
Scope (Institution: Tangany GmbH)
  └─ Subscope (FIN, DAO, IT-OPS, ECM, SLS, HR, LCM, PD, OM)
       └─ Grouped Process (FIN - SP - Finance Process)
            └─ Granular Process / Process (Invoicing to partners)
                 ├─ Information (Private Keys, Login-Daten, …)
                 ├─ Application (Fireblocks, Slack, …)
                 ├─ IDV (Settlement Sheets, Skripte, …)
                 ├─ Supplier (kommt später)
                 ├─ IT Infrastructure (Azure Key Vault, Laptop, …)
                 └─ Physical Infrastructure (Server Room, Data Center, …)
```

### Mapping-Tabelle JSM ↔ Athereon

| Nr. | Athereon-Ebene | JSM-Objekttyp | Anzahl | Beschreibung |
|---|---|---|---|---|
| 1 | **Scope** | Scope-Attribut auf GP (z.B. "Tangany GmbH") | 1 | Die Institution — gesamter Informationsverbund, übergreifender ISMS-Rahmen |
| 2 | **Subscope** | Scope-Attribut-Werte (FIN, DAO, IT-OPS, …) | 9 | Teilmenge des Gesamtscopes — ganzheitliche Sicht auf Unternehmensstruktur |
| 3 | **Grouped Process** | Geschaeftsprozess (JSM Typ 5) | 70 | Gruppierte Geschäftsprozesse — Aggregationsebene unterhalb Subscope |
| 4 | **Process** | Granularer Prozess (JSM Typ 6) | 207 | Der eigentliche Geschäftsprozess im Athereon-Sinne — Primary Asset |
| 5 | **Information** | Informationswert (JSM Typ 7) | 90 | Das Schutzgut — Primary Asset, auf jeder Ebene zuweisbar |
| 6 | **Application** | Anwendung (JSM Typ 8) | 83 | Software im Prozess — mehrere Klassen (SaaS, lokal, intern, etc.) |
| 7 | **IDV** | *noch anzulegen* | tbd | Individuelle Datenverarbeitung (Spreadsheets, Skripte, lokale Tools) |
| 8 | **Supplier** | Dienstleister (JSM Typ 9) | 0 | ICT-Drittanbieter gemäß DORA Kap. V — kommt später |
| 9 | **IT Infrastructure** | IT-System (JSM Typ 10) | 52 | Zugrunde liegende IT-Infrastruktur (Server, Cloud, Datenbanken) |
| 10 | **Physical Infrastructure** | Raeumlichkeit (JSM Typ 11) | 13 | Räume und Einrichtungen (Serverräume, Büros, Rechenzentren) |

### Wichtig: Mapping-Klarstellung

- **Scope** = Die Institution selbst (Tangany GmbH) — nicht ein JSM-Objekttyp, sondern der übergeordnete Rahmen
- **Subscope** = Die Scope-Werte (FIN, DAO, IT-OPS, etc.) — Attribute auf den Geschäftsprozessen
- **Grouped Process** = Der "Geschäftsprozess" in JSM (z.B. "FIN - CSP - Finance Process") — Aggregationsebene
- **Process** = Der "Granulare Prozess" in JSM (z.B. "Invoicing to partners") — der eigentliche Prozess im Athereon-Sinne

### Anwendungs-Klassen

Anwendungen werden in folgende Klassen unterteilt:

| Klasse | Beschreibung | Beispiele |
|---|---|---|
| ICT Service Provider SaaS-App | Extern gehostete Cloud-Dienste | Fireblocks, Slack, Google Workspace |
| ICT Service Provider lokal-App | Lokal installierte Drittanbieter-Software | Docker Desktop, UniFi, Visual Studio Code |
| Developer Tools | Entwicklungswerkzeuge | npm, Google Recaptcha, JetBrains IDEs |
| Internal Application | Intern entwickelte Produkte/APIs | Tangany Custody API, Customer Portal |
| Browser Extension | Browser-basierte Erweiterungen | *noch zu erfassen* |

### IDV-Typen (Individuelle Datenverarbeitung)

Bei Tangany existieren folgende IDV-Kategorien:

| IDV-Typ | Beschreibung | Beispiele |
|---|---|---|
| Spreadsheets | Excel/Google Sheets mit Makros, Formeln, geschäftskritischen Daten | Settlement Sheets, Billing Sheets, Transfer-Out Tracking |
| Skripte | Python, Node.js, Bash-Skripte für Automatisierung/Datenverarbeitung | Migrations-Skripte, Alerting Bots, Datenaufbereitung |
| Sonstige | Weitere individuelle Tools | Retool-Dashboards, lokale Datenbanken |

---

## 5. Verknüpfungslogik und Eltern-Kind-Beziehungen

Die Verknüpfung der Assets folgt einer klaren hierarchischen Logik:

**Schritt 1:** Jedes Informations-Asset wird als Parent an einen oder mehrere Prozesse geknüpft. Dadurch erhält der Prozess den Schutzbedarf der Information.

**Schritt 2:** Alle Applikationen, die in einem Prozess genutzt werden, werden als Parent zu diesem Prozess hinzugefügt.

**Schritt 3:** Die Applikationen werden weiter mit ihrer IT-Infrastruktur und physischen Infrastruktur verknüpft.

### Verknüpfungsregeln für Applikationen

1. Applikationen können als Parent **direkt an IT-Infrastruktur** geknüpft werden
2. Applikationen können als Parent **an andere Applikationen** geknüpft werden (mehrschichtige Struktur)

### Beispiel: HR App (Personio)

```
Personio (Application)
├── Browser (Application) ← App-zu-App-Verknüpfung
├── Laptop (IT Infrastructure)
└── Other SaaS Cloud (IT Infrastructure)
```

### Pflichtverknüpfung

Jede IT-Infrastruktur **muss** mit einer physischen Infrastruktur verbunden sein. Bei Cloud-Diensten ist das ein Rechenzentrum des Cloud-Providers (z.B. "Data Center - Microsoft", "Data Center - Google").

---

## 6. Vererbungslogik und typische Asset-Ketten

### a) Standard Business Application Chain (sehr häufig)

```
Information → Process → Application → IT System → Facility
```

Standardfluss in den meisten digitalen Geschäftsprozessen bei Tangany.

### b) Minimal Physical Process Chain (sehr selten)

```
Information → Process → Facility
```

Rein physische Prozesse ohne IT-Bezug (z.B. physische Zugangskontrolle Vault).

### c) Infrastructure-Oriented Process Chain (gelegentlich)

```
Information → Process → IT System → Facility
```

Hardwareaustausch oder IT-Asset-Handling ohne Applikation.

### d) IDV Without Applications (sehr selten)

```
Information → Process → IDV → IT System → Facility
```

Individuelle Datenverarbeitungstools die direkt auf IT-Systemen laufen.

### e) IDV With Applications (erwartet für alle IDV-Fälle)

```
Information → Process → IDV → Application → IT System → Facility
```

Typisches Setup für IDV mit Applikationsanbindung (z.B. Google Sheet → Google Workspace → SaaS Cloud → Data Center Google).

### Vererbungsrichtung

Die Vererbung funktioniert in **zwei Richtungen**:

1. **Abwärts (Kaskadierung):** Informationswerte definieren den Schutzbedarf und dieser kaskadiert entlang der Kette zu den sekundären Assets
2. **Aufwärts (Aggregation):** Jeder Prozess aggregiert per Maximalprinzip den höchsten Wert aller darunterliegenden Assets

---

## 7. Klassifizierung kritischer Funktionen gemäß DORA

### 7.1 Prozesskategorisierung

| Kategorie | Kürzel | Beschreibung |
|---|---|---|
| Kernprozess | CP | Primäre wertschöpfende Prozesse |
| Kritischer Unterstützungsprozess | CSP | Unterstützt Kernprozesse unmittelbar, Ausfall = kritisch |
| Unterstützungsprozess | SP | Allgemeine unterstützende Prozesse |
| Management-Prozess | MG | Übergeordnete Steuerungs-/Führungsprozesse |
| Abhängigkeiten | DEP | Externe oder interne Abhängigkeiten |

### 7.2 Asset-Klassifikation (DORA Criticality Rating)

| Klassifikation | Umfasst | Schutzbedarf |
|---|---|---|
| Very High | Alle Kernprozesse (important), kritische und wichtige Funktionen (critical), SPOF kritischer Unterstützungsfunktionen | Sehr hoch — höchste Priorität |
| High | Zusätzliche kritische Prozesse und Funktionen über den Kernbereich hinaus | Hoch |
| Normal | Zusätzliche Prozesse ohne kritische Einstufung | Normal |

Die Prozesskategorisierung bestimmt:
- **"all core processes (important)"** → Very High
- **"critical and important functions (critical)"** → Very High
- **SPOF kritischer Unterstützungsfunktionen** → Very High (gesondert berücksichtigt)

---

## 8. Schutzanforderungen für verteilte Geheimnisse (Distributed Secrets)

Private Schlüssel (Keys) werden bei Tangany in mehrere Teile aufgespalten und auf verschiedene Individuen verteilt. Mindestens zwei Personen sind gemeinsam erforderlich, um auf den Private Key für Transaktionen zuzugreifen.

Diese Aufteilung beeinflusst die Schutzbedarfsbewertung: Die einzelnen Teile stellen jeweils **eigenständige Assets** mit eigenen Schutzanforderungen dar. Relevante Informationswerte:

- 2FA Secrets (Seeds & Recovery Codes)
- Seeds Ledger
- Encryption Keys - Data at Rest
- Encryption Keys (Data in Transit)
- SSH Keys (Privileged Systems)

---

## 9. Anforderungen für die Gruppierung von Assets

Gemäß BSI IT-Grundschutz können Assets gruppiert werden, wenn **alle** folgenden Bedingungen gleichzeitig erfüllt sind:

1. **Ähnliche Schutzanforderungen:** Identische oder sehr ähnliche C/I/A-Anforderungen
2. **Homogene Funktionalität:** Gleiche oder sehr ähnliche Funktionen
3. **Identische Bedrohungen und Schwachstellen:** Gleiche Bedrohungstypen und ähnliche Schwachstellen
4. **Einheitliche Konfiguration und Verwaltung:** Gleiche Konfiguration und Administration
5. **Gemeinsame physische Bedingungen:** Gleicher physischer Standort und gleiche Sicherheitsmaßnahmen

---

## 10. Workshop-Methodik für Asset-Identifikation

Workshops mit Fachteams stellen eine konsistente, auditierbare Asset-Identifikation sicher. Dokumentation erfolgt in Confluence.

### Leitfragen

| Nr. | Frage | Ziel |
|---|---|---|
| 1 | Welche Informationsassets nutzen Sie in diesem Prozess? | Identifikation aller Informationswerte (Login-Daten, Mitarbeiterdaten, Transaktionsdaten) |
| 2 | Welche Applikationen werden in diesem Prozess eingesetzt? | Identifikation geschäftskritischer Software (Fireblocks, Jira, CRM) |
| 3 | Welche IT-Systeme benötigen die identifizierten Anwendungen? | Beziehungen zu Azure, Datenbanken, Servern |
| 4 | Gibt es IT-Systeme ohne Anwendungsbezug im Prozess? | Datei-Server, Terminal-Server, lokale Systeme, Skripte |
| 5 | Welche Räume/Standorte sind für den Prozess erforderlich? | Serverräume, Büros, Archive |
| 6 | Gibt es physisch gebundene IT-Systeme im Raum? | Infrastrukturabhängigkeiten bis zur physischen Ebene kaskadieren |

---

## 11. Systemarchitektur: JSM + GRC-Dashboard

### JSM = Single Point of Truth für Asset-Stammdaten

- Asset-Name, Typ, Gruppierung, Kategorisierung
- Grundlegende Klassifizierung (App-Typ, Schutzniveau, etc.)
- Parent-Referenzen (Granularer Prozess → Geschäftsprozess)

### GRC-Dashboard = Schutzbedarfs-Engine

- Informationswert-Zuweisung auf **jeder Asset-Ebene**
- Abhängigkeitsketten definieren und visualisieren
- Vererbungsberechnung (Maximalprinzip) automatisch ausführen
- DORA Criticality Rating berechnen
- UX: Für User machbar, einfach zu handhaben, Abhängigkeiten sichtbar

### Sync-Flow

```
JSM Assets (Stammdaten)
    ↓ Supabase Edge Function (sync-jira-assets)
GRC-Dashboard Supabase DB
    ↓ Vererbungs-Engine
Berechneter Schutzbedarf pro Asset (C/I/A × Stufe)
```

---

## 12. Offene Punkte / Backlog

| Thema | Status | Beschreibung |
|---|---|---|
| IDV-Objekttyp in JSM anlegen | Offen | Spreadsheets, Skripte, lokale Tools als eigener Objekttyp |
| Dienstleister importieren | Offen | Mit Anwendungen verknüpfen, DORA-Felder befüllen |
| Procurement-Workflow (JSM Intake) | Konzept | Business → Financial → IT → Compliance Review für neue Tools |
| Scope/Subscope-Typen in JSM | Zu klären | Eigene Objekttypen oder Attribut-basiert? |
| C/I/A-Attribute in JSM | Zu klären | Sollen Basis-CIA-Werte schon in JSM gepflegt werden? |
| Workshop-Durchführung | Planung | Asset-Identifikation mit Fachteams nach Leitfragen |
| SPOF-Identifikation | Offen | Single Points of Failure für kritische Unterstützungsfunktionen |
| Distributed Secrets Modellierung | Offen | Key-Splitting als eigenständige Assets abbilden |
| App-zu-App-Referenzen in JSM | Offen | Übergeordnete Anwendung (Attr 122) nutzen |
| IT-System → Räumlichkeit Referenzen | Offen | Standort (Attr 123) befüllen |
