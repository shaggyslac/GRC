'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  MessageSquare, X, Send, Loader2, Trash2, Check, Play,
  Link2, Plus, Shield, ChevronDown, Bot, User, Sparkles,
} from 'lucide-react'
import { Button, Badge, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import {
  useAiAssistant,
  type ChatMessage,
  type AiAction,
  type AiCreateLinkAction,
  type AiCreateAssetAction,
  type AiSetProtectionAction,
} from '../hooks/useAiAssistant'
import type { Asset } from '@grc/shared/types/domain'

// ─── Props ─────────────────────────────────────────────────────────────

interface AiAssetAssistantProps {
  assets: Asset[]
  focusedAssetId?: string | null
  onAssetCreated?: () => void
  onLinkCreated?: () => void
}

// ─── Quick prompts for common tasks ────────────────────────────────────

const QUICK_PROMPTS = [
  {
    label: 'Verknüpfungen vorschlagen',
    icon: Link2,
    prompt: 'Analysiere das fokussierte Asset und schlage sinnvolle Verknüpfungen zu bestehenden Assets vor. Berücksichtige dabei die typischen Vererbungsketten nach BSI 200-2.',
  },
  {
    label: 'Fehlende Infowerte',
    icon: Plus,
    prompt: 'Prüfe ob für das fokussierte Asset Informationswerte fehlen. Welche Daten werden hier verarbeitet, für die noch kein Informationswert existiert?',
  },
  {
    label: 'Schutzbedarf bewerten',
    icon: Shield,
    prompt: 'Bewerte den Schutzbedarf für das fokussierte Asset nach BSI 200-2. Berücksichtige die Vererbung durch verknüpfte Informationswerte und schlage konkrete Stufen für C/I/A/AU vor.',
  },
  {
    label: 'Infowerte konsolidieren',
    icon: Sparkles,
    prompt: 'Analysiere alle Informationswerte im System. Gibt es welche, die aufgesplittet wurden und eigentlich zusammengehören? Schlage Konsolidierungen vor.',
  },
]

// ─── Action Badge Component ────────────────────────────────────────────

function ActionItem({
  action,
  assets,
  onExecute,
}: {
  action: AiAction
  assets: Asset[]
  onExecute: () => void
}) {
  const findAssetName = (id: string) => assets.find(a => a.id === id)?.name ?? id.slice(0, 8)

  if (action.type === 'create_link') {
    const a = action as AiCreateLinkAction
    return (
      <div className={cn(
        'flex items-start gap-2 rounded-lg border p-2.5 text-xs',
        a.executed ? 'border-emerald-200 bg-emerald-50' : 'border-blue-200 bg-blue-50'
      )}>
        <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-900">Verknüpfung erstellen</div>
          <div className="mt-0.5 text-gray-600">
            {findAssetName(a.source_asset_id)} → {findAssetName(a.target_asset_id)}
          </div>
          <div className="mt-0.5 text-gray-500">Typ: {a.dependency_type}</div>
          {a.reason && <div className="mt-0.5 italic text-gray-500">{a.reason}</div>}
        </div>
        {a.executed ? (
          <Badge variant="outline" className="shrink-0 border-emerald-300 bg-emerald-100 text-emerald-700">
            <Check className="mr-1 h-3 w-3" /> Erstellt
          </Badge>
        ) : (
          <Button size="sm" variant="outline" onClick={onExecute} className="shrink-0 text-xs">
            <Play className="mr-1 h-3 w-3" /> Ausführen
          </Button>
        )}
      </div>
    )
  }

  if (action.type === 'create_asset') {
    const a = action as AiCreateAssetAction
    return (
      <div className={cn(
        'flex items-start gap-2 rounded-lg border p-2.5 text-xs',
        a.executed ? 'border-emerald-200 bg-emerald-50' : 'border-purple-200 bg-purple-50'
      )}>
        <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-900">Neues Asset erstellen</div>
          <div className="mt-0.5 text-gray-600">
            <span className="font-semibold">{a.name}</span> ({a.layer})
          </div>
          {a.description && <div className="mt-0.5 text-gray-500">{a.description}</div>}
          {a.reason && <div className="mt-0.5 italic text-gray-500">{a.reason}</div>}
        </div>
        {a.executed ? (
          <Badge variant="outline" className="shrink-0 border-emerald-300 bg-emerald-100 text-emerald-700">
            <Check className="mr-1 h-3 w-3" /> Erstellt
          </Badge>
        ) : (
          <Button size="sm" variant="outline" onClick={onExecute} className="shrink-0 text-xs">
            <Play className="mr-1 h-3 w-3" /> Erstellen
          </Button>
        )}
      </div>
    )
  }

  if (action.type === 'set_protection') {
    const a = action as AiSetProtectionAction
    const goalLabels: Record<string, string> = {
      vertraulichkeit: 'Vertraulichkeit',
      integritaet: 'Integrität',
      verfuegbarkeit: 'Verfügbarkeit',
      authentizitaet: 'Authentizität',
    }
    const levelColors: Record<string, string> = {
      normal: 'text-emerald-700',
      hoch: 'text-amber-700',
      sehr_hoch: 'text-red-700',
    }
    return (
      <div className={cn(
        'flex items-start gap-2 rounded-lg border p-2.5 text-xs',
        a.executed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
      )}>
        <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-900">Schutzbedarf setzen</div>
          <div className="mt-0.5 text-gray-600">
            {findAssetName(a.asset_id)}: {goalLabels[a.protection_goal] ?? a.protection_goal} →{' '}
            <span className={cn('font-semibold', levelColors[a.level] ?? '')}>{a.level}</span>
          </div>
          {a.reasoning && <div className="mt-0.5 text-gray-500">{a.reasoning}</div>}
        </div>
        {a.executed ? (
          <Badge variant="outline" className="shrink-0 border-emerald-300 bg-emerald-100 text-emerald-700">
            <Check className="mr-1 h-3 w-3" /> Gesetzt
          </Badge>
        ) : (
          <Button size="sm" variant="outline" onClick={onExecute} className="shrink-0 text-xs">
            <Play className="mr-1 h-3 w-3" /> Setzen
          </Button>
        )}
      </div>
    )
  }

  return null
}

// ─── Message Bubble Component ──────────────────────────────────────────

function MessageBubble({
  message,
  assets,
  onExecuteAction,
  onExecuteAll,
}: {
  message: ChatMessage
  assets: Asset[]
  onExecuteAction: (actionIndex: number) => void
  onExecuteAll: () => void
}) {
  const isUser = message.role === 'user'
  const hasActions = message.actions && message.actions.length > 0
  const allExecuted = hasActions && message.actions!.every(a => a.executed)
  const someExecuted = hasActions && message.actions!.some(a => a.executed)

  return (
    <div className={cn('flex gap-2', isUser ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar */}
      <div className={cn(
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
        isUser ? 'bg-gray-200' : 'bg-gradient-to-br from-violet-500 to-indigo-600'
      )}>
        {isUser ? (
          <User className="h-3.5 w-3.5 text-gray-600" />
        ) : (
          <Bot className="h-3.5 w-3.5 text-white" />
        )}
      </div>

      {/* Content */}
      <div className={cn(
        'max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed',
        isUser
          ? 'bg-gray-900 text-white'
          : 'bg-white text-gray-800 shadow-sm ring-1 ring-gray-200'
      )}>
        {/* Message text with basic markdown-like formatting */}
        <div className="whitespace-pre-wrap">
          {message.content.split('\n').map((line, i) => {
            // Bold: **text**
            const parts = line.split(/(\*\*[^*]+\*\*)/g)
            return (
              <span key={i}>
                {i > 0 && <br />}
                {parts.map((part, j) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                  }
                  return <span key={j}>{part}</span>
                })}
              </span>
            )
          })}
        </div>

        {/* Actions */}
        {hasActions && (
          <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">
                Vorgeschlagene Aktionen ({message.actions!.length})
              </span>
              {!allExecuted && message.actions!.length > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onExecuteAll}
                  className="h-6 text-[10px]"
                >
                  <Play className="mr-1 h-3 w-3" /> Alle ausführen
                </Button>
              )}
            </div>
            {message.actions!.map((action, idx) => (
              <ActionItem
                key={idx}
                action={action}
                assets={assets}
                onExecute={() => onExecuteAction(idx)}
              />
            ))}
            {allExecuted && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                <Check className="h-3.5 w-3.5" />
                Alle Aktionen ausgeführt
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────

export function AiAssetAssistant({
  assets,
  focusedAssetId,
  onAssetCreated,
  onLinkCreated,
}: AiAssetAssistantProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [showQuickPrompts, setShowQuickPrompts] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    executeAction,
    executeAllActions,
    clearMessages,
    setContext,
  } = useAiAssistant()

  // Update context when focused asset changes
  useEffect(() => {
    setContext({ focusedAssetId })
  }, [focusedAssetId, setContext])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when opening
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || isLoading) return

    setInput('')
    setShowQuickPrompts(false)
    await sendMessage(text)
  }, [input, isLoading, sendMessage])

  const handleQuickPrompt = useCallback(async (prompt: string) => {
    setShowQuickPrompts(false)

    // If focused asset, prepend context
    const focusedAsset = focusedAssetId
      ? assets.find(a => a.id === focusedAssetId)
      : null

    const fullPrompt = focusedAsset
      ? `[Fokussiertes Asset: "${focusedAsset.name}" (${focusedAsset.layer})]\n\n${prompt}`
      : prompt

    await sendMessage(fullPrompt)
  }, [focusedAssetId, assets, sendMessage])

  const handleExecuteAction = useCallback(async (msgId: string, actionIdx: number) => {
    await executeAction(msgId, actionIdx)
    // Notify parent about data changes
    onAssetCreated?.()
    onLinkCreated?.()
  }, [executeAction, onAssetCreated, onLinkCreated])

  const handleExecuteAll = useCallback(async (msgId: string) => {
    await executeAllActions(msgId)
    onAssetCreated?.()
    onLinkCreated?.()
  }, [executeAllActions, onAssetCreated, onLinkCreated])

  const focusedAsset = focusedAssetId ? assets.find(a => a.id === focusedAssetId) : null

  // ─── Floating button (closed state) ──────────────────────────────────

  if (!isOpen) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setIsOpen(true)}
              className={cn(
                'fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center',
                'rounded-full bg-gradient-to-br from-violet-600 to-indigo-700',
                'text-white shadow-xl transition-all hover:scale-105 hover:shadow-2xl',
                'focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2'
              )}
            >
              <Bot className="h-6 w-6" />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-bold">
                AI
              </span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>KI-Assistent für Verknüpfungen & Schutzbedarf</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // ─── Chat panel (open state) ─────────────────────────────────────────

  return (
    <div className={cn(
      'fixed bottom-6 right-6 z-50 flex w-[420px] flex-col',
      'h-[600px] max-h-[80vh]',
      'overflow-hidden rounded-2xl bg-gray-50 shadow-2xl',
      'ring-1 ring-gray-200',
    )}>
      {/* Header */}
      <div className="flex items-center gap-3 bg-gradient-to-r from-violet-600 to-indigo-700 px-4 py-3 text-white">
        <Bot className="h-5 w-5" />
        <div className="flex-1">
          <div className="text-sm font-semibold">GRC-Assistent</div>
          <div className="text-[10px] text-violet-200">
            Verknüpfungen, Schutzbedarf & Informationswerte
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={clearMessages}
            className="rounded-lg p-1.5 transition-colors hover:bg-white/20"
            title="Chat leeren"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1.5 transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Context bar */}
      {focusedAsset && (
        <div className="flex items-center gap-2 border-b border-gray-200 bg-white px-3 py-2">
          <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">Fokus:</span>
          <Badge variant="outline" className="text-xs">
            {focusedAsset.name}
          </Badge>
          <Badge variant="secondary" className="text-[10px]">
            {focusedAsset.layer}
          </Badge>
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {/* Empty state / Welcome */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-indigo-100">
              <Sparkles className="h-6 w-6 text-violet-600" />
            </div>
            <h3 className="text-sm font-semibold text-gray-900">GRC-Assistent</h3>
            <p className="mt-1 max-w-[280px] text-xs text-gray-500">
              Ich helfe dir bei der Verknüpfung von Assets, der Schutzbedarfsbewertung und der Erstellung fehlender Informationswerte.
            </p>
          </div>
        )}

        {/* Quick prompts */}
        {messages.length === 0 && showQuickPrompts && (
          <div className="grid grid-cols-2 gap-2 px-1">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.label}
                onClick={() => handleQuickPrompt(qp.prompt)}
                disabled={isLoading}
                className={cn(
                  'flex flex-col items-start gap-1 rounded-xl border border-gray-200 bg-white p-3',
                  'text-left text-xs transition-all hover:border-violet-300 hover:bg-violet-50',
                  'focus:outline-none focus:ring-2 focus:ring-violet-400',
                  isLoading && 'cursor-not-allowed opacity-50'
                )}
              >
                <qp.icon className="h-4 w-4 text-violet-600" />
                <span className="font-medium text-gray-800">{qp.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Chat messages */}
        {messages.map(msg => (
          <MessageBubble
            key={msg.id}
            message={msg}
            assets={assets}
            onExecuteAction={(idx) => handleExecuteAction(msg.id, idx)}
            onExecuteAll={() => handleExecuteAll(msg.id)}
          />
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 px-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600">
              <Bot className="h-3.5 w-3.5 text-white" />
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm text-gray-500 shadow-sm ring-1 ring-gray-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analysiere Assets...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-200 bg-white p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder={
              focusedAsset
                ? `Frage zu "${focusedAsset.name}"...`
                : 'Frage zum Asset-Management...'
            }
            rows={1}
            className={cn(
              'max-h-24 min-h-[36px] flex-1 resize-none rounded-lg border border-gray-200',
              'bg-gray-50 px-3 py-2 text-sm',
              'placeholder:text-gray-400',
              'focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-400',
            )}
          />
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="h-9 w-9 shrink-0 bg-violet-600 p-0 hover:bg-violet-700"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-1.5 text-[10px] text-gray-400">
          Enter senden · Shift+Enter Zeilenumbruch · {assets.length} Assets im Kontext
        </div>
      </div>
    </div>
  )
}
