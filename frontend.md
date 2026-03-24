# Frontend-Regeln (geladen bei Arbeit in frontend/**)

Nutze ausschließlich shadcn/ui für UI-Primitives (Button, Dialog, Table, Form).
Schreibe alle Labels, Platzhalter, Fehlermeldungen und Tooltips auf Deutsch.
Verwende Tanstack Query (React Query) für Server-State, nicht useState für API-Daten.
Strukturiere Seiten als: Page → Layout → Feature-Komponenten → UI-Primitives.
Nutze Zod-Schemas für Formular-Validierung, leite TypeScript-Types per `z.infer<>` ab.
Halte Komponenten unter 150 Zeilen — extrahiere Logik in Custom Hooks.
Verwende `cn()` aus lib/utils für bedingte Tailwind-Klassen, keine ternären Strings.
