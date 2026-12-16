import { createClient } from '@/utils/supabase/server'
import { getAdminShellContext } from '@/lib/admin-server'
import {
  AdminEventsClient,
  type AdminEventItem,
  type AdminEventInvitation,
} from '@/components/admin/AdminEventsClient'

export default async function AdminEventsPage() {
  const ctx = await getAdminShellContext()
  const supabase = await createClient()

  // Parallel queries for Events + optional event_suggestions_meta with graceful fallback
  const [eventsRes, invitationsRes, metaRes] = await Promise.all([
    supabase
      .from('events')
      .select('id, title, event_date, location, poster_url, created_at')
      .order('event_date', { ascending: false }),
    supabase
      .from('event_invitations')
      .select('id, event_id, user_id, status'),
    supabase
      .from('event_suggestions_meta')
      .select('event_id, created_by, estimated_price, date_end, time_slots')
      .then((res) => (res.error ? { data: [] } : res)),
  ])

  const invitations = (invitationsRes.data || []) as AdminEventInvitation[]
  const invByEvent = new Map<string, AdminEventInvitation[]>()
  for (const inv of invitations) {
    const arr = invByEvent.get(inv.event_id) || []
    arr.push(inv)
    invByEvent.set(inv.event_id, arr)
  }

  interface EventMetaRow {
    event_id: string
    created_by: string
    estimated_price: number
    date_end?: string | null
    time_slots?: string[] | null
  }
  interface RawEventRow {
    id: string
    title: string
    event_date: string
    location?: string | null
    poster_url?: string | null
  }

  const metaByEvent = new Map<string, EventMetaRow>()
  for (const m of (metaRes.data || []) as EventMetaRow[]) {
    metaByEvent.set(m.event_id, m)
  }

  const enrichedEvents: AdminEventItem[] = ((eventsRes.data || []) as RawEventRow[]).map((e) => {
    const meta = metaByEvent.get(e.id) || null
    const isSuggested = Boolean(meta) || /^\[Sugerido\]/i.test(e.title || '')
    return {
      id: e.id,
      title: e.title,
      event_date: e.event_date,
      location: e.location || null,
      poster_url: e.poster_url || null,
      isSuggested,
      suggestedMeta: meta,
      invitations: invByEvent.get(e.id) || [],
    }
  })

  return (
    <AdminEventsClient
      lang={ctx.lang}
      users={ctx.users.map((u) => ({ id: u.id, username: u.username, email: u.email }))}
      events={enrichedEvents}
      nowMs={ctx.nowMs}
    />
  )
}
