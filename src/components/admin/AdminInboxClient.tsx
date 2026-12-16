'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  MessageCircle,
  Lightbulb,
  Palette,
  Send,
  User,
  ArrowLeft,
  Gamepad2,
  ShoppingBag,
  Bug,
  Monitor,
  Smile,
  Zap,
  Check,
  Unlock,
  RotateCcw,
  Rocket,
  Loader2,
  Search,
} from 'lucide-react'
import { sendMessage } from '@/app/chat/actions'
import {
  updateTheme,
  unlockSmilingFriendsAdmin,
  resetSmilingFriends,
  unlockStarWarsAdmin,
  resetStarWarsProgress,
} from '@/app/dashboard/actions'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { starWarsAudio } from '@/utils/starWarsAudio'
import { getDictionary, type Locale } from '@/lib/i18n'
import type { ThemeId } from '@/lib/auth-server'

type InboxTab = 'chat' | 'suggestions' | 'themes'
type SuggestionFilter = 'all' | 'feature' | 'game' | 'product' | 'bug'

export interface InboxUser {
  id: string
  username: string | null
  email: string | null
  avatar_url: string | null
}

export interface InboxMessage {
  id: string
  sender_id: string
  receiver_id: string
  content: string
  created_at: string
}

export interface InboxSuggestion {
  id: string
  user_id: string
  type: string
  description: string
  created_at: string
  profiles?: { username?: string | null } | null
}

interface AdminInboxClientProps {
  lang: Locale
  adminId: string
  currentTheme: ThemeId
  sfUnlockedCount: number
  swUnlockedCount: number
  users: InboxUser[]
  messages: InboxMessage[]
  suggestions: InboxSuggestion[]
}

