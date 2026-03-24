import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'
import type { AssetLayer } from '@grc/shared/types/enums'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type Asset = Database['public']['Tables']['assets']['Row']
type AssetInsert = Database['public']['Tables']['assets']['Insert']
type AssetUpdate = Database['public']['Tables']['assets']['Update']

export interface UseAssetsOptions {
  layer?: AssetLayer
  parentAssetId?: string | null
}

export interface UseAssetsResponse {
  data: Asset[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useAssets(options?: UseAssetsOptions): UseAssetsResponse {
  return useQuery({
    queryKey: ['assets', { layer: options?.layer, parentAssetId: options?.parentAssetId }],
    queryFn: async (): Promise<Asset[]> => {
      let query = supabase
        .from('assets')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, name, description, layer, jira_asset_id, jira_object_key, vertraulichkeit, integritaet, verfuegbarkeit, authentizitaet, inherited_vertraulichkeit, inherited_integritaet, inherited_verfuegbarkeit, inherited_authentizitaet, criticality_rating, parent_asset_id, scope, categorization, classification, grouped_name, app_type, protection_level_label'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.layer) {
        query = query.eq('layer', options.layer)
      }

      if (options?.parentAssetId !== undefined) {
        if (options.parentAssetId === null) {
          query = query.is('parent_asset_id', null)
        } else {
          query = query.eq('parent_asset_id', options.parentAssetId)
        }
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateAsset() {
  const queryClient = useQueryClient()

  const createAsset = useMutation({
    mutationFn: async (asset: AssetInsert) => {
      const { data, error } = await supabase
        .from('assets')
        .insert([{ ...asset, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })

  const updateAsset = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: AssetUpdate }) => {
      const { data, error } = await supabase
        .from('assets')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })

  const deleteAsset = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('assets')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })

  return {
    createAsset,
    updateAsset,
    deleteAsset,
  }
}

export interface UseAssetDependenciesResponse {
  data: Database['public']['Tables']['asset_dependencies']['Row'][] | undefined
  isLoading: boolean
  error: Error | null
}

export function useAssetDependencies(sourceAssetId: string | null): UseAssetDependenciesResponse {
  return useQuery({
    queryKey: ['asset_dependencies', sourceAssetId],
    enabled: !!sourceAssetId,
    queryFn: async (): Promise<Database['public']['Tables']['asset_dependencies']['Row'][]> => {
      if (!sourceAssetId) return []

      // Fetch both directions: source→target AND target→source
      const [outgoing, incoming] = await Promise.all([
        supabase
          .from('asset_dependencies')
          .select('id, tenant_id, source_asset_id, target_asset_id, dependency_type, created_at')
          .eq('tenant_id', TENANT_ID)
          .eq('source_asset_id', sourceAssetId)
          .order('created_at', { ascending: false }),
        supabase
          .from('asset_dependencies')
          .select('id, tenant_id, source_asset_id, target_asset_id, dependency_type, created_at')
          .eq('tenant_id', TENANT_ID)
          .eq('target_asset_id', sourceAssetId)
          .order('created_at', { ascending: false }),
      ])

      if (outgoing.error) throw outgoing.error
      if (incoming.error) throw incoming.error

      return [...(outgoing.data ?? []), ...(incoming.data ?? [])]
    },
  })
}

export function useAllAssetDependencies() {
  return useQuery({
    queryKey: ['asset_dependencies', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('asset_dependencies')
        .select('id, tenant_id, source_asset_id, target_asset_id, dependency_type, created_at, created_by')
        .eq('tenant_id', TENANT_ID)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateAssetDependency() {
  const queryClient = useQueryClient()

  const createDependency = useMutation({
    mutationFn: async (input: { source_asset_id: string; target_asset_id: string; dependency_type: string }) => {
      const { data, error } = await supabase
        .from('asset_dependencies')
        .insert([{
          tenant_id: TENANT_ID,
          created_by: '00000000-0000-0000-0000-000000000000',
          source_asset_id: input.source_asset_id,
          target_asset_id: input.target_asset_id,
          dependency_type: input.dependency_type,
        }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset_dependencies'] })
    },
  })

  const deleteDependency = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('asset_dependencies')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset_dependencies'] })
    },
  })

  return { createDependency, deleteDependency }
}
