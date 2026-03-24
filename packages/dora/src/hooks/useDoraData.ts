import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type DoraArticle = Database['public']['Tables']['dora_articles']['Row']
type DoraIncident = Database['public']['Tables']['dora_incidents']['Row']
type DoraArticleInsert = Database['public']['Tables']['dora_articles']['Insert']
type DoraArticleUpdate = Database['public']['Tables']['dora_articles']['Update']
type DoraIncidentInsert = Database['public']['Tables']['dora_incidents']['Insert']
type DoraIncidentUpdate = Database['public']['Tables']['dora_incidents']['Update']

export interface UseDoraArticlesResponse {
  data: DoraArticle[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useDoraArticles(): UseDoraArticlesResponse {
  return useQuery({
    queryKey: ['dora_articles'],
    queryFn: async (): Promise<DoraArticle[]> => {
      const { data, error } = await supabase
        .from('dora_articles')
        .select('id, tenant_id, created_by, created_at, updated_at, chapter, article_number, title, description')
        .eq('tenant_id', TENANT_ID)
        .order('chapter', { ascending: true })

      if (error) throw error
      return data ?? []
    },
  })
}

export interface UseDoraIncidentsOptions {
  reportable?: boolean
}

export interface UseDoraIncidentsResponse {
  data: DoraIncident[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useDoraIncidents(options?: UseDoraIncidentsOptions): UseDoraIncidentsResponse {
  return useQuery({
    queryKey: ['dora_incidents', { reportable: options?.reportable }],
    queryFn: async (): Promise<DoraIncident[]> => {
      let query = supabase
        .from('dora_incidents')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, title, description, dora_reportable, detected_at, initial_report_at, interim_report_at, final_report_at, report_status, affected_asset_ids'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.reportable !== undefined) {
        query = query.eq('dora_reportable', options.reportable)
      }

      const { data, error } = await query.order('detected_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateDoraArticle() {
  const queryClient = useQueryClient()

  const createArticle = useMutation({
    mutationFn: async (article: DoraArticleInsert) => {
      const { data, error } = await supabase
        .from('dora_articles')
        .insert([{ ...article, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dora_articles'] })
    },
  })

  const updateArticle = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: DoraArticleUpdate }) => {
      const { data, error } = await supabase
        .from('dora_articles')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dora_articles'] })
    },
  })

  return {
    createArticle,
    updateArticle,
  }
}

export function useMutateDoraIncident() {
  const queryClient = useQueryClient()

  const createIncident = useMutation({
    mutationFn: async (incident: DoraIncidentInsert) => {
      const { data, error } = await supabase
        .from('dora_incidents')
        .insert([{ ...incident, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dora_incidents'] })
    },
  })

  const updateIncident = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: DoraIncidentUpdate }) => {
      const { data, error } = await supabase
        .from('dora_incidents')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dora_incidents'] })
    },
  })

  const deleteIncident = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('dora_incidents')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dora_incidents'] })
    },
  })

  return {
    createIncident,
    updateIncident,
    deleteIncident,
  }
}
