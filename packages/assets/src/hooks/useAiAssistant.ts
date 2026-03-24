import { useState, useCallback, useRef } from 'react'
import { supabase } from '@grc/shared/lib/supabase'
import type { AssetLayer, ProtectionLevel, ProtectionGoal } from '@grc/shared/types/enums'

// ─── Types ─────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  actions?: AiAction[]
  timestamp: Date
}

export type AiAction =
  | AiCreateLinkAction
  | AiCreateAssetAction
  | AiSetProtectionAction

export interface AiCreateLinkAction {
  type: 'create_link'
  source_asset_id: string
  target_asset_id: string
  dependency_type: string
  reason: string
  executed?: boolean
}

export interface AiCreateAssetAction {
  type: 'create_asset'
  name: string
  layer: AssetLayer
  description: string
  reason: string
  executed?: boolean
  createdAssetId?: string
}

export interface AiSetProtectionAction {
  type: 'set_protection'
  asset_id: string
  protection_goal: ProtectionGoal
  level: ProtectionLevel
  reasoning: string
  executed?: boolean
}

export interface AiAssistantContext {
  focusedAssetId?: string | null
}

export interface UseAiAssistantReturn {
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  sendMessage: (content: string) => Promise<void>
  executeAction: (messageId: string, actionIndex: number) => Promise<void>
  executeAllActions: (messageId: string) => Promise<void>
  clearMessages: () => void
  setContext: (ctx: AiAssistantContext) => void
}

// ─── Hook ──────────────────────────────────────────────────────────────

let messageCounter = 0
function genId(): string {
  return `msg_${Date.now()}_${++messageCounter}`
}

export function useAiAssistant(): UseAiAssistantReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const contextRef = useRef<AiAssistantContext>({})

  const setContext = useCallback((ctx: AiAssistantContext) => {
    contextRef.current = ctx
  }, [])

  const sendMessage = useCallback(async (content: string) => {
    const userMsg: ChatMessage = {
      id: genId(),
      role: 'user',
      content,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMsg])
    setIsLoading(true)
    setError(null)

    try {
      // Build conversation history (last 10 messages for context window)
      const recentMessages = [...messages, userMsg].slice(-10).map(m => ({
        role: m.role,
        content: m.content,
      }))

      const { data, error: fnError } = await supabase.functions.invoke('ai-asset-assistant', {
        body: {
          messages: recentMessages,
          context: {
            focusedAssetId: contextRef.current.focusedAssetId,
          },
        },
      })

      if (fnError) throw new Error(fnError.message ?? 'Edge Function Fehler')

      const assistantMsg: ChatMessage = {
        id: genId(),
        role: 'assistant',
        content: data.message ?? 'Keine Antwort erhalten.',
        actions: (data.actions as AiAction[]) ?? [],
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, assistantMsg])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unbekannter Fehler'
      setError(msg)

      // Add error as assistant message so it's visible in chat
      setMessages(prev => [
        ...prev,
        {
          id: genId(),
          role: 'assistant',
          content: `⚠️ Fehler: ${msg}`,
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }, [messages])

  const executeAction = useCallback(async (messageId: string, actionIndex: number) => {
    setMessages(prev => prev.map(m => {
      if (m.id !== messageId || !m.actions) return m
      const updatedActions = [...m.actions]
      const action = updatedActions[actionIndex]
      if (!action) return m

      // Mark as executing (we'll update to executed after success)
      return { ...m, actions: updatedActions }
    }))

    const msg = messages.find(m => m.id === messageId)
    if (!msg?.actions?.[actionIndex]) return

    const action = msg.actions[actionIndex]

    try {
      if (action.type === 'create_link') {
        const { error } = await supabase
          .from('asset_dependencies')
          .insert([{
            tenant_id: '00000000-0000-0000-0000-000000000001',
            created_by: '00000000-0000-0000-0000-000000000000',
            source_asset_id: action.source_asset_id,
            target_asset_id: action.target_asset_id,
            dependency_type: action.dependency_type,
          }])
        if (error) throw error
      } else if (action.type === 'create_asset') {
        const { data, error } = await supabase
          .from('assets')
          .insert([{
            tenant_id: '00000000-0000-0000-0000-000000000001',
            created_by: '00000000-0000-0000-0000-000000000000',
            name: action.name,
            layer: action.layer,
            description: action.description,
            vertraulichkeit: 'normal',
            integritaet: 'normal',
            verfuegbarkeit: 'normal',
            authentizitaet: 'normal',
          }])
          .select('id')
          .single()
        if (error) throw error
        // Store created ID for potential follow-up linking
        action.createdAssetId = data.id
      } else if (action.type === 'set_protection') {
        // Upsert protection assessment
        const { error } = await supabase
          .from('protection_assessments')
          .upsert({
            tenant_id: '00000000-0000-0000-0000-000000000001',
            asset_id: action.asset_id,
            protection_goal: action.protection_goal,
            level: action.level,
            reasoning: action.reasoning,
            assessed_by: '00000000-0000-0000-0000-000000000000',
            assessed_at: new Date().toISOString(),
          }, {
            onConflict: 'tenant_id,asset_id,protection_goal',
          })
        if (error) throw error
      }

      // Mark action as executed
      setMessages(prev => prev.map(m => {
        if (m.id !== messageId || !m.actions) return m
        const updatedActions = m.actions.map((a, i) =>
          i === actionIndex ? { ...a, executed: true } : a
        )
        return { ...m, actions: updatedActions }
      }))
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Aktion fehlgeschlagen'
      setError(errMsg)
    }
  }, [messages])

  const executeAllActions = useCallback(async (messageId: string) => {
    const msg = messages.find(m => m.id === messageId)
    if (!msg?.actions) return

    for (let i = 0; i < msg.actions.length; i++) {
      if (!msg.actions[i].executed) {
        await executeAction(messageId, i)
      }
    }
  }, [messages, executeAction])

  const clearMessages = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    executeAction,
    executeAllActions,
    clearMessages,
    setContext,
  }
}
