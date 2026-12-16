'use client'

import { useState, useMemo, useTransition } from 'react'
import {
  Calendar,
  MapPin,
  Plus,
  Edit2,
  Trash2,
  X,
  Users,
  Sparkles,
  CheckCircle2,
  Clock,
  XCircle,
  Image as ImageIcon,
} from 'lucide-react'
import { deleteEvent } from '@/app/admin/actions'
import { Sheet } from '@/components/ui/Sheet'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { AdminCreateEventForm, type AdminEventUser } from '@/components/admin/AdminCreateEventForm'
import { formatCOP } from '@/utils/currency'
import { getDictionary, type Locale } from '@/lib/i18n'

type EventFilter = 'all' | 'upcoming' | 'past' | 'suggested'

export interface AdminEventInvitation {
  id: string
  event_id: string
  user_id: string
  status: string
}

export interface AdminEventItem {
  id: string
  title: string
  event_date: string
  location: string | null
  poster_url: string | null
  isSuggested: boolean
  suggestedMeta?: {
    created_by?: string | null
    estimated_price?: number | null
    date_end?: string | null
    time_slots?: string[] | null
  } | null
  invitations: AdminEventInvitation[]
}

interface AdminEventsClientProps {
  lang: Locale
  users: AdminEventUser[]
  events: AdminEventItem[]
  nowMs: number
}

