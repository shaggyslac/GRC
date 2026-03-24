import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type Control = Database['public']['Tables']['controls']['Row']
type ControlInsert = Database['public']['Tables']['controls']['Insert']
type ControlUpdate = Database['public']['Tables']['controls']['Update']
type ControlExecution = Database['public']['Tables']['control_executions']['Row']
type ControlExecutionInsert = Database['public']['Tables']['control_executions']['Insert']

export interface UseControlsOptions {
  measureId?: string
}

export interface UseControlsResponse {
  data: Control[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useControls(options?: UseControlsOptions): UseControlsResponse {
  return useQuery({
    queryKey: ['controls', { measureId: options?.measureId }],
    queryFn: async (): Promise<Control[]> => {
      let query = supabase
        .from('controls')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, title, description, measure_id, control_type, frequency, last_executed_at, next_due_at'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.measureId) {
        query = query.eq('measure_id', options.measureId)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export interface UseControlExecutionsResponse {
  data: ControlExecution[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useControlExecutions(controlId: string): UseControlExecutionsResponse {
  return useQuery({
    queryKey: ['control_executions', controlId],
    queryFn: async (): Promise<ControlExecution[]> => {
      const { data, error } = await supabase
        .from('control_executions')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, control_id, executed_at, executed_by, result, evidence, notes'
        )
        .eq('tenant_id', TENANT_ID)
        .eq('control_id', controlId)
        .order('executed_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
    enabled: !!controlId,
  })
}

export function useMutateControl() {
  const queryClient = useQueryClient()

  const createControl = useMutation({
    mutationFn: async (control: ControlInsert) => {
      const { data, error } = await supabase
        .from('controls')
        .insert([{ ...control, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controls'] })
    },
  })

  const updateControl = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: ControlUpdate }) => {
      const { data, error } = await supabase
        .from('controls')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controls'] })
    },
  })

  const deleteControl = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('controls')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controls'] })
    },
  })

  return {
    createControl,
    updateControl,
    deleteControl,
  }
}

export function useMutateControlExecution() {
  const queryClient = useQueryClient()

  const createExecution = useMutation({
    mutationFn: async (execution: ControlExecutionInsert) => {
      const { data, error } = await supabase
        .from('control_executions')
        .insert([{ ...execution, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['control_executions', data.control_id] })
      queryClient.invalidateQueries({ queryKey: ['controls'] })
    },
  })

  return {
    createExecution,
  }
}
