import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { EventsView, type EventInvitationItem, type VisitRequestItem } from '@/components/events/EventsView'

export default async function EventsPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const supabase = await createClient()

  const [invitationsRes, visitsRes, metaRes] = await Promise.all([
    supabase
      .from('event_invitations')
      .select('id, status, event_id, created_at, events(id, title, event_date, location, poster_url)')
      .eq('user_id', ctx.user.id)
      .in('status', ['pending', 'accepted'])
      .order('created_at', { ascending: false }),
    supabase
      .from('visit_requests')
      .select('id, visit_date, arrival_time, stay_status, status, event_id')
      .eq('user_id', ctx.user.id)
      .order('visit_date', { ascending: false }),
    // Optional additive table — gracefully ignored if SQL migration has not been run yet
    supabase
      .from('event_suggestions_meta')
      .select('event_id, estimated_price, date_end, time_slots'),
  ])

  const eventMetaMap: Record<
    string,
    { estimated_price: number; date_end?: string | null; time_slots?: string[] }
  > = {}
  if (!metaRes.error && Array.isArray(metaRes.data)) {
    for (const row of metaRes.data) {
      eventMetaMap[row.event_id] = {
        estimated_price: Number(row.estimated_price || 0),
        date_end: row.date_end,
        time_slots: row.time_slots || [],
      }
    }
  }

  interface RawEventJoin {
    id: string
    title: string
    event_date: string
    location?: string | null
    poster_url?: string | null
  }
  interface RawInvitationRow {
    id: string
    status: string
    event_id: string
    created_at?: string
    events: RawEventJoin | RawEventJoin[] | null
  }

  const normalizedInvitations: EventInvitationItem[] = (
    (invitationsRes.data || []) as RawInvitationRow[]
  ).map((inv) => ({
    id: inv.id,
    status: inv.status,
    event_id: inv.event_id,
    created_at: inv.created_at,
    events: Array.isArray(inv.events) ? inv.events[0] ?? null : inv.events ?? null,
  }))

  return (
    <UserPageShell>
      <EventsView
        invitations={normalizedInvitations}
        visits={(visitsRes.data || []) as VisitRequestItem[]}
        eventMetaMap={eventMetaMap}
        friends={ctx.acceptedFriends}
        lang={lang}
        nowMs={ctx.nowMs}
      />
    </UserPageShell>
  )
}
