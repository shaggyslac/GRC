# Backend-Regeln (geladen bei Arbeit in backend/**)

Schreibe jede Migration als eigene Datei mit beschreibendem Namen.
Teste RLS-Policies mit mindestens 2 Tenants: erlaubter und verweigerter Zugriff.
Erstelle DB-Trigger für `updated_at` automatisch bei jeder neuen Tabelle.
Schreibe Audit-Log-Trigger für: assets, measures, controls, risk_assessments.
Nutze Supabase Edge Functions für Geschäftslogik, nicht DB-Funktionen.
Validiere alle Edge-Function-Inputs mit Zod-Schema.
Implementiere Schutzbedarfs-Vererbung als DB-Funktion mit rekursiver CTE.
Berechne Vererbung bei jeder Änderung an Asset-Abhängigkeiten neu (Trigger).