export function AdminInboxClient({
  lang,
  adminId,
  currentTheme,
  sfUnlockedCount,
  swUnlockedCount,
  users,
  messages,
  suggestions,
}: AdminInboxClientProps) {
  const t = getDictionary(lang)
  const isEs = lang === 'es'

  const [tab, setTab] = useState<InboxTab>('chat')

  // --- TAB 1: LIVE SUPPORT CHAT ---
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [chatSearch, setChatSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // --- TAB 2: SUGGESTIONS (ALL 4 TYPES) ---
  const [suggFilter, setSuggFilter] = useState<SuggestionFilter>('all')

  // --- TAB 3: THEMES & SANDBOX ---
  const [themeBusy, setThemeBusy] = useState<string | null>(null)
  const [themeFeedback, setThemeFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  )
  const [confirmReset, setConfirmReset] = useState<'sf' | 'sw' | null>(null)

  const userConversations = useMemo(() => {
    const q = chatSearch.trim().toLowerCase()
    const nonAdmins = users.filter((u) => u.id !== adminId)

    const enriched = nonAdmins.map((u) => {
      const thread = messages.filter((m) => m.sender_id === u.id || m.receiver_id === u.id)
      const lastMsg = thread.length > 0 ? thread[thread.length - 1] : null
      return {
        user: u,
        lastMsg,
        lastTime: lastMsg ? new Date(lastMsg.created_at).getTime() : 0,
        count: thread.length,
      }
    })

    // Show users with messages by default; if searching, show all matching users
    const filtered = q
      ? enriched.filter((entry) =>
          (entry.user.username || entry.user.email || '').toLowerCase().includes(q)
        )
      : enriched.filter((entry) => entry.count > 0)

    return filtered.sort((a, b) => b.lastTime - a.lastTime)
  }, [users, adminId, messages, chatSearch])

  const activeThread = useMemo(() => {
    if (!selectedUserId) return []
    return messages.filter(
      (m) => m.sender_id === selectedUserId || m.receiver_id === selectedUserId
    )
  }, [messages, selectedUserId])

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  )

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [selectedUserId, activeThread.length])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim() || !selectedUserId || sending) return
    setSending(true)
    try {
      const fd = new FormData()
      fd.append('content', draft.trim())
      fd.append('receiverId', selectedUserId)
      await sendMessage(fd)
      setDraft('')
    } finally {
      setSending(false)
    }
  }

  // Suggestions categorized across ALL 4 types (fixing the old hidden product & bug bug)
  const suggestionCounts = useMemo(() => {
    const counts = { all: suggestions.length, feature: 0, game: 0, product: 0, bug: 0 }
    for (const s of suggestions) {
      if (s.type === 'feature') counts.feature += 1
      else if (s.type === 'game') counts.game += 1
      else if (s.type === 'product') counts.product += 1
      else if (s.type === 'bug') counts.bug += 1
    }
    return counts
  }, [suggestions])

  const filteredSuggestions = useMemo(() => {
    if (suggFilter === 'all') return suggestions
    return suggestions.filter((s) => s.type === suggFilter)
  }, [suggestions, suggFilter])

  const runThemeOp = async (id: string, fn: () => Promise<void>, successMsg: string) => {
    setThemeBusy(id)
    setThemeFeedback(null)
    try {
      await fn()
      setThemeFeedback({ kind: 'ok', text: successMsg })
    } catch (e: unknown) {
      setThemeFeedback({
        kind: 'err',
        text: e instanceof Error ? e.message : isEs ? 'Error en la operación.' : 'Operation failed.',
      })
    } finally {
      setThemeBusy(null)
      setConfirmReset(null)
    }
  }

  const getSuggestionBadge = (type: string) => {
    switch (type) {
      case 'game':
        return {
          label: t.suggest.game,
          icon: Gamepad2,
          cls: 'bg-[var(--accent-soft)] text-[var(--accent-bright)]',
        }
      case 'product':
        return {
          label: t.suggest.product,
          icon: ShoppingBag,
          cls: 'bg-[var(--status-success-bg)] text-[var(--status-success)]',
        }
      case 'bug':
        return {
          label: t.suggest.bug,
          icon: Bug,
          cls: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]',
        }
      default:
        return {
          label: t.suggest.feature,
          icon: Lightbulb,
          cls: 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
        }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--fg-primary)]">
          {t.admin.inboxTitle}
        </h1>
        <p className="text-sm text-[var(--fg-muted)] mt-1">
          {isEs
            ? 'Responde soporte en vivo, revisa las 4 categorías de sugerencias y controla los temas desbloqueables.'
            : 'Reply to live support chats, review all 4 suggestion categories, and control theme worlds.'}
        </p>
      </div>

      {/* 3 Segmented Tabs */}
      <div
        role="tablist"
        aria-label={t.admin.inboxTitle}
        className="grid grid-cols-3 gap-2"
      >
        {[
          {
            id: 'chat' as const,
            label: t.admin.tabChat,
            icon: MessageCircle,
            count: userConversations.length,
          },
          {
            id: 'suggestions' as const,
            label: t.admin.tabSuggestions,
            icon: Lightbulb,
            count: suggestions.length,
          },
          {
            id: 'themes' as const,
            label: t.admin.tabThemes,
            icon: Palette,
            count: null,
          },
        ].map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-12 px-3 py-2.5 rounded-[12px] border text-xs sm:text-sm font-semibold flex items-center justify-center sm:justify-between gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== null && (
                <span className="hidden sm:inline-flex text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--fg-muted)] tabular-nums">
                  {item.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: LIVE SUPPORT CHAT */}
      {tab === 'chat' && (
        <div className="surface-card overflow-hidden flex flex-col md:flex-row h-[560px]">
          {/* Conversation List */}
          <div
            className={`w-full md:w-80 border-r border-[var(--border-default)] flex flex-col ${
              selectedUserId ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-3 border-b border-[var(--border-default)]">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder={isEs ? 'Buscar usuario o iniciar chat...' : 'Search or start chat...'}
                  className="w-full min-h-10 pl-9 pr-3 input-field text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-default)] custom-scrollbar">
              {userConversations.length === 0 ? (
                <p className="p-8 text-center text-xs text-[var(--fg-muted)]">
                  {isEs ? 'No hay conversaciones activas.' : 'No active conversations yet.'}
                </p>
              ) : (
                userConversations.map(({ user, lastMsg }) => {
                  const active = selectedUserId === user.id
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => setSelectedUserId(user.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.username || 'User'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-4 h-4 text-[var(--fg-muted)]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[var(--fg-primary)] truncate">
                          {user.username || user.email}
                        </p>
                        <p className="text-xs text-[var(--fg-muted)] truncate mt-0.5">
                          {lastMsg?.content ||
                            (isEs ? 'Iniciar conversación' : 'Start conversation')}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Active Conversation Pane */}
          {selectedUser ? (
            <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-canvas)]">
              <div className="px-4 py-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  aria-label={t.common.back}
                  className="md:hidden min-w-10 min-h-10 rounded-[10px] btn-secondary flex items-center justify-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-9 h-9 rounded-full overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                  {selectedUser.avatar_url ? (
                    <img
                      src={selectedUser.avatar_url}
                      alt={selectedUser.username || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-[var(--fg-muted)]" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[var(--fg-primary)] truncate">
                    {selectedUser.username || selectedUser.email}
                  </h2>
                  <p className="text-xs text-[var(--status-success)]">{t.messages.online}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 custom-scrollbar">
                {activeThread.length === 0 ? (
                  <p className="text-center text-xs text-[var(--fg-muted)] py-12">
                    {isEs
                      ? 'Envía el primer mensaje a este usuario.'
                      : 'Send the first message to this user.'}
                  </p>
                ) : (
                  activeThread.map((msg) => {
                    const isMe = msg.sender_id === adminId
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`px-4 py-2.5 rounded-[16px] max-w-[82%] text-sm leading-relaxed ${
                            isMe
                              ? 'bg-[var(--accent)] text-[var(--fg-on-accent)] rounded-br-[4px] font-medium'
                              : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border border-[var(--border-default)] rounded-bl-[4px]'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[11px] text-[var(--fg-muted)] mt-1 px-1 tabular-nums">
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-3 border-t border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-2"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={isEs ? 'Escribe tu respuesta...' : 'Write a reply...'}
                  className="flex-1 min-h-11 px-4 input-field text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="min-h-11 px-4 btn-primary text-sm inline-flex items-center gap-1.5 shrink-0 disabled:opacity-40"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{t.messages.send}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="hidden md:flex flex-1 flex-col items-center justify-center text-sm text-[var(--fg-muted)] gap-2.5 bg-[var(--bg-canvas)]">
              <MessageCircle className="w-10 h-10 opacity-35 text-[var(--accent-bright)]" />
              <p>
                {isEs
                  ? 'Selecciona un usuario para ver o iniciar la conversación.'
                  : 'Select a user to view or start a conversation.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL 4 SUGGESTION CATEGORIES */}
      {tab === 'suggestions' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'all', label: t.common.all, count: suggestionCounts.all },
                { id: 'feature', label: t.suggest.feature, count: suggestionCounts.feature },
                { id: 'game', label: t.suggest.game, count: suggestionCounts.game },
                { id: 'product', label: t.suggest.product, count: suggestionCounts.product },
                { id: 'bug', label: t.suggest.bug, count: suggestionCounts.bug },
              ] as const
            ).map((chip) => {
              const active = suggFilter === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSuggFilter(chip.id)}
                  className={`min-h-10 px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {chip.label} ({chip.count})
                </button>
              )
            })}
          </div>

          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {filteredSuggestions.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                {isEs ? 'No hay sugerencias en esta categoría.' : 'No suggestions in this category.'}
              </p>
            ) : (
              filteredSuggestions.map((s) => {
                const badge = getSuggestionBadge(s.type)
                const Icon = badge.icon
                return (
                  <div key={s.id} className="p-4 sm:p-5 space-y-2 list-virtualized">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {badge.label}
                        </span>
                        <span className="text-sm font-bold text-[var(--fg-primary)]">
                          {s.profiles?.username || s.user_id.slice(0, 8)}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--fg-muted)] tabular-nums">
                        {new Date(s.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--fg-secondary)] leading-relaxed whitespace-pre-wrap">
                      {s.description}
                    </p>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: THEMES & GAME WORLD SANDBOX CONTROLS */}
      {tab === 'themes' && (
        <div className="space-y-6">
          {themeFeedback && (
            <div
              role="status"
              className={`px-4 py-3 rounded-[12px] text-xs sm:text-sm font-semibold ${
                themeFeedback.kind === 'ok'
                  ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                  : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
              }`}
            >
              {themeFeedback.text}
            </div>
          )}

          {/* Quick Theme Switcher */}
          <section className="space-y-3">
            <h2 className="font-display font-bold text-base sm:text-lg text-[var(--fg-primary)]">
              {isEs ? 'Cambio rápido de tema activo' : 'Active theme switcher'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'normal' as ThemeId,
                    label: t.themes.normalName,
                    sub: t.themes.normalSub,
                    icon: Monitor,
                  },
                  {
                    id: 'smiling_friends' as ThemeId,
                    label: t.themes.sfName,
                    sub: t.themes.sfSub,
                    icon: Smile,
                  },
                  {
                    id: 'star_wars' as ThemeId,
                    label: t.themes.swName,
                    sub: t.themes.swSub,
                    icon: Zap,
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon
                const active = currentTheme === item.id
                const busy = themeBusy === `theme_${item.id}`
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={themeBusy !== null}
                    onClick={() =>
                      runThemeOp(
                        `theme_${item.id}`,
                        async () => {
                          if (item.id === 'star_wars') starWarsAudio.playLightsaberIgnite()
                          await updateTheme(item.id)
                        },
                        isEs ? `Tema cambiado a ${item.label}.` : `Switched theme to ${item.label}.`
                      )
                    }
                    className={`p-4 rounded-[14px] border text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--border-accent)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[var(--fg-primary)] truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-[var(--fg-muted)] line-clamp-1 mt-0.5">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-bright)] shrink-0" />
                    ) : active ? (
                      <Check className="w-4 h-4 text-[var(--status-success)] shrink-0" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </section>

          {/* World Progress Unlock & Reset Controls for BOTH Worlds */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Smiling Friends World */}
            <div className="surface-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[var(--status-warning-bg)] text-[var(--status-warning)] flex items-center justify-center shrink-0">
                    <Smile className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-[var(--fg-primary)]">
                      Smiling Friends Labs
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                      {sfUnlockedCount}/6 {isEs ? 'personajes desbloqueados' : 'characters unlocked'}
                    </p>
                  </div>
                </div>

                <Link
                  href="/games/smiling-friends"
                  className="min-h-9 px-3 rounded-[10px] btn-secondary text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{isEs ? 'Abrir mundo' : 'Open world'}</span>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={themeBusy !== null}
                  onClick={() =>
                    runThemeOp(
                      'unlock_sf',
                      unlockSmilingFriendsAdmin,
                      isEs
                        ? 'Smiling Friends desbloqueado (6/6) y activado.'
                        : 'Smiling Friends unlocked (6/6) and activated.'
                    )
                  }
                  className="min-h-11 px-3 btn-primary text-xs inline-flex items-center justify-center gap-1.5"
                >
                  {themeBusy === 'unlock_sf' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                  <span>{isEs ? 'Desbloquear todo' : 'Unlock all'}</span>
                </button>

                <button
                  type="button"
                  disabled={themeBusy !== null}
                  onClick={() => setConfirmReset('sf')}
                  className="min-h-11 px-3 btn-danger text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{isEs ? 'Resetear progreso' : 'Reset progress'}</span>
                </button>
              </div>
            </div>

            {/* Star Wars World */}
            <div className="surface-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[var(--status-info-bg)] text-[var(--status-info)] flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-[var(--fg-primary)]">
                      Star Wars: Galactic Arena
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                      {swUnlockedCount}/6 {isEs ? 'héroes desbloqueados' : 'heroes unlocked'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href="/games/star-wars"
                    className="min-h-9 px-2.5 rounded-[10px] btn-secondary text-xs inline-flex items-center gap-1"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>{isEs ? 'Usuario' : 'User'}</span>
                  </Link>
                  <Link
                    href="/admin/sandbox/star-wars"
                    className="min-h-9 px-2.5 rounded-[10px] btn-secondary text-xs inline-flex items-center gap-1"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Sandbox</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={themeBusy !== null}
                  onClick={() =>
                    runThemeOp(
                      'unlock_sw',
                      unlockStarWarsAdmin,
                      isEs
                        ? 'Star Wars desbloqueado (6/6) y activado.'
                        : 'Star Wars unlocked (6/6) and activated.'
                    )
                  }
                  className="min-h-11 px-3 btn-primary text-xs inline-flex items-center justify-center gap-1.5"
                >
                  {themeBusy === 'unlock_sw' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                  <span>{isEs ? 'Desbloquear tema' : 'Unlock theme'}</span>
                </button>

                <button
                  type="button"
                  disabled={themeBusy !== null}
                  onClick={() => setConfirmReset('sw')}
                  className="min-h-11 px-3 btn-danger text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{isEs ? 'Resetear Star Wars' : 'Reset Star Wars'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* CONFIRM RESET THEME PROGRESS */}
      <ConfirmDialog
        isOpen={confirmReset !== null}
        onClose={() => setConfirmReset(null)}
        onConfirm={() => {
          if (confirmReset === 'sf') {
            return runThemeOp(
              'reset_sf',
              resetSmilingFriends,
              isEs ? 'Progreso de Smiling Friends reseteado.' : 'Smiling Friends progress reset.'
            )
          }
          if (confirmReset === 'sw') {
            return runThemeOp(
              'reset_sw',
              resetStarWarsProgress,
              isEs ? 'Progreso de Star Wars reseteado.' : 'Star Wars progress reset.'
            )
          }
        }}
        title={
          confirmReset === 'sf'
            ? isEs
              ? '¿Resetear Smiling Friends?'
              : 'Reset Smiling Friends?'
            : isEs
            ? '¿Resetear Star Wars?'
            : 'Reset Star Wars?'
        }
        body={
          isEs
            ? 'Se reiniciarán los personajes desbloqueados de tu cuenta admin y el tema volverá a Fandi Editorial.'
            : 'This will reset your admin unlocked characters for this world and restore the Normal theme.'
        }
        confirmLabel={isEs ? 'Resetear' : 'Reset'}
        cancelLabel={t.common.cancel}
        loading={themeBusy === 'reset_sf' || themeBusy === 'reset_sw'}
        tone="danger"
      />
    </div>
  )
}