export function AdminEventsClient({ lang, users, events, nowMs }: AdminEventsClientProps) {
  const t = getDictionary(lang)
  const isEs = lang === 'es'

  const [filter, setFilter] = useState<EventFilter>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<AdminEventItem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [posterPreview, setPosterPreview] = useState<{ url: string; title: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const u of users) {
      map.set(u.id, u.username || u.email || u.id.slice(0, 8))
    }
    return map
  }, [users])

  const filteredEvents = useMemo(() => {
    const cutoff = nowMs - 1000 * 60 * 60 * 12
    return events.filter((evt) => {
      const ts = new Date(evt.event_date).getTime()
      if (filter === 'upcoming') return ts >= cutoff
      if (filter === 'past') return ts < cutoff
      if (filter === 'suggested') return evt.isSuggested
      return true
    })
  }, [events, filter, nowMs])

  const handleConfirmDelete = () => {
    if (!deleteId) return
    const id = deleteId
    startTransition(async () => {
      try {
        const fd = new FormData()
        fd.append('eventId', id)
        await deleteEvent(fd)
      } finally {
        setDeleteId(null)
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--fg-primary)]">
            {t.admin.eventsTitle}
          </h1>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            {isEs
              ? 'Gestiona eventos oficiales, planes sugeridos por usuarios y confirmaciones RSVP.'
              : 'Manage official events, user-suggested hangouts, and RSVP confirmations.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="min-h-11 px-4 btn-primary text-sm inline-flex items-center justify-center gap-2 self-start sm:self-end shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.admin.createEvent}</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {(
          [
            { id: 'all', label: t.common.all, count: events.length },
            {
              id: 'upcoming',
              label: isEs ? 'Próximos' : 'Upcoming',
              count: events.filter((e) => new Date(e.event_date).getTime() >= nowMs - 12 * 3600_000).length,
            },
            {
              id: 'past',
              label: isEs ? 'Pasados' : 'Past',
              count: events.filter((e) => new Date(e.event_date).getTime() < nowMs - 12 * 3600_000).length,
            },
            {
              id: 'suggested',
              label: isEs ? 'Sugeridos' : 'Suggested',
              count: events.filter((e) => e.isSuggested).length,
            },
          ] as const
        ).map((pill) => {
          const active = filter === pill.id
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`min-h-10 px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {pill.label} ({pill.count})
            </button>
          )
        })}
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-2">
          <Calendar className="w-8 h-8 text-[var(--fg-muted)] mx-auto" />
          <p className="text-sm text-[var(--fg-muted)]">
            {isEs ? 'No hay eventos en esta vista.' : 'No events in this view.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredEvents.map((evt) => {
            const cleanTitle = evt.title.replace(/^\[Sugerido\]\s*/i, '')
            const accepted = evt.invitations.filter((i) => i.status === 'accepted').length
            const pending = evt.invitations.filter((i) => i.status === 'pending').length
            const declined = evt.invitations.filter((i) => i.status === 'declined').length

            return (
              <article
                key={evt.id}
                className="surface-card p-4 sm:p-5 flex flex-col sm:flex-row gap-4 list-virtualized"
              >
                {/* Poster Thumbnail */}
                {evt.poster_url ? (
                  <button
                    type="button"
                    onClick={() => setPosterPreview({ url: evt.poster_url!, title: cleanTitle })}
                    className="w-full sm:w-28 h-40 sm:h-28 rounded-[12px] overflow-hidden border border-[var(--border-default)] shrink-0 cursor-pointer group"
                    aria-label={t.events.viewPoster}
                  >
                    <img
                      src={evt.poster_url}
                      alt={cleanTitle}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ) : (
                  <div className="hidden sm:flex w-28 h-28 rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border-default)] items-center justify-center shrink-0 text-[var(--fg-muted)]">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            evt.isSuggested
                              ? 'bg-[var(--status-info-bg)] text-[var(--status-info)]'
                              : 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                          }`}
                        >
                          {evt.isSuggested && <Sparkles className="w-3 h-3" />}
                          {evt.isSuggested ? t.events.suggestedBadge : t.events.officialBadge}
                        </span>
                        {evt.suggestedMeta?.estimated_price ? (
                          <span className="text-xs font-semibold text-[var(--fg-secondary)] tabular-nums">
                            {t.events.estPrice} {formatCOP(evt.suggestedMeta.estimated_price)}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="font-display font-bold text-lg text-[var(--fg-primary)] break-words">
                        {cleanTitle}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingEvent(evt)}
                        aria-label={t.admin.editEvent}
                        title={t.admin.editEvent}
                        className="min-w-10 min-h-10 rounded-[10px] btn-secondary flex items-center justify-center"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(evt.id)}
                        aria-label={t.admin.deleteEvent}
                        title={t.admin.deleteEvent}
                        className="min-w-10 min-h-10 rounded-[10px] btn-danger flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--fg-secondary)]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[var(--accent-bright)] shrink-0" />
                      {new Date(evt.event_date).toLocaleString(isEs ? 'es-CO' : 'en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    {evt.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                        <span className="break-words">{evt.location}</span>
                      </span>
                    )}
                  </div>

                  {/* RSVP Breakdown */}
                  <div className="pt-2 border-t border-[var(--border-default)] space-y-2">
                    <div className="flex items-center gap-3 flex-wrap text-xs font-semibold tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[var(--fg-muted)]">
                        <Users className="w-3.5 h-3.5" />
                        {evt.invitations.length}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--status-success)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {accepted}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--status-warning)]">
                        <Clock className="w-3.5 h-3.5" />
                        {pending}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--status-danger)]">
                        <XCircle className="w-3.5 h-3.5" />
                        {declined}
                      </span>
                    </div>

                    {evt.invitations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {evt.invitations.map((inv) => {
                          const badgeCls =
                            inv.status === 'accepted'
                              ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                              : inv.status === 'declined'
                              ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                              : 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                          return (
                            <span
                              key={inv.id}
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeCls}`}
                            >
                              {userNameMap.get(inv.user_id) || inv.user_id.slice(0, 6)}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* CREATE EVENT SHEET */}
      <Sheet
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t.admin.createEvent}
        icon={<Calendar className="w-5 h-5" />}
      >
        <AdminCreateEventForm
          users={users}
          lang={lang}
          mode="create"
          onSuccess={() => setCreateOpen(false)}
        />
      </Sheet>

      {/* EDIT EVENT SHEET */}
      <Sheet
        isOpen={Boolean(editingEvent)}
        onClose={() => setEditingEvent(null)}
        title={t.admin.editEvent}
        icon={<Edit2 className="w-5 h-5" />}
      >
        {editingEvent && (
          <AdminCreateEventForm
            key={editingEvent.id}
            users={users}
            lang={lang}
            mode="edit"
            event={editingEvent}
            initialUserIds={editingEvent.invitations.map((i) => i.user_id)}
            onSuccess={() => setEditingEvent(null)}
          />
        )}
      </Sheet>

      {/* FULL POSTER PREVIEW SHEET */}
      <Sheet
        isOpen={Boolean(posterPreview)}
        onClose={() => setPosterPreview(null)}
        title={posterPreview?.title || t.events.viewPoster}
        maxWidthClass="sm:max-w-2xl"
      >
        {posterPreview && (
          <div className="flex justify-center">
            <img
              src={posterPreview.url}
              alt={posterPreview.title}
              className="max-h-[72dvh] w-auto object-contain rounded-[12px] border border-[var(--border-default)]"
            />
          </div>
        )}
      </Sheet>

      {/* DELETE EVENT CONFIRMATION */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleConfirmDelete}
        title={t.admin.deleteEvent}
        body={t.admin.deleteEventConfirm}
        confirmLabel={t.admin.deleteEvent}
        cancelLabel={t.common.cancel}
        loading={isPending}
        tone="danger"
      />
    </div>
  )
}
