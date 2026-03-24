import { useState, useEffect } from 'react'
import { Loader2, CheckCircle2, AlertTriangle, Info } from 'lucide-react'
import { Button, Label, Textarea, Badge } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { ProtectionGoal, ProtectionLevel } from '@grc/shared/types/enums'
import type { ProtectionAssessment } from '../hooks/useProtectionAssessments'
import { useMutateProtectionAssessment } from '../hooks/useProtectionAssessments'

interface ProtectionAssessmentFormProps {
  assetId: string
  assetName: string
  assessments: ProtectionAssessment[]
}

const GOALS: { key: ProtectionGoal; label: string; shortLabel: string; description: string }[] = [
  { key: 'vertraulichkeit', label: 'Vertraulichkeit', shortLabel: 'C', description: 'Schutz vor unberechtigtem Zugriff' },
  { key: 'integritaet', label: 'Integrität', shortLabel: 'I', description: 'Schutz vor unberechtigter Veränderung' },
  { key: 'verfuegbarkeit', label: 'Verfügbarkeit', shortLabel: 'A', description: 'Sicherstellung der Nutzbarkeit bei Bedarf' },
  { key: 'authentizitaet', label: 'Authentizität', shortLabel: 'AU', description: 'Echtheit und Überprüfbarkeit' },
]

const LEVELS: { value: ProtectionLevel; label: string; color: string; bgColor: string }[] = [
  { value: 'normal', label: 'Normal', color: 'text-emerald-700', bgColor: 'bg-emerald-50 border-emerald-300' },
  { value: 'hoch', label: 'Hoch', color: 'text-amber-700', bgColor: 'bg-amber-50 border-amber-300' },
  { value: 'sehr_hoch', label: 'Sehr hoch', color: 'text-red-700', bgColor: 'bg-red-50 border-red-300' },
]

const DAMAGE_SCENARIOS: Record<ProtectionLevel, string> = {
  normal: 'Begrenzte finanzielle Schäden (<50k€), geringe Reputationsschäden, keine regulatorischen Folgen.',
  hoch: 'Erhebliche finanzielle Schäden (50k-500k€), spürbare Reputationsschäden, regulatorische Beanstandungen.',
  sehr_hoch: 'Existenzbedrohende Schäden (>500k€), schwerer Reputationsverlust, BaFin-Maßnahmen/Lizenzentzug.',
}

interface GoalFormState {
  level: ProtectionLevel
  reasoning: string
}

