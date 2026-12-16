'use client'

import { useState, useRef, useEffect } from 'react'
import { MessageCircle, Send, Loader2 } from 'lucide-react'
import { sendMessage } from '@/app/chat/actions'
import { getDictionary, type Locale } from '@/lib/i18n'

interface MessageRow {
  id: string
  sender_id: string
  receiver_id: string
  content: string
  created_at: string
}

export function SupportChatClient({
  userId,
  adminId,
  initialMessages,
  lang,
}: {
  userId: string
  adminId: string | null
  initialMessages: MessageRow[]
  lang: Locale
}) {
  const t = getDictionary(lang)
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [initialMessages.length])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || !adminId || sending) return
    setSending(true)
    try {
      const fd = new FormData()
      fd.set('content', content.trim())
      fd.set('receiverId', adminId)
      await sendMessage(fd)
      setContent('')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.messages.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.messages.subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] shrink-0">
          <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" />
          {t.messages.online}
        </span>
      </div>

      <section className="surface-card flex flex-col h-[calc(100dvh-16rem)] min-h-[420px] max-h-[680px] overflow-hidden">
        {/* Message Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {initialMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2.5">
              <MessageCircle className="w-8 h-8 text-[var(--fg-muted)]" />
              <p className="text-sm text-[var(--fg-muted)] max-w-xs">{t.messages.empty}</p>
            </div>
          ) : (
            initialMessages.map((msg) => {
              const isMe = msg.sender_id === userId
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`px-4 py-2.5 rounded-[14px] max-w-[85%] text-sm leading-relaxed ${
                      isMe
                        ? 'bg-[var(--accent)] text-[var(--fg-on-accent)] font-medium rounded-br-[4px]'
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
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-[var(--border-default)] bg-[var(--bg-input)] flex items-center gap-2"
        >
          <label htmlFor="support-message-input" className="sr-only">
            {t.messages.placeholder}
          </label>
          <input
            id="support-message-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t.messages.placeholder}
            disabled={!adminId}
            className="input-field flex-1 px-3.5 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !content.trim() || !adminId}
            aria-label={t.messages.send}
            className="min-w-12 min-h-12 px-4 btn-primary flex items-center justify-center disabled:opacity-40"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </section>
    </div>
  )
}
