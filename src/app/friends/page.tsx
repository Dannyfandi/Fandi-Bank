import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { respondFriendRequest } from './actions'
import { FriendChat } from '@/components/FriendChat'
import { FriendSearchPreview } from '@/components/FriendSearchPreview'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { getDictionary } from '@/lib/i18n'
import { Check, X, User, MessageCircle } from 'lucide-react'

export default async function FriendsPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const t = getDictionary(lang)
  const supabase = await createClient()

  // Parallelized primary queries (eliminating sequential waterfall)
  const [friendshipsRes, myDebtsRes] = await Promise.all([
    supabase
      .from('friendships')
      .select(
        'id, status, requester_id, addressee_id, created_at, requester:profiles!friendships_requester_id_fkey(id, username, avatar_url, description), addressee:profiles!friendships_addressee_id_fkey(id, username, avatar_url, description)'
      )
      .or(`requester_id.eq.${ctx.user.id},addressee_id.eq.${ctx.user.id}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('debts')
      .select('id, description, amount, created_at')
      .eq('user_id', ctx.user.id)
      .order('created_at', { ascending: false }),
  ])

  interface FriendProfile {
    id: string
    username: string | null
    avatar_url: string | null
    description: string | null
  }
  interface FriendshipRow {
    id: string
    status: string
    requester_id: string
    addressee_id: string
    created_at: string
    requester: FriendProfile | FriendProfile[] | null
    addressee: FriendProfile | FriendProfile[] | null
  }
  interface FriendMessageRow {
    id: string
    sender_id: string
    receiver_id: string
    content: string
    shared_debt_ids: string[] | null
    created_at: string
  }
  interface SharedDebtRow {
    id: string
    description: string
    amount: number | string
    created_at: string
  }

  const pickProfile = (p: FriendProfile | FriendProfile[] | null): FriendProfile | null =>
    Array.isArray(p) ? p[0] ?? null : p

  const friendships = (friendshipsRes.data || []) as FriendshipRow[]
  const myDebts = (myDebtsRes.data || []) as SharedDebtRow[]

  const accepted = friendships.filter((f) => f.status === 'accepted')
  const pendingIncoming = friendships.filter(
    (f) => f.status === 'pending' && f.addressee_id === ctx.user.id
  )
  const pendingOutgoing = friendships.filter(
    (f) => f.status === 'pending' && f.requester_id === ctx.user.id
  )

  const friendIds = accepted.map((f) =>
    f.requester_id === ctx.user.id ? f.addressee_id : f.requester_id
  )

  let allFriendMessages: FriendMessageRow[] = []
  if (friendIds.length > 0) {
    const { data: msgs } = await supabase
      .from('friend_messages')
      .select('id, sender_id, receiver_id, content, shared_debt_ids, created_at')
      .or(
        friendIds
          .map(
            (fid) =>
              `and(sender_id.eq.${ctx.user.id},receiver_id.eq.${fid}),and(sender_id.eq.${fid},receiver_id.eq.${ctx.user.id})`
          )
          .join(',')
      )
      .order('created_at', { ascending: true })
    allFriendMessages = (msgs || []) as FriendMessageRow[]
  }

  const myDebtIds = new Set(myDebts.map((d) => d.id))
  const missingIds = new Set<string>()
  for (const msg of allFriendMessages) {
    if (Array.isArray(msg.shared_debt_ids)) {
      for (const id of msg.shared_debt_ids) {
        if (!myDebtIds.has(id)) missingIds.add(id)
      }
    }
  }

  let allSharedDebts: SharedDebtRow[] = [...myDebts]
  if (missingIds.size > 0) {
    const { data: friendDebts } = await supabase
      .from('debts')
      .select('id, description, amount, created_at')
      .in('id', [...missingIds])
    if (friendDebts) allSharedDebts = [...allSharedDebts, ...(friendDebts as SharedDebtRow[])]
  }

  return (
    <UserPageShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.friends.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.friends.subtitle}</p>
        </div>

        <FriendSearchPreview lang={lang} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Requests */}
          <section className="space-y-3">
            <h2 className="font-display font-bold text-base text-[var(--fg-primary)]">
              {t.friends.pending}
            </h2>

            {pendingIncoming.length === 0 && pendingOutgoing.length === 0 ? (
              <div className="surface-card p-6 text-center text-sm text-[var(--fg-muted)]">
                {t.friends.noPending}
              </div>
            ) : (
              <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
                {pendingIncoming.map((f) => {
                  const requester = pickProfile(f.requester)
                  return (
                  <div key={f.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center overflow-hidden shrink-0">
                        {requester?.avatar_url ? (
                          <img src={requester.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-4 h-4 text-[var(--fg-muted)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[var(--fg-primary)] truncate">
                          {requester?.username}
                        </p>
                        <p className="text-xs text-[var(--fg-muted)]">{t.friends.fromUser}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <form action={respondFriendRequest}>
                        <input type="hidden" name="friendshipId" value={f.id} />
                        <input type="hidden" name="status" value="accepted" />
                        <button
                          type="submit"
                          aria-label={t.events.accept}
                          className="min-w-10 min-h-10 rounded-[10px] btn-primary flex items-center justify-center"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </form>
                      <form action={respondFriendRequest}>
                        <input type="hidden" name="friendshipId" value={f.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <button
                          type="submit"
                          aria-label={t.events.decline}
                          className="min-w-10 min-h-10 rounded-[10px] btn-danger flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    </div>
                  </div>
                  )
                })}

                {pendingOutgoing.map((f) => {
                  const addressee = pickProfile(f.addressee)
                  return (
                  <div key={f.id} className="p-3.5 flex items-center justify-between gap-3 opacity-70">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center overflow-hidden shrink-0">
                        {addressee?.avatar_url ? (
                          <img src={addressee.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-4 h-4 text-[var(--fg-muted)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[var(--fg-primary)] truncate">
                          {addressee?.username}
                        </p>
                        <p className="text-xs text-[var(--fg-muted)]">
                          {t.friends.sentTo} · {t.friends.waiting}
                        </p>
                      </div>
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* My Friends */}
          <section className="space-y-3">
            <h2 className="font-display font-bold text-base text-[var(--fg-primary)]">
              {t.friends.myFriends}
            </h2>

            {accepted.length === 0 ? (
              <div className="surface-card p-6 text-center text-sm text-[var(--fg-muted)]">
                {t.friends.noFriends}
              </div>
            ) : (
              <div className="space-y-3">
                {accepted.map((f) => {
                  const friend = pickProfile(f.requester_id === ctx.user.id ? f.addressee : f.requester)
                  const friendId = f.requester_id === ctx.user.id ? f.addressee_id : f.requester_id
                  const msgs = allFriendMessages.filter(
                    (m) =>
                      (m.sender_id === ctx.user.id && m.receiver_id === friendId) ||
                      (m.sender_id === friendId && m.receiver_id === ctx.user.id)
                  )

                  return (
                    <details key={f.id} className="surface-card overflow-hidden">
                      <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--bg-elevated)] transition-colors select-none">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                            {friend?.avatar_url ? (
                              <img src={friend.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-4 h-4 text-[var(--fg-muted)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-[var(--fg-primary)] truncate">
                              {friend?.username}
                            </p>
                            {friend?.description && (
                              <p className="text-xs text-[var(--fg-muted)] truncate">
                                {friend.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-bright)] shrink-0 tabular-nums">
                          <MessageCircle className="w-4 h-4" />
                          {msgs.length > 0 && <span>{msgs.length}</span>}
                        </span>
                      </summary>

                      <div className="border-t border-[var(--border-default)]">
                        <FriendChat
                          currentUserId={ctx.user.id}
                          friendId={friendId}
                          friendName={friend?.username || ''}
                          messages={msgs}
                          myDebts={myDebts}
                          allSharedDebts={allSharedDebts}
                          lang={lang}
                        />
                      </div>
                    </details>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </UserPageShell>
  )
}
