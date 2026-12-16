'use client'

import { useState, useTransition } from 'react'
import dynamic from 'next/dynamic'
import {
  Calendar,
  CalendarPlus,
  MapPin,
  Check,
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
} from 'lucide-react'
import { rsvpEvent, cancelVisitRequest } from '@/app/dashboard/actions'
import { Sheet } from '@/components/ui/Sheet'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { getDictionary, type Locale } from '@/lib/i18n'
import { formatCOP } from '@/utils/currency'

const FormFallback = () => (
  <div className="py-10 flex justify-center text-[var(--fg-muted)]">
    <Loader2 className="w-5 h-5 animate-spin" />
  </div>
)

const SuggestEventForm = dynamic(
  () => import('@/components/SuggestEventForm').then((m) => m.SuggestEventForm),
  { ssr: false, loading: FormFallback }
)

const VisitForm = dynamic(
  () => import('@/components/VisitForm').then((m) => m.VisitForm),
  { ssr: false, loading: FormFallback }
)

interface EventRecord {
  id: string
  title: string
  event_date: string
  location?: string | null
  poster_url?: string | null
}

export interface EventInvitationItem {
  id: string
  status: string
  event_id: string
  created_at?: string
  events: EventRecord | null
}

export interface VisitRequestItem {
  id: string
  visit_date: string
  arrival_time?: string | null
  stay_status?: string | null
  status?: string | null
  event_id?: string | null
}

interface EventsViewProps {
  invitations: EventInvitationItem[]
  visits: VisitRequestItem[]
  eventMetaMap: Record<
    string,
    { estimated_price: number; date_end?: string | null; time_slots?: string[]; creatorName?: string }
  >
  friends: Array<{ id: string; username: string | null; avatar_url?: string | null }>
  lang: Locale
  nowMs: number
}

