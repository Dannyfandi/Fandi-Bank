'use client'

import { memo, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  Receipt,
  Search,
  Star,
  Calendar,
  ArrowUpDown,
  ArrowRight,
  Coins,
} from 'lucide-react'
import { formatCOP } from '@/utils/currency'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { getDictionary, type Locale } from '@/lib/i18n'

interface DebtRowData {
  id: string
  description: string
  amount: number | string
  paid_amount: number | string
  status: string
  is_loan: boolean
  created_at: string
  fully_paid_at?: string | null
}

interface AllocationRow {
  id: string
  debt_id: string
  allocated_amount: number | string
  created_at?: string
  payments?: { created_at?: string } | null
}

interface DashboardClientProps {
  debts: DebtRowData[]
  allocations: AllocationRow[]
  totalOwed: number
  credits: number
  score: number
  coins: number
  isSuspended: boolean
  pendingEventCount: number
  lang: Locale
  interestMap: Record<string, number>
}

const DebtRow = memo(function DebtRow({
  debt,
  interest,
  allocations,
  t,
}: {
  debt: DebtRowData
  interest: number
  allocations: AllocationRow[]
  t: ReturnType<typeof getDictionary>
}) {
  const amount = Number(debt.amount)
  const paid = Number(debt.paid_amount || 0)
  const remaining = Math.max(0, amount + interest - paid)
  const isPaid = debt.status === 'paid'

  return (
    <article className="list-virtualized px-4 py-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-sm text-[var(--fg-primary)] truncate">
              {debt.description}
            </h3>
            {debt.is_loan && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning)]">
                {t.dashboard.loanBadge}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5 tabular-nums">
            {new Date(debt.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p
            className={`font-display font-bold text-sm tabular-nums ${
              isPaid ? 'text-[var(--status-success)]' : 'text-[var(--fg-primary)]'
            }`}
          >
            {isPaid ? formatCOP(amount + interest) : formatCOP(remaining)}
          </p>
          <span
            className={`inline-block text-[11px] font-semibold mt-0.5 ${
              isPaid ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
            }`}
          >
            {isPaid ? t.common.paid : t.common.pending}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-[var(--fg-muted)]">
        <span>
          {t.dashboard.initialAmount}:{' '}
          <strong className="text-[var(--fg-primary)] font-semibold">{formatCOP(amount)}</strong>
        </span>
        {interest > 0 && (
          <span>
            {t.dashboard.accruedInterest}:{' '}
            <strong className="text-[var(--status-warning)] font-semibold">
              +{formatCOP(interest)}
            </strong>
          </span>
        )}
        {paid > 0 && (
          <span>
            {t.dashboard.paidAmount}:{' '}
            <strong className="text-[var(--status-success)] font-semibold">
              {formatCOP(paid)}
            </strong>
          </span>
        )}
      </div>

      {allocations.length > 0 && (
        <details className="group/alloc pt-1">
          <summary className="cursor-pointer list-none inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-bright)] select-none">
            <span>
              {t.dashboard.paymentHistory} ({allocations.length})
            </span>
            <ChevronDown className="w-3.5 h-3.5 transition-transform group-open/alloc:rotate-180" />
          </summary>
          <div className="mt-2 pl-3 border-l border-[var(--border-strong)] space-y-1.5">
            {allocations.map((alloc) => (
              <div
                key={alloc.id}
                className="flex items-center justify-between text-xs tabular-nums"
              >
                <span className="text-[var(--fg-muted)]">
                  {new Date(
                    alloc.payments?.created_at || alloc.created_at || debt.created_at
                  ).toLocaleDateString()}
                </span>
                <span className="font-bold text-[var(--status-success)]">
                  +{formatCOP(alloc.allocated_amount)}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </article>
  )
})

export function DashboardClient({
  debts,
  allocations,
  totalOwed,
  credits,
  score,
  coins,
  isSuspended,
  pendingEventCount,
  lang,
  interestMap,
}: DashboardClientProps) {
  const t = getDictionary(lang)
  const [debtsOpen, setDebtsOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'alpha'>('date')
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc')
  const [copied, setCopied] = useState(false)

  const nequiKey = 'dannyfandi.3@gmail.com'

  const allocationsByDebt = useMemo(() => {
    const map = new Map<string, AllocationRow[]>()
    for (const a of allocations) {
      const list = map.get(a.debt_id)
      if (list) list.push(a)
      else map.set(a.debt_id, [a])
    }
    return map
  }, [allocations])

  const filteredDebts = useMemo(() => {
    const lower = query.trim().toLowerCase()
    const base = debts.filter((d) => {
      if (statusFilter === 'pending' && d.status !== 'pending') return false
      if (statusFilter === 'paid' && d.status !== 'paid') return false
      if (!lower) return true
      return (
        d.description?.toLowerCase().includes(lower) ||
        new Date(d.created_at).toLocaleDateString().includes(lower)
      )
    })

    return [...base].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'date') {
        cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      } else if (sortBy === 'amount') {
        cmp = Number(a.amount) - Number(b.amount)
      } else {
        cmp = (a.description || '').localeCompare(b.description || '')
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [debts, statusFilter, query, sortBy, sortDir])

  const pendingCount = useMemo(
    () => debts.filter((d) => d.status === 'pending').length,
    [debts]
  )

  const handleCopyNequi = async () => {
    try {
      await navigator.clipboard.writeText(nequiKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2600)
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  const toggleSort = (field: 'date' | 'amount' | 'alpha') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(field)
      setSortDir('desc')
    }
  }

  // Normalized score bar percentage (clamped 0-100 across -10 to +1000 range)
  const scoreProgress = Math.max(4, Math.min(100, Math.round(((score + 20) / 520) * 100)))

  return (
    <div className="space-y-6">
      {/* Suspended Warning */}
      {isSuspended && (
        <div
          role="alert"
          className="p-4 rounded-[14px] bg-[var(--status-danger-bg)] border border-[var(--status-danger)] flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[var(--status-danger)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display font-bold text-sm text-[var(--status-danger)]">
              {t.dashboard.suspendedTitle}
            </h2>
            <p className="text-xs text-[var(--fg-primary)] leading-relaxed">
              {t.dashboard.suspendedBody}
            </p>
          </div>
        </div>
      )}

      {/* DIFFERENTIATION ANCHOR: FANDI LEDGER CARD */}
      <section className="ledger-hero surface-elevated p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="font-mono text-xs font-medium text-[var(--fg-muted)] tracking-wide">
            {t.dashboard.accountLabel}
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {credits > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-bold tabular-nums">
                <CreditCard className="w-3.5 h-3.5" />
                {t.dashboard.creditBalance}: {formatCOP(credits)}
              </span>
            )}
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)] text-xs font-bold tabular-nums hover:bg-[var(--accent-soft-hover)] transition-colors"
            >
              <Coins className="w-3.5 h-3.5" />
              {coins.toLocaleString('es-CO')}
            </Link>
          </div>
        </div>

        {/* Balance Headline */}
        <div className="space-y-1">
          <h1 className="text-sm font-semibold text-[var(--fg-secondary)]">
            {totalOwed > 0 ? t.dashboard.totalOwed : t.dashboard.allClear}
          </h1>
          <p
            className={`font-display text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums leading-none ${
              totalOwed > 0
                ? 'text-[var(--fg-primary)] drop-shadow-[0_4px_20px_color-mix(in_srgb,var(--accent-bright)_52%,transparent)]'
                : 'text-[var(--status-success)] drop-shadow-[0_4px_18px_color-mix(in_srgb,var(--status-success)_35%,transparent)]'
            }`}
          >
            <AnimatedNumber value={totalOwed} formatAsCurrency={true} duration={650} />
          </p>
        </div>

        <div className="theme-divider" />

        {/* Score Health + Primary Quick Pay Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 max-w-xs space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--fg-secondary)] flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                {t.dashboard.fandiScore}
              </span>
              <span
                className={`font-bold tabular-nums sf-badge-motion ${
                  score >= 0 ? 'text-[var(--fg-primary)]' : 'text-[var(--status-danger)]'
                }`}
              >
                {score} {t.common.points}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-input)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${scoreProgress}%`,
                  backgroundColor: score >= 0 ? 'var(--accent)' : 'var(--status-danger)',
                }}
              />
            </div>
          </div>

          {totalOwed > 0 && (
            <div className="flex flex-col items-stretch sm:items-end gap-1">
              <button
                type="button"
                onClick={handleCopyNequi}
                className="min-h-12 px-5 btn-primary text-sm inline-flex items-center justify-center gap-2 sf-interactive"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? t.dashboard.quickPayCopied : t.dashboard.quickPay}</span>
              </button>
              {copied && (
                <span className="font-mono text-[11px] text-[var(--fg-muted)] text-center sm:text-right">
                  {nequiKey}
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Pending Events Contextual Strip (Only when user has pending invites) */}
      {pendingEventCount > 0 && (
        <Link
          href="/events"
          className="surface-card px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[var(--border-accent)] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-sm font-semibold text-[var(--fg-primary)] truncate">
              <span className="font-bold text-[var(--accent-bright)] tabular-nums">
                {pendingEventCount}
              </span>{' '}
              {t.dashboard.pendingInvitesAlert}
            </p>
          </div>
          <span className="text-xs font-bold text-[var(--accent-bright)] inline-flex items-center gap-1 shrink-0">
            {t.dashboard.goToEvents}
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* MY DEBTS ACCORDION (Closed by default on initial load as requested) */}
      <section className="surface-card overflow-hidden">
        <button
          type="button"
          onClick={() => setDebtsOpen((o) => !o)}
          aria-expanded={debtsOpen}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-base text-[var(--fg-primary)]">
                  {t.dashboard.myDebts}
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--fg-secondary)] tabular-nums">
                  {debts.length}
                </span>
                {pendingCount > 0 && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning)] tabular-nums">
                    {pendingCount} {t.dashboard.filterPending.toLowerCase()}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--fg-muted)] truncate mt-0.5">
                {t.dashboard.debtsSubtitle}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-[var(--fg-muted)] shrink-0 transition-transform duration-200 ${
              debtsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {debtsOpen && (
          <div className="border-t border-[var(--border-default)]">
            {/* Filter & Search Toolbar */}
            <div className="p-4 bg-[var(--bg-input)]/50 border-b border-[var(--border-default)] space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.dashboard.searchPlaceholder}
                    className="input-field pl-10 pr-3.5 py-2.5 text-sm"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter debts"
                  className="inline-flex p-0.5 rounded-[10px] bg-[var(--bg-input)] border border-[var(--border-default)] self-start"
                >
                  {(['all', 'pending', 'paid'] as const).map((status) => {
                    const active = statusFilter === status
                    const label =
                      status === 'all'
                        ? t.dashboard.filterAll
                        : status === 'pending'
                        ? t.dashboard.filterPending
                        : t.dashboard.filterPaid
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        aria-pressed={active}
                        className={`px-3 min-h-9 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                            : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {(['date', 'amount', 'alpha'] as const).map((field) => {
                  const active = sortBy === field
                  const label =
                    field === 'date'
                      ? t.dashboard.sortDate
                      : field === 'amount'
                      ? t.dashboard.sortAmount
                      : t.dashboard.sortAlpha
                  return (
                    <button
                      key={field}
                      type="button"
                      onClick={() => toggleSort(field)}
                      className={`inline-flex items-center gap-1 min-h-8 px-2.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                          : 'bg-transparent border-[var(--border-default)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      <span>{label}</span>
                      {active && <ArrowUpDown className="w-3 h-3" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Debts List */}
            {filteredDebts.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--fg-muted)]">
                {debts.length === 0 ? t.dashboard.noDebts : t.dashboard.noDebtsFiltered}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-default)]">
                {filteredDebts.map((debt) => (
                  <DebtRow
                    key={debt.id}
                    debt={debt}
                    interest={interestMap[debt.id] || 0}
                    allocations={allocationsByDebt.get(debt.id) || []}
                    t={t}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Subtle Brand Footer */}
      <footer className="pt-4 pb-2 text-center space-y-2">
        <p className="text-xs text-[var(--fg-muted)] max-w-xl mx-auto leading-relaxed">
          {t.common.termsBody}
        </p>
        <p className="font-mono text-[11px] text-[var(--fg-muted)] opacity-75">
          © 2026 {t.common.appName} · &ldquo;{t.common.tagline}&rdquo;
        </p>
      </footer>
    </div>
  )
}
