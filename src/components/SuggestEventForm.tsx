'use client'

import { useState } from 'react'
import {
  CalendarPlus,
  MapPin,
  DollarSign,
  Image as ImageIcon,
  Check,
  Loader2,
  Sun,
  Sunset,
  Moon,
} from 'lucide-react'
import { suggestUserEvent } from '@/app/dashboard/actions'
import { getDictionary, type Locale } from '@/lib/i18n'

export function SuggestEventForm({
  friends = [],
  lang = 'es',
  onSuccess,
}: {
  friends?: Array<{ id: string; username: string | null; avatar_url?: string | null }>
  lang?: Locale
  onSuccess?: () => void
}) {
  const t = getDictionary(lang)
  const [dateMode, setDateMode] = useState<'single' | 'range'>('single')
  const [selectedSlots, setSelectedSlots] = useState<string[]>(['afternoon'])
  const [selectedFriends, setSelectedFriends] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const slots = [
    { id: 'morning', label: t.forms.slotMorning, icon: Sun },
    { id: 'afternoon', label: t.forms.slotAfternoon, icon: Sunset },
    { id: 'night', label: t.forms.slotNight, icon: Moon },
  ]

  const validFriends = (friends || []).filter(
    (f) => f && f.id && typeof f.username === 'string' && f.username.trim().length > 0
  )

  const toggleSlot = (id: string) => {
    setSelectedSlots((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    )
  }

  const toggleFriend = (id: string) => {
    setSelectedFriends((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    )
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setMsg(null)

    try {
      const fd = new FormData(e.currentTarget)
      fd.set('dateMode', dateMode)
      selectedSlots.forEach((slot) => fd.append('timeSlots', slot))
      selectedFriends.forEach((f) => fd.append('invitedUsers', f))

      const res = await suggestUserEvent(fd)
      if (res.success) {
        setMsg({ type: 'ok', text: res.message })
        if (onSuccess) setTimeout(onSuccess, 1200)
      } else {
        setMsg({ type: 'err', text: res.message || 'Error' })
      }
    } catch (err: unknown) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="se-title" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventName} *
        </label>
        <input
          id="se-title"
          type="text"
          name="title"
          required
          placeholder={t.forms.suggEventPlaceholder}
          className="input-field px-3.5 py-3 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="se-price" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventPrice} *
        </label>
        <div className="relative">
          <DollarSign className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="se-price"
            type="number"
            inputMode="numeric"
            name="price"
            required
            placeholder="25000"
            className="input-field pl-10 pr-3.5 py-3 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventDate}
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDateMode('single')}
            className={`min-h-10 px-3 rounded-[10px] text-xs font-bold border transition-colors cursor-pointer ${
              dateMode === 'single'
                ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)]'
            }`}
          >
            {t.forms.suggEventSingle}
          </button>
          <button
            type="button"
            onClick={() => setDateMode('range')}
            className={`min-h-10 px-3 rounded-[10px] text-xs font-bold border transition-colors cursor-pointer ${
              dateMode === 'range'
                ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)]'
            }`}
          >
            {t.forms.suggEventRange}
          </button>
        </div>

        {dateMode === 'single' ? (
          <input type="date" name="dateSingle" className="input-field px-3.5 py-3 text-sm" />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <input type="date" name="dateStart" className="input-field px-3 py-3 text-sm" />
            <input type="date" name="dateEnd" className="input-field px-3 py-3 text-sm" />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventSlots}
        </span>
        <div className="space-y-1.5">
          {slots.map((slot) => {
            const Icon = slot.icon
            const isChecked = selectedSlots.includes(slot.id)
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => toggleSlot(slot.id)}
                aria-pressed={isChecked}
                className={`w-full min-h-11 px-3.5 py-2.5 rounded-[10px] border text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  isChecked
                    ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--fg-primary)]'
                    : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  {slot.label}
                </span>
                {isChecked && <Check className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="se-loc" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventLocation}
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="se-loc"
            type="text"
            name="location"
            placeholder={t.forms.suggEventLocationPh}
            className="input-field pl-10 pr-3.5 py-3 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="se-photo" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventPhoto}
        </label>
        <div className="relative">
          <ImageIcon className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="se-photo"
            type="url"
            name="photoUrl"
            placeholder="https://..."
            className="input-field pl-10 pr-3.5 py-3 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.suggEventFriends} ({selectedFriends.length})
        </span>
        {validFriends.length === 0 ? (
          <p className="text-xs text-[var(--fg-muted)] p-3 rounded-[10px] bg-[var(--bg-input)] border border-[var(--border-default)]">
            {t.forms.suggEventNoFriends}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2.5 rounded-[12px] bg-[var(--bg-input)] border border-[var(--border-default)]">
            {validFriends.map((f) => {
              const isSelected = selectedFriends.includes(f.id)
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFriend(f.id)}
                  aria-pressed={isSelected}
                  className={`min-h-9 px-3 rounded-[10px] text-xs font-semibold border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--fg-on-accent)] border-[var(--border-accent)]'
                      : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {f.username}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {msg && (
        <p
          role="status"
          className={`text-xs font-semibold text-center p-3 rounded-[10px] ${
            msg.type === 'ok'
              ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full min-h-12 px-4 text-sm btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
        <span>{t.forms.suggEventSubmit}</span>
      </button>
    </form>
  )
}
