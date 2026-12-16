'use client'

import { useState } from 'react'
import { Ticket, Info } from 'lucide-react'
import { submitTicketRequest } from '@/app/dashboard/actions'
import { SubmitButton } from './SubmitButton'
import { getDictionary, type Locale } from '@/lib/i18n'

export function TicketRequestForm({
  lang = 'es',
  onSuccess,
}: {
  lang?: Locale
  onSuccess?: () => void
}) {
  const t = getDictionary(lang)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  async function onSubmit(formData: FormData) {
    if (loading) return
    setLoading(true)
    setStatus(null)
    const errorMsg = await submitTicketRequest(formData)
    setLoading(false)
    if (errorMsg) {
      setStatus({ type: 'err', text: errorMsg })
    } else {
      setStatus({ type: 'ok', text: t.forms.pendingApproval })
      if (onSuccess) setTimeout(onSuccess, 1200)
    }
  }

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-[12px] bg-[var(--accent-soft)] border border-[var(--border-default)] text-xs text-[var(--fg-secondary)] leading-relaxed space-y-1.5">
        <p className="font-bold text-[var(--fg-primary)] flex items-center gap-2">
          <Info className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
          {t.forms.ticketRuleTitle}
        </p>
        <p>{t.forms.ticketRuleBody}</p>
        <p className="text-[var(--accent-bright)] font-medium">{t.forms.ticketRuleExample}</p>
      </div>

      <form action={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="ticket-event-name" className="text-xs font-semibold text-[var(--fg-secondary)] block">
            {t.forms.eventName}
          </label>
          <input
            id="ticket-event-name"
            name="eventName"
            type="text"
            required
            placeholder={t.forms.eventNamePlaceholder}
            className="input-field px-3.5 py-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ticket-event-date" className="text-xs font-semibold text-[var(--fg-secondary)] block">
            {t.forms.eventDates}
          </label>
          <input
            id="ticket-event-date"
            name="eventDate"
            type="text"
            required
            placeholder={t.forms.eventDatesPlaceholder}
            className="input-field px-3.5 py-3 text-sm"
          />
        </div>

        <SubmitButton
          fallbackLoading={loading}
          loadingText={t.common.submitting}
          className="w-full min-h-12 px-4 text-sm btn-primary"
        >
          <Ticket className="w-4 h-4" />
          <span>{t.forms.submitRequest}</span>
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
