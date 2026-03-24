import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'
import type { MeasureStatus } from '@grc/shared/types/enums'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type Measure = Database['public']['Tables']['measures']['Row']
type MeasureInsert = Database['public']['Tables']['measures']['Insert']
type MeasureUpdate = Database['public']['Tables']['measures']['Update']

export interface UseMeasuresOptions {
  status?: MeasureStatus
  assetId?: string
  responsibleUserId?: string
}

export interface UseMeasuresResponse {
  data: Measure[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useMeasures(options?: UseMeasuresOptions): UseMeasuresResponse {
  return useQuery({
    queryKey: ['measures', { status: options?.status, assetId: options?.assetId, responsibleUserId: options?.responsibleUserId }],
    queryFn: async (): Promise<Measure[]> => {
      let query = supabase
        .from('measures')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, title, description, status, asset_id, responsible_user_id, bsi_requirement_id, dora_article_id, due_date, completed_at'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.status) {
        query = query.eq('status', options.status)
      }

      if (options?.assetId) {
        query = query.eq('asset_id', options.assetId)
      }

      if (options?.responsibleUserId) {
        query = query.eq('responsible_user_id', options.responsibleUserId)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateMeasure() {
  const queryClient = useQueryClient()

  const createMeasure = useMutation({
    mutationFn: async (measure: MeasureInsert) => {
      const { data, error } = await supabase
        .from('measures')
        .insert([{ ...measure, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measures'] })
    },
  })

  const updateMeasure = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: MeasureUpdate }) => {
      const { data, error } = await supabase
        .from('measures')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measures'] })
    },
  })

  const deleteMeasure = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('measures')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measures'] })
    },
  })

  return {
    createMeasure,
    updateMeasure,
    deleteMeasure,
  }
}
