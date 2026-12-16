'use client'

import { useState } from 'react'
import { Search, UserPlus, User, Loader2, Check } from 'lucide-react'
import { sendFriendRequest } from '@/app/friends/actions'
import { getDictionary, type Locale } from '@/lib/i18n'

interface SearchUserResult {
  id: string
  username: string
  avatar_url?: string | null
  description?: string | null
}

export function FriendSearchPreview({ lang }: { lang: Locale }) {
  const t = getDictionary(lang)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchUserResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)
  const [sentIds, setSentIds] = useState<string[]>([])
  const [sendingId, setSendingId] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!query.trim() || searching) return
    setSearching(true)
    setSearched(false)
    try {
      const res = await fetch(`/api/search-users?q=${encodeURIComponent(query.trim())}`)
      const data = await res.json()
      setResults(data.users || [])
    } catch {
      setResults([])
    }
    setSearched(true)
    setSearching(false)
  }

  const handleAdd = async (username: string, userId: string) => {
    if (sendingId) return
    setSendingId(userId)
    const fd = new FormData()
    fd.set('username', username)
    await sendFriendRequest(fd)
    setSentIds((prev) => [...prev, userId])
    setSendingId(null)
  }

  return (
    <section className="surface-card p-4 sm:p-5 space-y-3">
      <h2 className="font-display font-bold text-sm sm:text-base text-[var(--fg-primary)] flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-[var(--accent-bright)]" />
        {t.friends.addFriend}
      </h2>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <label htmlFor="friend-search-input" className="sr-only">
            {t.friends.searchPh}
          </label>
          <input
            id="friend-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder={t.friends.searchPh}
            className="input-field pl-10 pr-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching || !query.trim()}
          className="min-h-11 px-4 btn-primary text-xs sm:text-sm shrink-0 disabled:opacity-40 inline-flex items-center gap-1.5"
        >
          {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>{t.common.search}</span>}
        </button>
      </div>

      {searched && results.length === 0 && (
        <p className="text-xs text-[var(--fg-muted)] pt-1">{t.friends.noResults}</p>
      )}

      {results.length > 0 && (
        <div className="divide-y divide-[var(--border-default)] rounded-[12px] border border-[var(--border-default)] overflow-hidden bg-[var(--bg-input)]">
          {results.map((u) => {
            const isSent = sentIds.includes(u.id)
            return (
              <div key={u.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                    {u.avatar_url ? (
                      <img src={u.avatar_url} alt={u.username || ''} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-[var(--fg-muted)]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[var(--fg-primary)] truncate">
                      {u.username}
                    </p>
                    {u.description && (
                      <p className="text-xs text-[var(--fg-muted)] truncate">{u.description}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdd(u.username, u.id)}
                  disabled={isSent || sendingId === u.id}
                  className={`min-h-10 px-3.5 rounded-[10px] text-xs font-bold shrink-0 inline-flex items-center gap-1.5 ${
                    isSent ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]' : 'btn-primary'
                  }`}
                >
                  {isSent ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {t.friends.sent}
                    </>
                  ) : sendingId === u.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    t.friends.add
                  )}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
