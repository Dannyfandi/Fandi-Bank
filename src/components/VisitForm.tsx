'use client'

import { useState } from 'react'
import { MapPin, CalendarClock } from 'lucide-react'
import { submitVisitRequest } from '@/app/dashboard/actions'
import { SubmitButton } from './SubmitButton'
import { getDictionary, type Locale } from '@/lib/i18n'

export function VisitForm({
  lang = 'es',
  onSuccess,
}: {
  lang?: Locale
  onSuccess?: () => void
}) {
  const t = getDictionary(lang)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const handleDirections = () => {
    window.open(
      'https://www.google.com/maps/dir/?api=1&destination=Calle+33+%2317+-+56,+Bogota,+Colombia',
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleSubmit = async (formData: FormData) => {
    if (loading) return
    setLoading(true)
    setStatus(null)
    const err = await submitVisitRequest(formData)
    setLoading(false)
    if (err) {
      setStatus({ type: 'err', text: err })
    } else {
      setStatus({ type: 'ok', text: t.forms.pendingApproval })
      if (onSuccess) setTimeout(onSuccess, 1200)
    }
  }

  return (
    <div className="space-y-4">
      <form action={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="visit-date" className="text-xs font-semibold text-[var(--fg-secondary)] block">
              {t.forms.visitDate}
            </label>
            <input
              id="visit-date"
              type="date"
              name="date"
              required
              className="input-field px-3 py-3 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="visit-time" className="text-xs font-semibold text-[var(--fg-secondary)] block">
              {t.forms.visitTime}
            </label>
            <input
              id="visit-time"
              type="time"
              name="time"
              required
              className="input-field px-3 py-3 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="visit-stay" className="text-xs font-semibold text-[var(--fg-secondary)] block">
            {t.forms.stayPlan}
          </label>
          <select id="visit-stay" name="stay" required className="input-field px-3.5 py-3 text-sm">
            <option value="">{t.forms.selectOption}</option>
            {t.forms.stayOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <SubmitButton
          fallbackLoading={loading}
          loadingText={t.common.submitting}
          className="w-full min-h-12 px-4 text-sm btn-primary"
        >
          <CalendarClock className="w-4 h-4" />
          <span>{t.forms.requestVisitBtn}</span>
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

      <button
        type="button"
        onClick={handleDirections}
        className="w-full min-h-12 px-4 text-sm btn-secondary flex items-center justify-center gap-2"
      >
        <MapPin className="w-4 h-4 text-[var(--accent-bright)]" />
        <span>{t.forms.getDirections}</span>
      </button>
    </div>
  )
}
