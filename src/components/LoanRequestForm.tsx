'use client'

import { useState } from 'react'
import { Landmark, Info } from 'lucide-react'
import { submitLoanRequest } from '@/app/dashboard/actions'
import { SubmitButton } from './SubmitButton'
import { getDictionary, type Locale } from '@/lib/i18n'

export function LoanRequestForm({
  lang = 'es',
  onSuccess,
}: {
  lang?: Locale
  onSuccess?: () => void
}) {
  const t = getDictionary(lang)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const handleSubmit = async (formData: FormData) => {
    if (loading) return
    setLoading(true)
    setStatus(null)
    const err = await submitLoanRequest(formData)
    setLoading(false)
    if (err) {
      setStatus({ type: 'err', text: err })
    } else {
      setStatus({ type: 'ok', text: t.forms.pendingApproval })
      if (onSuccess) setTimeout(onSuccess, 1200)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="p-3.5 rounded-[12px] bg-[var(--status-warning-bg)] border border-[var(--border-default)] text-xs text-[var(--fg-secondary)] leading-relaxed space-y-1">
        <p className="font-bold text-[var(--status-warning)] flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          {t.forms.loanRuleTitle}
        </p>
        <p>{t.forms.loanRuleBody}</p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="loan-amount" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.amountCOP}
        </label>
        <input
          id="loan-amount"
          name="amount"
          type="number"
          inputMode="numeric"
          required
          placeholder={t.forms.maxLoanPlaceholder}
          max={500000}
          min={1000}
          className="input-field px-3.5 py-3 text-sm tabular-nums"
        />
      </div>

      <SubmitButton
        fallbackLoading={loading}
        loadingText={t.common.submitting}
        className="w-full min-h-12 px-4 text-sm btn-primary"
      >
        <Landmark className="w-4 h-4" />
        <span>{t.forms.requestLoanBtn}</span>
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
  )
}
