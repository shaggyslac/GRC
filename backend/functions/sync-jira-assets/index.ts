// Supabase Edge Function: sync-jira-assets
// Synchronizes assets from Jira Service Management (Assets/Insight)
// into the GRC-Tool assets table. JSM is the Single Point of Truth.
//
// Required Supabase Secrets:
//   JIRA_BASE_URL        = https://ctasdemir1990.atlassian.net
//   JIRA_USER_EMAIL      = c.tasdemir1990@gmail.com
//   JIRA_API_TOKEN        = <your-api-token>
//   JIRA_WORKSPACE_ID    = 0bbd2657-692b-40c8-b8f4-04017f2d1d7b
//   SUPABASE_SERVICE_ROLE_KEY = <from supabase dashboard>

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3'

// ─── Types ───────────────────────────────────────────────────────────

// Maps JSM object type names → asset_layer enum values in Supabase
const AssetLayerMap: Record<string, string> = {
  // Grouped Process (JSM Type 5)
  'Geschäftsprozess': 'grouped_process',
  'Geschaeftsprozess': 'grouped_process',
  'Business Process': 'grouped_process',
  // Granular Process (JSM Type 6)
  'Granularer Prozess': 'granularer_prozess',
  'Sub Process': 'granularer_prozess',
  // Information Value (JSM Type 7)
  'Informationswert': 'informationswert',
  'Information Asset': 'informationswert',
  // Application (JSM Type 8)
  'Anwendung': 'anwendung',
  'Application': 'anwendung',
  // IDV (JSM Type — to be created)
  'IDV': 'idv',
  // Supplier (JSM Type 9)
  'Dienstleister': 'dienstleister',
  'Service Provider': 'dienstleister',
  'ICT Provider': 'dienstleister',
  // IT System (JSM Type 10)
  'IT-System': 'it_system',
  'IT System': 'it_system',
  'Server': 'it_system',
  'Network': 'it_system',
  'Client': 'it_system',
  // Physical Infrastructure (JSM Type 11)
  'Räumlichkeit': 'raeumlichkeit',
  'Raeumlichkeit': 'raeumlichkeit',
  'Location': 'raeumlichkeit',
  'Room': 'raeumlichkeit',
}

const DEFAULT_LAYER = 'it_system'

// JSM attribute IDs per object type for metadata extraction
// Type 5 (Geschaeftsprozess/Grouped Process)
// Type 6 (Granularer Prozess/Process)
// Type 7 (Informationswert)
// Type 8 (Anwendung)
// Type 9 (Dienstleister)
// Type 10 (IT-System)
// Type 11 (Raeumlichkeit)

// Input validation
const RequestSchema = z.object({
  tenant_id: z.string().uuid(),
  schema_id: z.string().optional(), // JSM Assets object schema ID
  object_type_id: z.string().optional(), // Specific object type to sync
  dry_run: z.boolean().optional().default(false),
})

// ─── Jira Assets API Client ─────────────────────────────────────────

interface JiraConfig {
  baseUrl: string
  email: string
  apiToken: string
  workspaceId: string
}

interface JiraObject {
  id: string
  label: string
  objectKey: string
  objectType: {
    id: string
    name: string
  }
  attributes: Array<{
    id: string
    objectTypeAttributeId: string
    objectTypeAttribute?: {
      id: string
      name: string
    }
    objectAttributeValues: Array<{
      value: string
      displayValue?: string
      searchValue?: string
      referencedType?: boolean
      referencedObject?: {
        id: string
        label: string
        objectKey: string
      }
    }>
  }>
}

function buildAuthHeader(config: JiraConfig): string {
  const credentials = btoa(`${config.email}:${config.apiToken}`)
  return `Basic ${credentials}`
}

/**
 * Fetches all Jira objects matching an AQL query with proper pagination.
 * JSM AQL API caps at 25 results per page — startAt and maxResults must
 * be passed as URL query parameters, NOT in the request body.
 */
async function fetchJiraObjects(
  config: JiraConfig,
  aql: string,
): Promise<JiraObject[]> {
  const baseUrl = `${config.baseUrl}/gateway/api/jsm/assets/workspace/${config.workspaceId}/v1/object/aql`
  const pageSize = 25
  let startAt = 0
  const allObjects: JiraObject[] = []

  while (true) {
    const url = `${baseUrl}?startAt=${startAt}&maxResults=${pageSize}`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': buildAuthHeader(config),
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        qlQuery: aql,
        includeAttributes: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(
        `Jira Assets API error (${response.status}): ${errorText}`
      )
    }

    const data = await response.json()
    const values: JiraObject[] = data.values ?? []
    allObjects.push(...values)

    // If we got fewer than pageSize results, we've reached the end
    if (values.length < pageSize) {
      break
    }

    startAt += pageSize
  }

  return allObjects
}

