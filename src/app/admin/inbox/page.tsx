import { createClient } from '@/utils/supabase/server'
import { getAdminShellContext } from '@/lib/admin-server'
import {
  AdminInboxClient,
  type InboxMessage,
  type InboxSuggestion,
} from '@/components/admin/AdminInboxClient'

export default async function AdminInboxPage() {
  const ctx = await getAdminShellContext()
  const supabase = await createClient()

  // Parallel queries strictly for Inbox, Suggestions, and Themes
  const [messagesRes, suggestionsRes] = await Promise.all([
    supabase
      .from('messages')
      .select('id, sender_id, receiver_id, content, created_at')
      .order('created_at', { ascending: true }),
    supabase
      .from('user_suggestions')
      .select('id, user_id, type, description, created_at, profiles(username)')
      .order('created_at', { ascending: false }),
  ])

  const progress = ctx.profile.sf_progress || {}
  const sfUnlockedCount = Array.isArray(progress.unlocked_mains)
    ? progress.unlocked_mains.length
    : 0
  const swUnlockedCount = Array.isArray(progress.sw_unlocked_characters)
    ? progress.sw_unlocked_characters.length
    : 0

  return (
    <AdminInboxClient
      lang={ctx.lang}
      adminId={ctx.user.id}
      currentTheme={ctx.theme}
      sfUnlockedCount={sfUnlockedCount}
      swUnlockedCount={swUnlockedCount}
      users={ctx.users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        avatar_url: u.avatar_url,
      }))}
      messages={(messagesRes.data || []) as InboxMessage[]}
      suggestions={(suggestionsRes.data || []) as unknown as InboxSuggestion[]}
    />
  )
}
