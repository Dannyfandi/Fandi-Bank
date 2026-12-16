import { cache } from 'react'
import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import { calculateCreditScore, DebtForCredit } from '@/utils/credit'

export type ThemeId = 'normal' | 'smiling_friends' | 'star_wars'
export type Locale = 'es' | 'en'

export interface ProfileRecord {
  id: string
  username: string | null
  email: string | null
  role: string | null
  avatar_url: string | null
  description: string | null
  credit_balance: number | string | null
  sf_progress: Record<string, unknown> | null
  active_theme: string | null
  fandi_coins: number | null
  coin_sync_version: number | null
  manual_score_modifier: number | null
  created_at?: string | null
}

export interface UnlockedThemes {
  smilingFriends: boolean
  starWars: boolean
  hasAnyCustom: boolean
}

/**
 * Per-request deduplicated locale reader.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const cookieStore = await cookies()
  const raw = cookieStore.get('NEXT_LOCALE')?.value
  return raw === 'en' ? 'en' : 'es'
})

/**
 * Per-request deduplicated Supabase auth user.
 */
export const getAuthUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

/**
 * Per-request deduplicated current user's profile.
 */
export const getCurrentProfile = cache(async (): Promise<ProfileRecord | null> => {
  const user = await getAuthUser()
  if (!user) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select(
      'id, username, email, role, avatar_url, description, credit_balance, sf_progress, active_theme, fandi_coins, coin_sync_version, manual_score_modifier, created_at'
    )
    .eq('id', user.id)
    .single()

  return (data as ProfileRecord) || null
})

/**
 * Per-request deduplicated admin profile ID lookup for support chat.
 */
export const getAdminId = cache(async (): Promise<string | null> => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'admin')
    .limit(1)
    .maybeSingle()

  return data?.id || null
})

/**
 * Normalized theme ID with safe fallback.
 */
export function resolveTheme(raw?: string | null): ThemeId {
  if (raw === 'smiling_friends') return 'smiling_friends'
  if (raw === 'star_wars') return 'star_wars'
  return 'normal'
}

/**
 * Correctly derives unlocked custom themes from sf_progress (fixes Star Wars unlock check).
 */
export function getUnlockedThemes(profile: Pick<ProfileRecord, 'sf_progress' | 'active_theme' | 'role'> | null | undefined): UnlockedThemes {
  const progress = profile?.sf_progress || {}
  const sfMains = Array.isArray(progress.unlocked_mains) ? progress.unlocked_mains : []
  const swChars = Array.isArray(progress.sw_unlocked_characters) ? progress.sw_unlocked_characters : []

  const smilingFriends = sfMains.length >= 6 || profile?.active_theme === 'smiling_friends'
  const starWars =
    Boolean(progress.sw_theme_unlocked) ||
    swChars.length >= 6 ||
    profile?.active_theme === 'star_wars'

  return {
    smilingFriends,
    starWars,
    hasAnyCustom: smilingFriends || starWars,
  }
}

/**
 * Logo asset path for the active theme.
 */
export function getThemeLogo(theme: ThemeId): string {
  if (theme === 'star_wars') return '/sw_logo.png'
  if (theme === 'smiling_friends') return '/sf_logo.png'
  return '/logo.png'
}

/**
 * Computes full Fandi Score combining debt credit score, gamification bonuses, and manual admin modifiers.
 */
export function computeFullFandiScore(
  debts: DebtForCredit[],
  profile: Pick<ProfileRecord, 'sf_progress' | 'manual_score_modifier'> | null | undefined
): { score: number; isSuspended: boolean } {
  const base = calculateCreditScore(debts)
  const sfRandoms = Number(profile?.sf_progress?.randoms_smiled || 0)
  const sfUnlocked = Array.isArray(profile?.sf_progress?.unlocked_mains)
    ? profile.sf_progress.unlocked_mains.length
    : 0
  const gamificationBonus = sfRandoms * 15 + sfUnlocked * 200 + (sfUnlocked >= 6 ? 50 : 0)
  const manualMod = Number(profile?.manual_score_modifier || 0)

  return {
    score: base.score + gamificationBonus + manualMod,
    isSuspended: base.isSuspended,
  }
}

/**
 * Per-request cached shell counters and accepted friends for user navigation.
 */
export const getUserShellContext = cache(async () => {
  const user = await getAuthUser()
  if (!user) return null

  const supabase = await createClient()

  const [profile, adminId, pendingInvitesRes, friendshipsRes, debtsRes] = await Promise.all([
    getCurrentProfile(),
    getAdminId(),
    supabase
      .from('event_invitations')
      .select('id, events(event_date)')
      .eq('user_id', user.id)
      .eq('status', 'pending'),
    supabase
      .from('friendships')
      .select(
        'requester_id, addressee_id, requester:profiles!friendships_requester_id_fkey(id, username, avatar_url), addressee:profiles!friendships_addressee_id_fkey(id, username, avatar_url)'
      )
      .eq('status', 'accepted')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
    supabase
      .from('debts')
      .select('id, amount, paid_amount, status, is_loan, created_at, fully_paid_at')
      .eq('user_id', user.id),
  ])

  const now = Date.now()
  interface RawPendingInvite {
    id: string
    events?: { event_date?: string | null } | Array<{ event_date?: string | null }> | null
  }
  const pendingEventCount = ((pendingInvitesRes.data || []) as RawPendingInvite[]).filter((inv) => {
    const evt = Array.isArray(inv.events) ? inv.events[0] : inv.events
    const dt = evt?.event_date ? new Date(evt.event_date).getTime() : 0
    return dt >= now - 1000 * 60 * 60 * 12
  }).length

  interface FriendProfile {
    id: string
    username: string | null
    avatar_url: string | null
  }
  interface RawFriendshipRow {
    requester_id: string
    addressee_id: string
    requester: FriendProfile | FriendProfile[] | null
    addressee: FriendProfile | FriendProfile[] | null
  }

  const acceptedFriends = ((friendshipsRes.data || []) as RawFriendshipRow[])
    .map((f) => {
      const raw = f.requester_id === user.id ? f.addressee : f.requester
      return Array.isArray(raw) ? raw[0] : raw
    })
    .filter(
      (p): p is { id: string; username: string; avatar_url: string | null } =>
        Boolean(
          p &&
            p.id &&
            p.id !== user.id &&
            typeof p.username === 'string' &&
            p.username.trim().length > 0
        )
    )

  const { score, isSuspended } = computeFullFandiScore(
    (debtsRes.data || []) as DebtForCredit[],
    profile
  )

  return {
    user,
    profile,
    adminId,
    pendingEventCount,
    acceptedFriends,
    score,
    isSuspended,
    unlockedThemes: getUnlockedThemes(profile),
    theme: resolveTheme(profile?.active_theme),
    nowMs: now,
  }
})
