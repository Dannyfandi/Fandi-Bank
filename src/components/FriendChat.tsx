'use client'

import { useState, useRef } from 'react'
import { Send, Share2, Calendar, Loader2, MessageCircle } from 'lucide-react'
import { sendFriendMessage } from '@/app/friends/actions'
import { formatCOP } from '@/utils/currency'
import { getDictionary, type Locale } from '@/lib/i18n'

interface FriendMessageItem {
  id: string
  sender_id: string
  receiver_id: string
  content: string
  shared_debt_ids?: string[] | null
  created_at: string
}

interface FriendSharedDebtItem {
  id: string
  description: string
  amount: number | string
  created_at: string
}

interface FriendChatProps {
  currentUserId: string
  friendId: string
  friendName: string
  messages: FriendMessageItem[]
  myDebts: FriendSharedDebtItem[]
  allSharedDebts: FriendSharedDebtItem[]
  lang: Locale
}

export function FriendChat({
  currentUserId,
  friendId,
  messages,
  myDebts,
  allSharedDebts,
  lang,
}: FriendChatProps) {
  const t = getDictionary(lang)
  const [showShare, setShowShare] = useState(false)
  const [selectedDebts, setSelectedDebts] = useState<string[]>([])
  const [sending, setSending] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const toggleDebt = (id: string) => {
    setSelectedDebts((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    )
  }

  const selectAll = () => {
    setSelectedDebts(
      selectedDebts.length === myDebts.length ? [] : myDebts.map((d) => d.id)
    )
  }

  const handleSubmit = async (formData: FormData) => {
    if (sending) return
    setSending(true)
    try {
      await sendFriendMessage(formData)
      formRef.current?.reset()
      setSelectedDebts([])
      setShowShare(false)
    } finally {
      setSending(false)
    }
  }

  const findDebt = (dId: string) => allSharedDebts.find((x) => x.id === dId)

  return (
    <div className="flex flex-col h-[380px] sm:h-[440px]">
      <div className="flex-1 overflow-y-auto space-y-2.5 p-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[var(--fg-muted)] gap-1.5">
            <MessageCircle className="w-6 h-6" />
            <p className="text-xs">{t.friends.msgPh}</p>
          </div>
        )}
        {messages.map((msg) => {
          const isMine = msg.sender_id === currentUserId
          const hasShared = msg.shared_debt_ids && msg.shared_debt_ids.length > 0
          return (
            <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-[14px] text-sm ${
                  isMine
                    ? 'bg-[var(--accent)] text-[var(--fg-on-accent)] font-medium rounded-br-[4px]'
                    : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border border-[var(--border-default)] rounded-bl-[4px]'
                }`}
              >
                <p className="break-words">{msg.content}</p>
                {hasShared && (
                  <div className="mt-2 pt-2 border-t border-current/20 space-y-1">
                    <p className="text-[11px] font-bold opacity-80">{t.friends.sharedTx}</p>
                    {(msg.shared_debt_ids || []).map((dId: string) => {
                      const d = findDebt(dId)
                      return d ? (
                        <div key={dId} className="text-xs flex justify-between gap-3 tabular-nums">
                          <span className="truncate">{d.description}</span>
                          <span className="font-bold shrink-0">{formatCOP(d.amount)}</span>
                        </div>
                      ) : (
                        <div key={dId} className="text-xs opacity-70">
                          #{dId.slice(0, 8)}
                        </div>
                      )
                    })}
                  </div>
                )}
                <p className="text-[10px] opacity-65 mt-1 tabular-nums">
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {showShare && (
        <div className="border-t border-[var(--border-default)] bg-[var(--bg-input)] p-3.5 max-h-48 overflow-y-auto space-y-2 custom-scrollbar">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--fg-primary)]">
              {t.friends.shareTitle}
            </span>
            <div className="flex items-center gap-3">
              {myDebts.length > 0 && (
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-xs font-semibold text-[var(--accent-bright)] cursor-pointer"
                >
                  {t.friends.selectAll}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowShare(false)}
                className="text-xs text-[var(--fg-muted)] cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
          </div>

          {myDebts.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">{t.friends.noDebts}</p>
          ) : (
            <div className="space-y-1">
              {myDebts.map((d) => (
                <label
                  key={d.id}
                  className={`flex items-center gap-2.5 p-2 rounded-[10px] cursor-pointer text-xs border ${
                    selectedDebts.includes(d.id)
                      ? 'bg-[var(--accent-soft)] border-[var(--border-accent)]'
                      : 'border-transparent hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedDebts.includes(d.id)}
                    onChange={() => toggleDebt(d.id)}
                    className="accent-[var(--accent)]"
                  />
                  <span className="flex-1 text-[var(--fg-primary)] truncate">{d.description}</span>
                  <span className="text-[var(--fg-muted)] inline-flex items-center gap-1 shrink-0 tabular-nums">
                    <Calendar className="w-3 h-3" />
                    {new Date(d.created_at).toLocaleDateString()}
                  </span>
                  <span className="font-bold text-[var(--fg-primary)] shrink-0 tabular-nums">
                    {formatCOP(d.amount)}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <form
        ref={formRef}
        action={handleSubmit}
        className="border-t border-[var(--border-default)] bg-[var(--bg-input)] p-2.5 flex gap-2 items-center"
      >
        <input type="hidden" name="receiverId" value={friendId} />
        <input type="hidden" name="sharedDebtIds" value={JSON.stringify(selectedDebts)} />
        <button
          type="button"
          onClick={() => setShowShare((s) => !s)}
          aria-label={t.friends.shareTitle}
          className={`min-w-11 min-h-11 rounded-[10px] flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
            showShare
              ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-muted)]'
          }`}
        >
          <Share2 className="w-4 h-4" />
        </button>
        <input
          name="content"
          type="text"
          placeholder={t.friends.msgPh}
          className="input-field flex-1 px-3 py-2.5 text-sm min-w-0"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label={t.messages.send}
          className="min-w-11 min-h-11 px-3.5 btn-primary flex items-center justify-center shrink-0 disabled:opacity-40"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </div>
  )
}
