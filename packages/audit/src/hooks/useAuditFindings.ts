import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'
import type { FindingStatus } from '@grc/shared/types/enums'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type AuditFinding = Database['public']['Tables']['audit_findings']['Row']
type AuditFindingInsert = Database['public']['Tables']['audit_findings']['Insert']
type AuditFindingUpdate = Database['public']['Tables']['audit_findings']['Update']

export interface UseAuditFindingsOptions {
  status?: FindingStatus
  source?: string
}

export interface UseAuditFindingsResponse {
  data: AuditFinding[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useAuditFindings(options?: UseAuditFindingsOptions): UseAuditFindingsResponse {
  return useQuery({
    queryKey: ['audit_findings', { status: options?.status, source: options?.source }],
    queryFn: async (): Promise<AuditFinding[]> => {
      let query = supabase
        .from('audit_findings')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, title, description, source, status, related_measure_id, due_date'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.status) {
        query = query.eq('status', options.status)
      }

      if (options?.source) {
        query = query.eq('source', options.source)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateAuditFinding() {
  const queryClient = useQueryClient()

  const createFinding = useMutation({
    mutationFn: async (finding: AuditFindingInsert) => {
      const { data, error } = await supabase
        .from('audit_findings')
        .insert([{ ...finding, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit_findings'] })
    },
  })

  const updateFinding = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: AuditFindingUpdate }) => {
      const { data, error } = await supabase
        .from('audit_findings')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit_findings'] })
    },
  })

  const deleteFinding = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('audit_findings')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit_findings'] })
    },
  })

  return {
    createFinding,
    updateFinding,
    deleteFinding,
  }
}
