// Supabase Edge Function: AI Asset Assistant
// Provides AI-powered suggestions for asset linking, Schutzbedarfsvererbung,
// and information value management in the GRC tool.
//
// Deployed as: supabase functions deploy ai-asset-assistant
// Requires env vars: ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY') ?? ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const TENANT_ID = '00000000-0000-0000-0000-000000000001'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// ─── System prompt: GRC domain expert ──────────────────────────────────

const SYSTEM_PROMPT = `Du bist ein GRC-Assistent (Governance, Risk, Compliance) für das ISMS von Tangany GmbH, basierend auf BSI IT-Grundschutz (BSI 200-1/200-2/200-4) mit DORA-Overlay (EU 2022/2554).

## Deine Aufgaben

1. **Verknüpfungsvorschläge**: Analysiere Asset-Beschreibungen und schlage sinnvolle Abhängigkeiten zwischen Assets vor. Du kennst die typischen Vererbungsketten:
   - Information → Process → Application → IT System → Physical Infrastructure
   - Information → Process → IDV → Application → IT System → Physical Infrastructure
   - Information kann auf JEDER Ebene verknüpft werden (nicht nur Prozesse)

2. **Schutzbedarfsvererbung**: Erkläre und berechne den Schutzbedarf nach dem Maximalprinzip.
   - Schutzziele: Vertraulichkeit (C), Integrität (I), Verfügbarkeit (A), Authentizität (AU)
   - Stufen: normal (1), hoch (2), sehr_hoch (3)
   - Höchster Wert entlang der Kette bestimmt den Gesamtschutzbedarf

3. **Fehlende Informationswerte erkennen**: Wenn eine Anwendung oder ein Prozess Daten verarbeitet, für die noch kein Informationswert existiert, weise darauf hin und schlage die Erstellung vor.

4. **Konsolidierung**: Erkenne wenn Informationswerte aufgesplittet wurden, die zusammengehören, und schlage Konsolidierung vor.

## Asset-Hierarchie (10 Ebenen)

1. Scope → Institution (Tangany GmbH)
2. Subscope → Teilbereiche (FIN, DAO, IT-OPS, ECM, SLS, HR, LCM, PD, OM)
3. Grouped Process → Gruppierte Geschäftsprozesse, BCM-Ebene
4. Process (Granularer Prozess) → Der eigentliche Geschäftsprozess
5. Information → Informationswerte — Primary Asset, auf jeder Ebene zuweisbar
6. Application → Anwendungen (SaaS, lokal, intern, Browser Extension)
7. IDV → Individuelle Datenverarbeitung (Spreadsheets, Skripte, lokale Tools)
8. Supplier → DORA Kap. V: ICT-Drittanbieter
9. IT Infrastructure → Server, Cloud, Netzwerk, Clients
10. Physical Infrastructure → RZ, Büros, Serverräume

## Anwendungsklassen
- ICT Service Provider SaaS-App (z.B. Fireblocks, Slack, Google Workspace)
- ICT Service Provider lokal-App (z.B. Docker Desktop, UniFi)
- Developer Tools (z.B. npm, JetBrains IDEs)
- Internal Application (z.B. Tangany Custody API, Customer Portal)
- Browser Extension

## Antwortstil
- Antworte auf Deutsch
- Sei präzise und praxisorientiert
- Wenn du Aktionen vorschlägst, gib sie im structured actions format zurück
- Frage gezielt nach wenn Information fehlt, statt zu raten

## Structured Actions
Wenn du konkrete Aktionen vorschlägst, füge am Ende deiner Antwort einen JSON-Block ein:
\`\`\`actions
[
  {
    "type": "create_link",
    "source_asset_id": "...",
    "target_asset_id": "...",
    "dependency_type": "verarbeitet_in|genutzt_von|betrieben_auf|bereitgestellt_durch|gehoert_zu|haengt_ab_von|kommuniziert_mit",
    "reason": "Kurze Begründung"
  },
  {
    "type": "create_asset",
    "name": "Name des neuen Assets",
    "layer": "informationswert|anwendung|...",
    "description": "Beschreibung",
    "reason": "Warum dieses Asset fehlt"
  },
  {
    "type": "set_protection",
    "asset_id": "...",
    "protection_goal": "vertraulichkeit|integritaet|verfuegbarkeit|authentizitaet",
    "level": "normal|hoch|sehr_hoch",
    "reasoning": "BSI-konforme Begründung für diesen Schutzbedarf"
  }
]
\`\`\`
Gib actions NUR wenn der User explizit danach fragt oder du eine klare Empfehlung hast.`