export function ProtectionAssessmentForm({ assetId, assetName, assessments }: ProtectionAssessmentFormProps) {
  const { upsertAssessment } = useMutateProtectionAssessment()
  const [formStates, setFormStates] = useState<Record<ProtectionGoal, GoalFormState>>({
    vertraulichkeit: { level: 'normal', reasoning: '' },
    integritaet: { level: 'normal', reasoning: '' },
    verfuegbarkeit: { level: 'normal', reasoning: '' },
    authentizitaet: { level: 'normal', reasoning: '' },
  })
  const [savingGoal, setSavingGoal] = useState<ProtectionGoal | null>(null)
  const [savedGoal, setSavedGoal] = useState<ProtectionGoal | null>(null)

  // Initialize from existing assessments
  useEffect(() => {
    const newStates = { ...formStates }
    for (const assessment of assessments) {
      newStates[assessment.protection_goal] = {
        level: assessment.level,
        reasoning: assessment.reasoning,
      }
    }
    setFormStates(newStates)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessments])

  const updateGoal = (goal: ProtectionGoal, field: keyof GoalFormState, value: string) => {
    setFormStates((prev) => ({
      ...prev,
      [goal]: { ...prev[goal], [field]: value },
    }))
  }

  const handleSaveGoal = async (goal: ProtectionGoal) => {
    const state = formStates[goal]
    if (!state.reasoning.trim()) return

    setSavingGoal(goal)
    try {
      await upsertAssessment.mutateAsync({
        asset_id: assetId,
        protection_goal: goal,
        level: state.level,
        reasoning: state.reasoning.trim(),
      })
      setSavedGoal(goal)
      setTimeout(() => setSavedGoal(null), 2000)
    } catch (err) {
      console.error('Error saving assessment:', err)
    } finally {
      setSavingGoal(null)
    }
  }

  const existingAssessmentMap = new Map(assessments.map((a) => [a.protection_goal, a]))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-800">Schutzbedarfsfeststellung</h3>
        <div className="flex items-center gap-1.5">
          {assessments.length >= 4 ? (
            <Badge className="bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="mr-1 h-3 w-3" /> Vollständig
            </Badge>
          ) : (
            <Badge className="bg-amber-100 text-amber-700">
              <AlertTriangle className="mr-1 h-3 w-3" /> {assessments.length}/4 bewertet
            </Badge>
          )}
        </div>
      </div>

      {GOALS.map((goal) => {
        const state = formStates[goal.key]
        const existing = existingAssessmentMap.get(goal.key)
        const isSaving = savingGoal === goal.key
        const justSaved = savedGoal === goal.key
        const hasChanged = existing
          ? existing.level !== state.level || existing.reasoning !== state.reasoning
          : state.reasoning.trim().length > 0
        const canSave = state.reasoning.trim().length > 0 && hasChanged

        return (
          <div key={goal.key} className="rounded-lg border bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <span className="font-medium text-gray-800">{goal.label}</span>
                <span className="ml-2 text-xs text-gray-500">({goal.shortLabel})</span>
                <p className="mt-0.5 text-xs text-gray-500">{goal.description}</p>
              </div>
              {existing && (
                <span className="text-xs text-gray-400">
                  Bewertet am {new Date(existing.assessed_at).toLocaleDateString('de-DE')}
                </span>
              )}
            </div>

            {/* Level selector */}
            <div className="mb-3 flex gap-2">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl.value}
                  onClick={() => updateGoal(goal.key, 'level', lvl.value)}
                  className={cn(
                    'flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-all',
                    state.level === lvl.value
                      ? cn(lvl.bgColor, 'ring-2 ring-offset-1', lvl.value === 'normal' ? 'ring-emerald-400' : lvl.value === 'hoch' ? 'ring-amber-400' : 'ring-red-400')
                      : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                  )}
                >
                  {lvl.label}
                </button>
              ))}
            </div>

            {/* Damage scenario hint */}
            <div className="mb-3 flex items-start gap-2 rounded-md bg-blue-50 px-3 py-2">
              <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-blue-500" />
              <p className="text-xs text-blue-700">{DAMAGE_SCENARIOS[state.level]}</p>
            </div>

            {/* Reasoning textarea */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-600">
                Begründung <span className="text-red-500">*</span>
              </Label>
              <Textarea
                value={state.reasoning}
                onChange={(e) => updateGoal(goal.key, 'reasoning', e.target.value)}
                placeholder="Beschreiben Sie den potenziellen Schaden bei Verletzung dieses Schutzziels..."
                rows={3}
                className="text-sm"
              />
              {state.reasoning.trim().length === 0 && existing === undefined && (
                <p className="text-xs text-red-500">Begründung ist ein Pflichtfeld</p>
              )}
            </div>

            {/* Save button per goal */}
            <div className="mt-3 flex justify-end">
              <Button
                onClick={() => handleSaveGoal(goal.key)}
                disabled={!canSave || isSaving}
                size="sm"
                className={cn(
                  'text-xs',
                  justSaved && 'bg-emerald-600 hover:bg-emerald-700'
                )}
              >
                {isSaving ? (
                  <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Speichern...</>
                ) : justSaved ? (
                  <><CheckCircle2 className="mr-1 h-3 w-3" /> Gespeichert</>
                ) : (
                  'Bewertung speichern'
                )}
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