async function fetchObjectTypes(
  config: JiraConfig,
  schemaId: string,
): Promise<Array<{ id: string; name: string; parentObjectTypeId?: string }>> {
  const url = `${config.baseUrl}/gateway/api/jsm/assets/workspace/${config.workspaceId}/v1/objectschema/${schemaId}/objecttypes`

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': buildAuthHeader(config),
      'Accept': 'application/json',
    },
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(
      `Jira Object Types API error (${response.status}): ${errorText}`
    )
  }

  const data = await response.json()
  return data.values ?? data ?? []
}

// ─── Attribute Extraction Helpers ────────────────────────────────────

function getAttributeValue(obj: JiraObject, attrName: string): string | null {
  const attr = obj.attributes?.find(
    (a) => a.objectTypeAttribute?.name?.toLowerCase() === attrName.toLowerCase()
  )
  if (!attr || !attr.objectAttributeValues?.length) return null
  return attr.objectAttributeValues[0].displayValue
    ?? attr.objectAttributeValues[0].value
    ?? null
}

function getAttributeById(obj: JiraObject, attrId: string): string | null {
  const attr = obj.attributes?.find(
    (a) => a.objectTypeAttributeId === attrId || a.id === attrId || a.objectTypeAttribute?.id === attrId
  )
  if (!attr || !attr.objectAttributeValues?.length) return null
  return attr.objectAttributeValues[0].displayValue
    ?? attr.objectAttributeValues[0].value
    ?? null
}

function getReferencedObjectId(obj: JiraObject, attrName: string): string | null {
  const attr = obj.attributes?.find(
    (a) => a.objectTypeAttribute?.name?.toLowerCase() === attrName.toLowerCase()
  )
  if (!attr || !attr.objectAttributeValues?.length) return null
  return attr.objectAttributeValues[0].referencedObject?.id ?? null
}

function getReferencedObjectById(obj: JiraObject, attrId: string): string | null {
  const attr = obj.attributes?.find(
    (a) => a.objectTypeAttributeId === attrId || a.id === attrId || a.objectTypeAttribute?.id === attrId
  )
  if (!attr || !attr.objectAttributeValues?.length) return null
  return attr.objectAttributeValues[0].referencedObject?.id ?? null
}

function resolveLayer(objectTypeName: string | undefined | null): string {
  if (!objectTypeName) return DEFAULT_LAYER
  // Try exact match first, then case-insensitive partial match
  if (AssetLayerMap[objectTypeName]) {
    return AssetLayerMap[objectTypeName]
  }

  const lowerName = objectTypeName.toLowerCase()
  for (const [key, value] of Object.entries(AssetLayerMap)) {
    if (lowerName.includes(key.toLowerCase())) {
      return value
    }
  }

  return DEFAULT_LAYER
}

// ─── Metadata Extraction per Object Type ─────────────────────────────

interface AssetMetadata {
  scope: string | null
  categorization: string | null
  classification: string | null
  grouped_name: string | null
  app_type: string | null
  protection_level_label: string | null
  jira_object_key: string | null
}

/**
 * Extracts metadata fields from JSM object attributes based on object type.
 * Each object type has different relevant attributes (by ID).
 */
function extractMetadata(obj: JiraObject): AssetMetadata {
  const typeId = obj.objectType?.id
  const meta: AssetMetadata = {
    scope: null,
    categorization: null,
    classification: null,
    grouped_name: null,
    app_type: null,
    protection_level_label: null,
    jira_object_key: obj.objectKey ?? null,
  }

  switch (typeId) {
    case '5': // Geschaeftsprozess (Grouped Process)
      meta.scope = getAttributeById(obj, '102')           // Scope (FIN, DAO, IT-OPS, etc.)
      meta.categorization = getAttributeById(obj, '103')  // Kategorisierung (CP, CSP, SP, MG)
      break

    case '6': // Granularer Prozess (Process)
      meta.categorization = getAttributeById(obj, '105')  // Kategorisierung
      break

    case '7': // Informationswert (Information)
      meta.grouped_name = getAttributeById(obj, '111')    // Gruppierter Informationswert
      meta.classification = getAttributeById(obj, '110')  // Klassifizierung
      break

    case '8': // Anwendung (Application)
      meta.app_type = getAttributeById(obj, '113')        // App-Typ
      meta.grouped_name = getAttributeById(obj, '114')    // Gruppierte Anwendung
      break

    case '9': // Dienstleister (Supplier)
      // Currently no extra metadata beyond name/description
      break

    case '10': // IT-System (IT Infrastructure)
      meta.grouped_name = getAttributeById(obj, '117')    // Gruppiertes IT-System
      meta.protection_level_label = getAttributeById(obj, '118') // Schutzniveau
      break

    case '11': // Raeumlichkeit (Physical Infrastructure)
      meta.categorization = getAttributeById(obj, '120')  // Kategorisierung
      break
  }

  return meta
}