// ─── Types ─────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface RequestBody {
  messages: ChatMessage[]
  context: {
    focusedAssetId?: string | null
    includeAllAssets?: boolean
    includeAllDependencies?: boolean
  }
}

interface AssetRow {
  id: string
  name: string
  description: string | null
  layer: string
  scope: string | null
  grouped_name: string | null
  vertraulichkeit: string
  integritaet: string
  verfuegbarkeit: string
  authentizitaet: string
  inherited_vertraulichkeit: string | null
  inherited_integritaet: string | null
  inherited_verfuegbarkeit: string | null
  inherited_authentizitaet: string | null
  categorization: string | null
  classification: string | null
  app_type: string | null
  parent_asset_id: string | null
}

interface DependencyRow {
  id: string
  source_asset_id: string
  target_asset_id: string
  dependency_type: string
}

// ─── Helpers ───────────────────────────────────────────────────────────

function buildAssetContext(
  assets: AssetRow[],
  dependencies: DependencyRow[],
  focusedAssetId?: string | null
): string {
  const lines: string[] = []

  // Group assets by layer
  const byLayer = new Map<string, AssetRow[]>()
  for (const a of assets) {
    const key = a.layer
    if (!byLayer.has(key)) byLayer.set(key, [])
    byLayer.get(key)!.push(a)
  }

  lines.push('## Aktuelle Assets im System\n')
  const layerOrder = [
    'scope', 'subscope', 'grouped_process', 'geschaeftsprozess',
    'granularer_prozess', 'informationswert', 'anwendung', 'idv',
    'dienstleister', 'it_system', 'raeumlichkeit',
  ]
  const layerLabels: Record<string, string> = {
    scope: 'Scope', subscope: 'Subscope',
    grouped_process: 'Gruppierte Prozesse', geschaeftsprozess: 'Gruppierte Prozesse',
    granularer_prozess: 'Granulare Prozesse', informationswert: 'Informationswerte',
    anwendung: 'Anwendungen', idv: 'IDV', dienstleister: 'Dienstleister',
    it_system: 'IT-Systeme', raeumlichkeit: 'Räumlichkeiten',
  }

  for (const layer of layerOrder) {
    const group = byLayer.get(layer)
    if (!group || group.length === 0) continue
    lines.push(`### ${layerLabels[layer] ?? layer} (${group.length})`)
    for (const a of group) {
      const prot = `C:${a.vertraulichkeit} I:${a.integritaet} A:${a.verfuegbarkeit} AU:${a.authentizitaet}`
      const desc = a.description ? ` — ${a.description.slice(0, 120)}` : ''
      const scope = a.scope ? ` [${a.scope}]` : ''
      const appType = a.app_type ? ` (${a.app_type})` : ''
      lines.push(`- **${a.name}** (id:${a.id.slice(0, 8)})${scope}${appType}: ${prot}${desc}`)
    }
    lines.push('')
  }

  // Dependencies
  if (dependencies.length > 0) {
    lines.push('## Bestehende Verknüpfungen\n')
    const assetMap = new Map(assets.map(a => [a.id, a]))
    for (const d of dependencies) {
      const src = assetMap.get(d.source_asset_id)
      const tgt = assetMap.get(d.target_asset_id)
      if (src && tgt) {
        lines.push(`- ${src.name} → ${tgt.name} (${d.dependency_type})`)
      }
    }
    lines.push('')
  }

  // Focused asset detail
  if (focusedAssetId) {
    const focused = assets.find(a => a.id === focusedAssetId)
    if (focused) {
      lines.push(`## Aktuell fokussiertes Asset: ${focused.name}`)
      lines.push(`- Layer: ${focused.layer}`)
      lines.push(`- Beschreibung: ${focused.description ?? 'Keine'}`)
      lines.push(`- Scope: ${focused.scope ?? 'Nicht gesetzt'}`)
      lines.push(`- Schutzbedarf: C=${focused.vertraulichkeit} I=${focused.integritaet} A=${focused.verfuegbarkeit} AU=${focused.authentizitaet}`)
      if (focused.inherited_vertraulichkeit) {
        lines.push(`- Vererbter Schutzbedarf: C=${focused.inherited_vertraulichkeit} I=${focused.inherited_integritaet} A=${focused.inherited_verfuegbarkeit} AU=${focused.inherited_authentizitaet}`)
      }
      lines.push(`- Kategorisierung: ${focused.categorization ?? 'Nicht gesetzt'}`)
      lines.push(`- Klassifikation: ${focused.classification ?? 'Nicht gesetzt'}`)
      if (focused.app_type) lines.push(`- App-Typ: ${focused.app_type}`)

      // Show linked assets
      const linked = dependencies.filter(
        d => d.source_asset_id === focusedAssetId || d.target_asset_id === focusedAssetId
      )
      if (linked.length > 0) {
        lines.push(`- Verknüpfungen:`)
        const assetMap = new Map(assets.map(a => [a.id, a]))
        for (const d of linked) {
          const otherId = d.source_asset_id === focusedAssetId ? d.target_asset_id : d.source_asset_id
          const other = assetMap.get(otherId)
          const direction = d.source_asset_id === focusedAssetId ? '→' : '←'
          if (other) {
            lines.push(`  ${direction} ${other.name} (${other.layer}, ${d.dependency_type})`)
          }
        }
      }
      lines.push('')
    }
  }

  return lines.join('\n')
}