export function EventsView({
  invitations,
  visits,
  eventMetaMap,
  friends,
  lang,
  nowMs,
}: EventsViewProps) {
  const t = getDictionary(lang)
  const now = nowMs
  const cutoff = now - 1000 * 60 * 60 * 12

  const pendingInvs = invitations.filter((inv) => {
    if (!inv.events) return false
    return new Date(inv.events.event_date).getTime() >= cutoff && inv.status === 'pending'
  })

  const upcomingInvs = invitations.filter((inv) => {
    if (!inv.events) return false
    return new Date(inv.events.event_date).getTime() >= cutoff && inv.status === 'accepted'
  })

  const completedInvs = invitations.filter((inv) => {
    if (!inv.events) return false
    return new Date(inv.events.event_date).getTime() < cutoff && inv.status === 'accepted'
  })

  const [tab, setTab] = useState<'pending' | 'upcoming' | 'completed'>(() =>
    pendingInvs.length === 0 && upcomingInvs.length > 0 ? 'upcoming' : 'pending'
  )
  const [posterUrl, setPosterUrl] = useState<string | null>(null)
  const [openSheet, setOpenSheet] = useState<'none' | 'suggest' | 'visit'>('none')
  const [cancelTarget, setCancelTarget] = useState<{ type: 'rsvp' | 'visit'; id: string } | null>(
    null
  )
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleRsvp = (invitationId: string, status: 'accepted' | 'declined') => {
    setBusyId(invitationId)
    const fd = new FormData()
    fd.set('invitationId', invitationId)
    fd.set('status', status)
    startTransition(async () => {
      try {
        await rsvpEvent(fd)
      } finally {
        setBusyId(null)
        setCancelTarget(null)
      }
    })
  }

  const handleCancelVisit = (visitId: string) => {
    setBusyId(visitId)
    const fd = new FormData()
    fd.set('visitId', visitId)
    startTransition(async () => {
      try {
        await cancelVisitRequest(fd)
      } finally {
        setBusyId(null)
        setCancelTarget(null)
      }
    })
  }

  const activeList =
    tab === 'pending' ? pendingInvs : tab === 'upcoming' ? upcomingInvs : completedInvs

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.events.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.events.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setOpenSheet('suggest')}
          className="min-h-11 px-4 btn-primary text-sm inline-flex items-center justify-center gap-2 shrink-0 sf-interactive"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>{t.events.suggestBtn}</span>
        </button>
      </div>

      {/* Segmented Control */}
      <div
        role="tablist"
        aria-label={t.events.title}
        className="grid grid-cols-3 p-1 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)]"
      >
        {(
          [
            { id: 'pending', label: t.events.tabPending, count: pendingInvs.length },
            { id: 'upcoming', label: t.events.tabUpcoming, count: upcomingInvs.length },
            { id: 'completed', label: t.events.tabCompleted, count: completedInvs.length },
          ] as const
        ).map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-10 px-2 rounded-[10px] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              }`}
            >
              <span className="truncate">{item.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                  active
                    ? 'bg-black/20 text-[var(--fg-on-accent)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--fg-secondary)]'
                }`}
              >
                {item.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Event Cards List */}
      {activeList.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-2">
          <Calendar className="w-7 h-7 text-[var(--fg-muted)] mx-auto" />
          <p className="text-sm text-[var(--fg-muted)]">
            {tab === 'pending'
              ? t.events.emptyPending
              : tab === 'upcoming'
              ? t.events.emptyUpcoming
              : t.events.emptyCompleted}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {activeList.map((inv) => {
            const evt = inv.events
            if (!evt) return null
            const meta = eventMetaMap[evt.id]
            const isSuggested =
              Boolean(meta) || evt.title?.includes('[Sugerido]')
            const cleanTitle = (evt.title || '')
              .replace(/^✨\s*/, '')
              .replace(/^\[Sugerido\]\s*/i, '')
            const eventDate = new Date(evt.event_date)
            const diffHours = (eventDate.getTime() - now) / (1000 * 60 * 60)
            const isNear = diffHours >= 0 && diffHours < 48
            const isWorking = busyId === inv.id && isPending

            return (
              <article
                key={inv.id}
                className="surface-card overflow-hidden flex flex-col justify-between"
              >
                {evt.poster_url && (
                  <button
                    type="button"
                    onClick={() => setPosterUrl(evt.poster_url || null)}
                    className="relative h-40 w-full bg-[var(--bg-input)] overflow-hidden group cursor-pointer block text-left"
                  >
                    <img
                      src={evt.poster_url}
                      alt={cleanTitle}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs font-semibold">
                      <Eye className="w-3.5 h-3.5" />
                      {t.events.viewPoster}
                    </span>
                  </button>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display font-bold text-base text-[var(--fg-primary)] leading-snug">
                        {cleanTitle}
                      </h2>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isSuggested
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--fg-secondary)]'
                        }`}
                      >
                        {isSuggested ? t.events.suggestedBadge : t.events.officialBadge}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-[var(--fg-secondary)]">
                      <p className="flex items-center gap-1.5 font-semibold text-[var(--accent-bright)] tabular-nums">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {eventDate.toLocaleDateString(lang === 'es' ? 'es-CO' : 'en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                          {meta?.date_end ? ` → ${meta.date_end}` : ''}
                          {' · '}
                          {eventDate.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>

                      {evt.location && (
                        <p className="flex items-start gap-1.5 text-[var(--fg-muted)]">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="break-words">{evt.location}</span>
                        </p>
                      )}

                      {meta && meta.estimated_price > 0 && (
                        <p className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                          {t.events.estPrice}: {formatCOP(meta.estimated_price)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  {tab === 'pending' && (
                    <div className="flex items-center gap-2 pt-3 border-t border-[var(--border-default)]">
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleRsvp(inv.id, 'accepted')}
                        className="flex-1 min-h-11 px-3 text-xs btn-primary inline-flex items-center justify-center gap-1.5"
                      >
                        {isWorking ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        <span>{t.events.accept}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleRsvp(inv.id, 'declined')}
                        className="flex-1 min-h-11 px-3 text-xs btn-danger inline-flex items-center justify-center gap-1.5"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.events.decline}</span>
                      </button>
                    </div>
                  )}

                  {tab === 'upcoming' && (
                    <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => setCancelTarget({ type: 'rsvp', id: inv.id })}
                        className="w-full min-h-11 px-3 text-xs btn-danger inline-flex items-center justify-center gap-1.5"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.events.cancelRsvp}</span>
                      </button>
                      {isNear && (
                        <p className="text-[11px] text-[var(--status-warning)] font-medium flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.events.penaltyWarning}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {tab === 'completed' && (
                    <div className="pt-2 border-t border-[var(--border-default)] flex items-center gap-1.5 text-xs font-semibold text-[var(--status-success)]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.events.attended}</span>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <div className="theme-divider" />

      {/* MY VISIT REQUESTS (Right below Events) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-[var(--fg-primary)]">
              {t.events.myVisits}
            </h2>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--fg-secondary)] tabular-nums">
              {visits.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpenSheet('visit')}
            className="min-h-10 px-3.5 text-xs btn-secondary inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.events.scheduleVisit}</span>
          </button>
        </div>

        {visits.length === 0 ? (
          <div className="surface-card p-6 text-center text-sm text-[var(--fg-muted)]">
            {t.events.noVisits}
          </div>
        ) : (
          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {visits.map((v) => {
              const isApproved = v.status === 'approved'
              return (
                <div
                  key={v.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-bold text-[var(--fg-primary)] tabular-nums flex items-center gap-2 flex-wrap">
                      <span>{new Date(v.visit_date).toLocaleDateString()}</span>
                      <span className="text-xs font-medium text-[var(--fg-muted)] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {v.arrival_time?.slice(0, 5)}
                      </span>
                    </p>
                    {v.stay_status && (
                      <p className="text-xs text-[var(--fg-muted)] truncate">{v.stay_status}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        isApproved
                          ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                          : 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                      }`}
                    >
                      {isApproved ? t.common.approved : t.common.pending}
                    </span>

                    <button
                      type="button"
                      onClick={() => setCancelTarget({ type: 'visit', id: v.id })}
                      aria-label={t.events.cancelVisit}
                      className="min-w-10 min-h-10 rounded-[10px] btn-danger inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Sheets & Modals */}
      <Sheet
        isOpen={openSheet === 'suggest'}
        onClose={() => setOpenSheet('none')}
        title={t.events.suggestBtn}
        icon={<CalendarPlus className="w-5 h-5" />}
      >
        <SuggestEventForm
          friends={friends}
          lang={lang}
          onSuccess={() => setOpenSheet('none')}
        />
      </Sheet>

      <Sheet
        isOpen={openSheet === 'visit'}
        onClose={() => setOpenSheet('none')}
        title={t.events.scheduleVisit}
        icon={<MapPin className="w-5 h-5" />}
      >
        <VisitForm lang={lang} onSuccess={() => setOpenSheet('none')} />
      </Sheet>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return
          if (cancelTarget.type === 'rsvp') handleRsvp(cancelTarget.id, 'declined')
          else handleCancelVisit(cancelTarget.id)
        }}
        title={
          cancelTarget?.type === 'visit'
            ? t.events.cancelVisit
            : t.events.cancelConfirmTitle
        }
        body={
          cancelTarget?.type === 'visit'
            ? t.events.cancelVisitConfirm
            : t.events.cancelConfirmBody
        }
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        loading={isPending}
      />

      {posterUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPosterUrl(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl w-full surface-elevated p-2 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setPosterUrl(null)}
              aria-label={t.common.close}
              className="absolute top-4 right-4 z-10 min-w-11 min-h-11 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={posterUrl}
              alt="Poster"
              className="w-full h-auto max-h-[80dvh] object-contain rounded-[12px]"
            />
          </div>
        </div>
      )}
    </div>
  )
}