/**
 * Resolves all parent reference attribute IDs per object type.
 * Returns an array of referenced Jira object IDs (parents).
 */
function extractParentJiraIds(obj: JiraObject): string[] {
  const typeId = obj.objectType?.id
  const parents: string[] = []

  switch (typeId) {
    case '6': {
      // Granularer Prozess → Übergeordneter Prozess (attr 121, ref to type 5)
      const parentId = getReferencedObjectById(obj, '121')
      if (parentId) parents.push(parentId)
      break
    }
    case '8': {
      // Anwendung → Übergeordnete Anwendung (attr 122, ref to type 8)
      const parentId = getReferencedObjectById(obj, '122')
      if (parentId) parents.push(parentId)
      break
    }
    case '10': {
      // IT-System → Standort (attr 123, ref to type 11)
      const parentId = getReferencedObjectById(obj, '123')
      if (parentId) parents.push(parentId)
      break
    }
  }

  return parents
}

// ─── Sync Logic ──────────────────────────────────────────────────────

interface SyncResult {
  created: number
  updated: number
  unchanged: number
  errors: string[]
  total_jira_objects: number
  pages_fetched: number
}

async function syncAssets(
  jiraConfig: JiraConfig,
  supabaseUrl: string,
  serviceRoleKey: string,
  tenantId: string,
  schemaId?: string,
  objectTypeId?: string,
  dryRun = false,
): Promise<SyncResult> {
  // Use service role client to bypass RLS
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const result: SyncResult = {
    created: 0,
    updated: 0,
    unchanged: 0,
    errors: [],
    total_jira_objects: 0,
    pages_fetched: 0,
  }

  // Build AQL query
  let aql = 'objectType != null' // Fetch all objects
  if (objectTypeId) {
    aql = `objectTypeId = ${objectTypeId}`
  } else if (schemaId) {
    aql = `objectSchemaId = ${schemaId}`
  }

  // Fetch objects from Jira Assets (with automatic pagination)
  let jiraObjects: JiraObject[]
  try {
    jiraObjects = await fetchJiraObjects(jiraConfig, aql)
  } catch (error) {
    result.errors.push(`Failed to fetch Jira objects: ${(error as Error).message}`)
    return result
  }

  result.total_jira_objects = jiraObjects.length
  result.pages_fetched = Math.ceil(jiraObjects.length / 25)

  if (dryRun) {
    return result
  }

  // Build a map of jira_asset_id -> existing asset for fast lookup
  const { data: existingAssets } = await supabase
    .from('assets')
    .select('id, jira_asset_id, name, layer, description, scope, categorization, classification, grouped_name, app_type, protection_level_label, jira_object_key')
    .eq('tenant_id', tenantId)
    .not('jira_asset_id', 'is', null)

  const existingMap = new Map<string, {
    id: string
    name: string
    layer: string
    description: string | null
    scope: string | null
    categorization: string | null
    classification: string | null
    grouped_name: string | null
    app_type: string | null
    protection_level_label: string | null
    jira_object_key: string | null
  }>()
  for (const asset of existingAssets ?? []) {
    if (asset.jira_asset_id) {
      existingMap.set(asset.jira_asset_id, asset)
    }
  }

  // First pass: upsert all assets (without parent references)
  const jiraIdToSupabaseId = new Map<string, string>()

  for (const obj of jiraObjects) {
    const jiraId = obj.id.toString()
    const name = obj.label ?? `Unknown (${jiraId})`
    const layer = resolveLayer(obj.objectType?.name)
    // Description attribute IDs: Type5=101, Type6=104, Type7=108, Type8=112, Type9=115, Type10=116, Type11=119
    const descAttrIds = ['101', '104', '108', '112', '115', '116', '119']
    let description: string | null = null
    for (const did of descAttrIds) {
      description = getAttributeById(obj, did)
      if (description) break
    }
    const meta = extractMetadata(obj)

    const assetData = {
      name,
      layer,
      description,
      scope: meta.scope,
      categorization: meta.categorization,
      classification: meta.classification,
      grouped_name: meta.grouped_name,
      app_type: meta.app_type,
      protection_level_label: meta.protection_level_label,
      jira_object_key: meta.jira_object_key,
    }

    try {
      const existing = existingMap.get(jiraId)

      if (existing) {
        // Check if anything changed
        const changed =
          existing.name !== name ||
          existing.layer !== layer ||
          existing.description !== description ||
          existing.scope !== meta.scope ||
          existing.categorization !== meta.categorization ||
          existing.classification !== meta.classification ||
          existing.grouped_name !== meta.grouped_name ||
          existing.app_type !== meta.app_type ||
          existing.protection_level_label !== meta.protection_level_label ||
          existing.jira_object_key !== meta.jira_object_key

        if (changed) {
          const { data, error } = await supabase
            .from('assets')
            .update(assetData)
            .eq('id', existing.id)
            .select('id')
            .single()

          if (error) throw error
          jiraIdToSupabaseId.set(jiraId, data.id)
          result.updated++
        } else {
          jiraIdToSupabaseId.set(jiraId, existing.id)
          result.unchanged++
        }
      } else {
        // Create new asset
        const { data, error } = await supabase
          .from('assets')
          .insert({
            tenant_id: tenantId,
            created_by: '00000000-0000-0000-0000-000000000000', // system user
            jira_asset_id: jiraId,
            vertraulichkeit: 'normal',
            integritaet: 'normal',
            verfuegbarkeit: 'normal',
            authentizitaet: 'normal',
            ...assetData,
          })
          .select('id')
          .single()

        if (error) throw error
        jiraIdToSupabaseId.set(jiraId, data.id)
        result.created++
      }
    } catch (error) {
      result.errors.push(
        `Error syncing asset "${name}" (Jira ID: ${jiraId}): ${(error as Error).message}`
      )
    }
  }

  // Second pass: resolve parent references from JSM object references
  for (const obj of jiraObjects) {
    const jiraId = obj.id.toString()
    const supabaseId = jiraIdToSupabaseId.get(jiraId)
    if (!supabaseId) continue

    const parentJiraIds = extractParentJiraIds(obj)

    if (parentJiraIds.length > 0) {
      // Use the first parent reference as the primary parent
      const parentJiraId = parentJiraIds[0]
      const parentSupabaseId = jiraIdToSupabaseId.get(parentJiraId)
      if (parentSupabaseId) {
        try {
          await supabase
            .from('assets')
            .update({ parent_asset_id: parentSupabaseId })
            .eq('id', supabaseId)
        } catch (error) {
          result.errors.push(
            `Error setting parent for "${obj.label}" (Jira ID ${jiraId}): ${(error as Error).message}`
          )
        }
      }
    }
  }

  return result
}