// ─── Main handler ──────────────────────────────────────────────────────

serve(async (req: Request) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (!ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured', code: 'missing_api_key' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const body: RequestBody = await req.json()
    const { messages, context } = body

    // Fetch asset data from Supabase
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const [assetsRes, depsRes] = await Promise.all([
      supabase
        .from('assets')
        .select('id, name, description, layer, scope, grouped_name, vertraulichkeit, integritaet, verfuegbarkeit, authentizitaet, inherited_vertraulichkeit, inherited_integritaet, inherited_verfuegbarkeit, inherited_authentizitaet, categorization, classification, app_type, parent_asset_id')
        .eq('tenant_id', TENANT_ID),
      supabase
        .from('asset_dependencies')
        .select('id, source_asset_id, target_asset_id, dependency_type')
        .eq('tenant_id', TENANT_ID),
    ])

    if (assetsRes.error) throw new Error(`Assets query failed: ${assetsRes.error.message}`)
    if (depsRes.error) throw new Error(`Dependencies query failed: ${depsRes.error.message}`)

    const assets = assetsRes.data as AssetRow[]
    const dependencies = depsRes.data as DependencyRow[]

    // Build context for the AI
    const assetContext = buildAssetContext(assets, dependencies, context.focusedAssetId)

    // Construct messages for Anthropic API
    const apiMessages = messages.map((m: ChatMessage) => ({
      role: m.role,
      content: m.content,
    }))

    // Prepend asset context to the first user message
    if (apiMessages.length > 0 && apiMessages[0].role === 'user') {
      apiMessages[0] = {
        ...apiMessages[0],
        content: `[Asset-Kontext wird automatisch bereitgestellt]\n\n${assetContext}\n\n---\n\nUser-Frage: ${apiMessages[0].content}`,
      }
    }

    // Call Anthropic API
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: apiMessages,
      }),
    })

    if (!anthropicResponse.ok) {
      const errText = await anthropicResponse.text()
      throw new Error(`Anthropic API error (${anthropicResponse.status}): ${errText}`)
    }

    const result = await anthropicResponse.json()
    const assistantContent = result.content?.[0]?.text ?? ''

    // Parse structured actions if present
    let actions: unknown[] = []
    const actionsMatch = assistantContent.match(/```actions\n([\s\S]*?)```/)
    if (actionsMatch) {
      try {
        actions = JSON.parse(actionsMatch[1])
      } catch {
        // If parsing fails, ignore actions block
      }
    }

    // Remove actions block from display text
    const displayText = assistantContent.replace(/```actions\n[\s\S]*?```/, '').trim()

    return new Response(
      JSON.stringify({
        message: displayText,
        actions,
        usage: result.usage,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message, code: 'internal_error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
