'use client'

import { useState, useRef } from 'react'
import { Lightbulb, Gamepad2, Bug, ShoppingBag, type LucideIcon } from 'lucide-react'
import { submitSuggestion } from '@/app/dashboard/actions'
import { SubmitButton } from '@/components/SubmitButton'
import { getDictionary, type Locale } from '@/lib/i18n'

type SuggestionType = 'feature' | 'game' | 'product' | 'bug'

export function SuggestForm({
  lang = 'es',
  initialType = 'feature',
  onSuccess,
}: {
  lang?: Locale
  initialType?: SuggestionType
  onSuccess?: () => void
}) {
  const t = getDictionary(lang)
  const [selectedType, setSelectedType] = useState<SuggestionType>(initialType)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const types: Array<{ id: SuggestionType; label: string; desc: string; icon: LucideIcon }> = [
    { id: 'feature', label: t.suggest.feature, desc: t.suggest.featureDesc, icon: Lightbulb },
    { id: 'game', label: t.suggest.game, desc: t.suggest.gameDesc, icon: Gamepad2 },
    { id: 'product', label: t.suggest.product, desc: t.suggest.productDesc, icon: ShoppingBag },
    { id: 'bug', label: t.suggest.bug, desc: t.suggest.bugDesc, icon: Bug },
  ]

  const current = types.find((x) => x.id === selectedType) || types[0]

  const handleSubmit = async (formData: FormData) => {
    formData.set('type', selectedType)
    const res = await submitSuggestion(formData)
    if (res?.error) {
      setStatus({ type: 'err', text: res.error })
    } else {
      setStatus({ type: 'ok', text: t.suggest.success })
      formRef.current?.reset()
      if (onSuccess) setTimeout(onSuccess, 1200)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {types.map((item) => {
          const Icon = item.icon
          const active = selectedType === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedType(item.id)}
              aria-pressed={active}
              className={`min-h-11 px-3 py-2 rounded-[10px] border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      <p className="text-xs text-[var(--fg-muted)]">{current.desc}</p>

      <form ref={formRef} action={handleSubmit} className="space-y-3.5">
        <input type="hidden" name="type" value={selectedType} />
        <label htmlFor="suggest-desc" className="sr-only">
          {t.suggest.placeholder}
        </label>
        <textarea
          id="suggest-desc"
          name="description"
          rows={4}
          required
          placeholder={t.suggest.placeholder}
          className="input-field p-3.5 text-sm resize-none"
        />
        <SubmitButton
          loadingText={t.common.submitting}
          className="w-full min-h-12 px-4 text-sm btn-primary"
        >
          <span>{t.suggest.submit}</span>
        </SubmitButton>
        {status && (
          <p
            role="status"
            className={`text-xs font-semibold text-center p-3 rounded-[10px] ${
              status.type === 'ok'
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
            }`}
          >
            {status.text}
          </p>
        )}
      </form>
    </div>
  )
}
