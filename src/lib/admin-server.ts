import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import {
  getAuthUser,
  getCurrentProfile,
  getLocale,
  getThemeLogo,
  getUnlockedThemes,
  resolveTheme,
} from '@/lib/auth-server'

export interface AdminUserOption {
  id: string
  username: string | null
  email: string | null
  avatar_url: string | null
  role: string | null
  credit_balance: number | string | null
  sf_progress: Record<string, unknown> | null
  manual_score_modifier: number | null
}

/**
 * Per-request deduplicated Admin context used by src/app/admin/layout.tsx
 * and shared across all 4 dedicated admin routes.
 */
export const getAdminShellContext = cache(async () => {
  const user = await getAuthUser()
  if (!user) redirect('/auth')

  const [profile, lang] = await Promise.all([getCurrentProfile(), getLocale()])
  if (!profile || profile.role !== 'admin') redirect('/dashboard')

  const supabase = await createClient()

  const [usersRes, pendingLoansRes, pendingTicketsRes, pendingVisitsRes, pendingPrizesRes] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, email, avatar_url, role, credit_balance, sf_progress, manual_score_modifier')
        .order('username', { ascending: true }),
      supabase
        .from('loan_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabase
        .from('ticket_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabase
        .from('visit_requests')
        .select('id', { count: 'exact', head: true })
        .or('status.is.null,status.eq.pending'),
      supabase
        .from('prize_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
    ])

  const pendingCount =
    (pendingLoansRes.count || 0) +
    (pendingTicketsRes.count || 0) +
    (pendingVisitsRes.count || 0) +
    (pendingPrizesRes.count || 0)

  const theme = resolveTheme(profile.active_theme)

  return {
    user,
    profile,
    lang,
    theme,
    logoSrc: getThemeLogo(theme),
    unlockedThemes: getUnlockedThemes(profile),
    users: (usersRes.data || []) as AdminUserOption[],
    pendingCount,
    nowMs: Date.now(),
  }
})
