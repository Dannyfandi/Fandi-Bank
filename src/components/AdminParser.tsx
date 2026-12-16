'use client'

import { useState } from 'react'
import { Sparkles, Check, ArrowDownLeft, ArrowUpRight, AlertCircle, Loader2 } from 'lucide-react'
import { applyBulkDebtsAndPayments } from '@/app/admin/actions'
import { formatCOP } from '@/utils/currency'
import type { Locale } from '@/lib/i18n'

type ProfileOption = { id: string; username: string | null; email: string | null }
type ParsedEntry = { type: 'debt' | 'payment'; amount: number; description: string }

export function AdminParser({
  users,
  onClose,
  lang = 'es',
}: {
  users: ProfileOption[]
  onClose?: () => void
  lang?: Locale
}) {
  const isEs = lang === 'es'
  const [text, setText] = useState('')
  const [parsedData, setParsedData] = useState<{ name: string; entries: ParsedEntry[] }>({
    name: '',
    entries: [],
  })
  const [selectedUserId, setSelectedUserId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  )

  const handleParse = () => {
    if (!text.trim()) return
    setFeedback(null)

    let nameStr = ''
    let contentStr = text

    if (text.includes(':')) {
      const parts = text.split(':')
      nameStr = parts[0].trim()
      contentStr = parts.slice(1).join(':').trim()
    }

    let normalized = contentStr.trim()
    if (!normalized.startsWith('+') && !normalized.startsWith('-')) {
      normalized = '+ ' + normalized
    }

    const regex = /([+-])\s*(\d+)[kK]\s*([^+\-\n]*)/g
    const results: ParsedEntry[] = []
    let match: RegExpExecArray | null

    while ((match = regex.exec(normalized)) !== null) {
      const sign = match[1]
      const amountCOP = parseInt(match[2], 10) * 1000
      const desc = match[3].trim()

      if (sign === '+') {
        results.push({ type: 'debt', amount: amountCOP, description: desc || 'Varios' })
      } else if (sign === '-') {
        results.push({ type: 'payment', amount: amountCOP, description: desc || 'Pago (Manual)' })
      }
    }

    if (results.length === 0) {
      setFeedback({
        kind: 'error',
        text: isEs
          ? 'No se encontraron montos con formato "20k" o "- 50k". Revisa la cadena.'
          : 'Could not find any amounts formatted like "20k" or "- 50k". Check your syntax.',
      })
      return
    }

    setParsedData({ name: nameStr, entries: results })

    if (nameStr) {
      const matchedUser = users.find(
        (u) => u.username?.toLowerCase() === nameStr.toLowerCase()
      )
      if (matchedUser) setSelectedUserId(matchedUser.id)
    }
  }

  const handleSubmit = async () => {
    if (!selectedUserId || parsedData.entries.length === 0 || isSubmitting) return
    setIsSubmitting(true)
    setFeedback(null)

    try {
      const formData = new FormData()
      formData.append('userId', selectedUserId)
      formData.append('entries', JSON.stringify(parsedData.entries))
      await applyBulkDebtsAndPayments(formData)

      setParsedData({ name: '', entries: [] })
      setText('')
      setFeedback({
        kind: 'success',
        text: isEs
          ? 'Movimientos guardados en la base de datos.'
          : 'Entries committed to the database.',
      })
      if (onClose) {
        setTimeout(onClose, 900)
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: isEs ? 'Error al guardar los movimientos.' : 'Failed to commit entries.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
        {isEs ? (
          <>
            Pega tus notas (ej.{' '}
            <code className="font-mono text-[var(--accent-bright)] bg-[var(--accent-soft)] px-1.5 py-0.5 rounded">
              Ferb: 200k Cena + 12k - 750k
            </code>
            ). Asegúrate de incluir la &quot;k&quot; en los montos.
          </>
        ) : (
          <>
            Paste your raw notes (e.g.{' '}
            <code className="font-mono text-[var(--accent-bright)] bg-[var(--accent-soft)] px-1.5 py-0.5 rounded">
              Ferb: 200k Dinner + 12k - 750k
            </code>
            ). Make sure amounts end with &quot;k&quot;.
          </>
        )}
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={isEs ? 'Pega tus notas aquí...' : 'Paste notes string here...'}
        rows={4}
        className="w-full px-3.5 py-3 input-field font-mono text-sm resize-none"
      />

      <button
        type="button"
        onClick={handleParse}
        className="w-full min-h-11 px-4 btn-secondary text-sm flex items-center justify-center gap-2"
      >
        <Sparkles className="w-4 h-4 text-[var(--accent-bright)]" />
        <span>{isEs ? 'Analizar notas' : 'Parse notes'}</span>
      </button>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] text-xs font-semibold ${
            feedback.kind === 'success'
              ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
          }`}
        >
          {feedback.kind === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {parsedData.entries.length > 0 && (
        <div className="space-y-4 pt-3 border-t border-[var(--border-default)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-sm font-bold text-[var(--fg-primary)]">
              {parsedData.name
                ? `${isEs ? 'Vista previa' : 'Preview'}: ${parsedData.name}`
                : isEs
                ? 'Elementos detectados'
                : 'Parsed entries'}
            </h3>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-2 min-h-10 input-field text-xs sm:text-sm"
            >
              <option value="">{isEs ? 'Asignar usuario...' : 'Map to user...'}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username || u.email}
                </option>
              ))}
            </select>
          </div>

          <ul className="divide-y divide-[var(--border-default)] surface-card max-h-52 overflow-y-auto custom-scrollbar">
            {parsedData.entries.map((entry, idx) => (
              <li
                key={`${entry.type}-${idx}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 text-[var(--fg-primary)] truncate">
                  {entry.type === 'payment' ? (
                    <ArrowDownLeft className="w-4 h-4 text-[var(--status-success)] shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-[var(--status-danger)] shrink-0" />
                  )}
                  <span className="truncate">{entry.description}</span>
                </span>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    entry.type === 'payment'
                      ? 'text-[var(--status-success)]'
                      : 'text-[var(--status-danger)]'
                  }`}
                >
                  {entry.type === 'payment' ? '-' : '+'}
                  {formatCOP(entry.amount)}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !selectedUserId}
            className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>
              {isSubmitting
                ? isEs
                  ? 'Guardando...'
                  : 'Committing...'
                : isEs
                ? 'Guardar en base de datos'
                : 'Commit to database'}
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