// ─── Edge Function Handler ───────────────────────────────────────────

Deno.serve(async (req: Request) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    )
  }

  try {
    // Validate input
    const body = await req.json()
    const input = RequestSchema.parse(body)

    // Read secrets
    const jiraConfig: JiraConfig = {
      baseUrl: Deno.env.get('JIRA_BASE_URL') ?? '',
      email: Deno.env.get('JIRA_USER_EMAIL') ?? '',
      apiToken: Deno.env.get('JIRA_API_TOKEN') ?? '',
      workspaceId: Deno.env.get('JIRA_WORKSPACE_ID') ?? '',
    }

    if (!jiraConfig.baseUrl || !jiraConfig.apiToken) {
      return new Response(
        JSON.stringify({
          error: 'Jira credentials not configured. Set JIRA_BASE_URL, JIRA_USER_EMAIL, JIRA_API_TOKEN, JIRA_WORKSPACE_ID as Supabase secrets.',
          code: 'MISSING_CREDENTIALS',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    // Run sync
    const result = await syncAssets(
      jiraConfig,
      supabaseUrl,
      serviceRoleKey,
      input.tenant_id,
      input.schema_id,
      input.object_type_id,
      input.dry_run,
    )

    return new Response(
      JSON.stringify({
        success: true,
        result,
        synced_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({
          error: 'Validation error',
          code: 'VALIDATION_ERROR',
          details: error.errors,
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({
        error: (error as Error).message,
        code: 'INTERNAL_ERROR',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
