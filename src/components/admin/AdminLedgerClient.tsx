'use client'

import { useState, useMemo, useTransition } from 'react'
import {
  Users,
  Receipt,
  Wallet,
  Search,
  Star,
  User,
  ChevronDown,
  Check,
  Trash2,
  Undo2,
  X,
  Loader2,
} from 'lucide-react'
import { formatCOP } from '@/utils/currency'
import { markDebtPaid, deleteDebt, reversePayment } from '@/app/admin/actions'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { getDictionary, type Locale } from '@/lib/i18n'

type LedgerTab = 'balances' | 'receipts' | 'payments'
type BalanceSort = 'debt' | 'name' | 'score'

export interface UserLedgerSummary {
  id: string
  username: string
  email: string
  avatarUrl: string | null
  totalRemaining: number
  creditBalance: number
  score: number
  isSuspended: boolean
  debtCount: number
}

export interface LedgerDebt {
  id: string
  user_id: string
  description: string
  amount: number
  paid_amount: number
  interest: number
  status: string
  is_loan: boolean
  created_at: string
  username: string
  avatarUrl: string | null
}

export interface LedgerAllocation {
  id: string
  payment_id: string
  debt_id: string
  allocated_amount: number
  created_at: string
  payment_date?: string | null
}

export interface LedgerPayment {
  id: string
  user_id: string
  username: string
  total_amount: number
  description?: string | null
  created_at: string
  allocationCount: number
}

interface AdminLedgerClientProps {
  lang: Locale
  users: UserLedgerSummary[]
  debts: LedgerDebt[]
  allocations: LedgerAllocation[]
  payments: LedgerPayment[]
}

export function AdminLedgerClient({
  lang,
  users,
  debts,
  allocations,
  payments,
}: AdminLedgerClientProps) {
  const t = getDictionary(lang)
  const isEs = lang === 'es'

  const [tab, setTab] = useState<LedgerTab>('balances')
  const [balanceSearch, setBalanceSearch] = useState('')
  const [balanceSort, setBalanceSort] = useState<BalanceSort>('debt')

  const [receiptSearch, setReceiptSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [paymentSearch, setPaymentSearch] = useState('')

  const [confirmDeleteDebtId, setConfirmDeleteDebtId] = useState<string | null>(null)
  const [confirmReversePaymentId, setConfirmReversePaymentId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Index allocations by debt_id for O(1) lookup
  const allocsByDebt = useMemo(() => {
    const map = new Map<string, LedgerAllocation[]>()
    for (const a of allocations) {
      const list = map.get(a.debt_id) || []
      list.push(a)
      map.set(a.debt_id, list)
    }
    return map
  }, [allocations])

  // Filtered & sorted user balances
  const filteredUsers = useMemo(() => {
    const q = balanceSearch.trim().toLowerCase()
    const list = q
      ? users.filter(
          (u) =>
            u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
        )
      : [...users]

    list.sort((a, b) => {
      if (balanceSort === 'debt') return b.totalRemaining - a.totalRemaining
      if (balanceSort === 'score') return b.score - a.score
      return a.username.localeCompare(b.username)
    })
    return list
  }, [users, balanceSearch, balanceSort])

  // Grouped receipts with search + date filters
  const groupedReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase()
    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null
    const endTs = endDate ? new Date(`${endDate}T23:59:59`).getTime() : null

    const map = new Map<
      string,
      { uid: string; username: string; avatarUrl: string | null; debts: LedgerDebt[] }
    >()

    for (const d of debts) {
      if (q) {
        const matchUser = d.username.toLowerCase().includes(q)
        const matchDesc = d.description.toLowerCase().includes(q)
        const matchDate = new Date(d.created_at).toLocaleDateString().toLowerCase().includes(q)
        if (!matchUser && !matchDesc && !matchDate) continue
      }

      if (startTs !== null || endTs !== null) {
        const ts = new Date(d.created_at).getTime()
        if (startTs !== null && ts < startTs) continue
        if (endTs !== null && ts > endTs) continue
      }

      const existing = map.get(d.user_id)
      if (existing) {
        existing.debts.push(d)
      } else {
        map.set(d.user_id, {
          uid: d.user_id,
          username: d.username,
          avatarUrl: d.avatarUrl,
          debts: [d],
        })
      }
    }

    return Array.from(map.values())
  }, [debts, receiptSearch, startDate, endDate])

  const filteredReceiptTotal = useMemo(() => {
    let sum = 0
    for (const group of groupedReceipts) {
      for (const d of group.debts) {
        sum += Number(d.amount)
      }
    }
    return sum
  }, [groupedReceipts])

  // Filtered payments
  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase()
    if (!q) return payments
    return payments.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    )
  }, [payments, paymentSearch])

  const handleMarkPaid = (debtId: string) => {
    setBusyId(debtId)
    startTransition(async () => {
      try {
        const fd = new FormData()
        fd.append('debtId', debtId)
        await markDebtPaid(fd)
      } finally {
        setBusyId(null)
      }
    })
  }

  const handleConfirmDeleteDebt = async () => {
    if (!confirmDeleteDebtId) return
    const id = confirmDeleteDebtId
    setBusyId(id)
    startTransition(async () => {
      try {
        const fd = new FormData()
        fd.append('debtId', id)
        await deleteDebt(fd)
      } finally {
        setBusyId(null)
        setConfirmDeleteDebtId(null)
      }
    })
  }

  const handleConfirmReversePayment = async () => {
    if (!confirmReversePaymentId) return
    const id = confirmReversePaymentId
    setBusyId(id)
    startTransition(async () => {
      try {
        const fd = new FormData()
        fd.append('paymentId', id)
        await reversePayment(fd)
      } finally {
        setBusyId(null)
        setConfirmReversePaymentId(null)
      }
    })
  }

  const hasReceiptFilters = Boolean(receiptSearch || startDate || endDate)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--fg-primary)]">
          {t.admin.ledgerTitle}
        </h1>
        <p className="text-sm text-[var(--fg-muted)] mt-1">
          {isEs
            ? 'Saldos consolidados, recibos de deuda individuales e historial de abonos.'
            : 'Consolidated balances, individual debt receipts, and payment history.'}
        </p>
      </div>

      {/* 3 Clean Tabs */}
      <div
        role="tablist"
        aria-label={t.admin.ledgerTitle}
        className="grid grid-cols-3 gap-2"
      >
        {[
          { id: 'balances' as const, label: t.admin.tabBalances, icon: Users, count: users.length },
          { id: 'receipts' as const, label: t.admin.tabReceipts, icon: Receipt, count: debts.length },
          { id: 'payments' as const, label: t.admin.tabPayments, icon: Wallet, count: payments.length },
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
              <span className="hidden sm:inline-flex text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--fg-muted)] tabular-nums">
                {item.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: USER BALANCES */}
      {tab === 'balances' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={balanceSearch}
                onChange={(e) => setBalanceSearch(e.target.value)}
                placeholder={isEs ? 'Buscar usuario...' : 'Search user...'}
                className="w-full min-h-11 pl-10 pr-4 input-field text-sm"
              />
            </div>
            <div className="inline-flex p-1 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)] self-start sm:self-auto">
              {(
                [
                  { id: 'debt', label: isEs ? 'Mayor deuda' : 'Highest debt' },
                  { id: 'score', label: isEs ? 'Puntaje' : 'Score' },
                  { id: 'name', label: 'A-Z' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setBalanceSort(s.id)}
                  className={`min-h-9 px-3 rounded-[9px] text-xs font-semibold transition-colors cursor-pointer ${
                    balanceSort === s.id
                      ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                      : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setReceiptSearch(u.username)
                  setTab('receipts')
                }}
                className={`surface-card p-5 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer list-virtualized ${
                  u.isSuspended ? 'border-[var(--status-danger)]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4 text-[var(--fg-muted)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[var(--fg-primary)] truncate">
                        {u.username}
                      </h3>
                      <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                        {u.debtCount} {t.admin.totalDebtsLabel}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 tabular-nums ${
                      u.score >= 0
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                        : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                    {u.score}
                  </span>
                </div>

                <p className="text-xs text-[var(--fg-muted)] mb-1">
                  {isEs ? 'Saldo pendiente' : 'Pending owed'}
                </p>
                <p
                  className={`font-display font-extrabold text-2xl tabular-nums ${
                    u.totalRemaining > 0
                      ? 'text-[var(--fg-primary)]'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  {formatCOP(u.totalRemaining)}
                </p>

                <div className="flex items-center gap-2 flex-wrap mt-3">
                  {u.isSuspended && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
                      {t.admin.suspended}
                    </span>
                  )}
                  {u.creditBalance > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--status-success-bg)] text-[var(--status-success)] tabular-nums">
                      +{formatCOP(u.creditBalance)} {isEs ? 'a favor' : 'credit'}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INDIVIDUAL DEBT RECEIPTS */}
      {tab === 'receipts' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                placeholder={
                  isEs
                    ? 'Buscar por usuario, concepto o fecha...'
                    : 'Search user, description, or date...'
                }
                className="w-full min-h-11 pl-10 pr-9 input-field text-sm"
              />
              {receiptSearch && (
                <button
                  type="button"
                  onClick={() => setReceiptSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <input
                type="date"
                aria-label={isEs ? 'Desde' : 'From'}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="flex-1 sm:w-40 min-h-11 px-3 input-field text-xs sm:text-sm"
              />
              <span className="text-xs text-[var(--fg-muted)]">–</span>
              <input
                type="date"
                aria-label={isEs ? 'Hasta' : 'To'}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="flex-1 sm:w-40 min-h-11 px-3 input-field text-xs sm:text-sm"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('')
                    setEndDate('')
                  }}
                  className="min-w-11 min-h-11 rounded-[12px] btn-secondary flex items-center justify-center"
                  aria-label="Clear dates"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {hasReceiptFilters && (
            <div className="surface-card px-4 py-3 flex items-center justify-between border-[var(--border-accent)]">
              <span className="text-xs font-semibold text-[var(--fg-secondary)]">
                {t.admin.filterTotal}
              </span>
              <span className="font-display font-extrabold text-base sm:text-lg text-[var(--accent-bright)] tabular-nums">
                {formatCOP(filteredReceiptTotal)}
              </span>
            </div>
          )}

          {groupedReceipts.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[var(--fg-muted)]">
              {isEs ? 'No se encontraron recibos.' : 'No matching receipts found.'}
            </div>
          ) : (
            <div className="space-y-3">
              {groupedReceipts.map((group) => (
                <details
                  key={group.uid}
                  open={groupedReceipts.length === 1 && hasReceiptFilters}
                  className="surface-card overflow-hidden group/userDebts"
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 p-4 sm:px-5 hover:bg-[var(--bg-elevated)] transition-colors select-none">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                        {group.avatarUrl ? (
                          <img
                            src={group.avatarUrl}
                            alt={group.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-4 h-4 text-[var(--accent-bright)]" />
                        )}
                      </div>
                      <span className="font-bold text-sm sm:text-base text-[var(--fg-primary)] truncate">
                        {group.username}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)] shrink-0 tabular-nums">
                        {group.debts.length} {t.admin.totalDebtsLabel}
                      </span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-[var(--fg-muted)] group-open/userDebts:rotate-180 transition-transform shrink-0" />
                  </summary>

                  <div className="border-t border-[var(--border-default)] divide-y divide-[var(--border-default)]">
                    {group.debts.map((debt) => {
                      const debtAllocs = allocsByDebt.get(debt.id) || []
                      const isBusy = busyId === debt.id
                      return (
                        <div
                          key={debt.id}
                          className="p-4 sm:px-5 space-y-2.5 list-virtualized"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="font-bold text-sm text-[var(--fg-primary)] break-words">
                                {debt.description}
                              </span>
                              {debt.is_loan && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--status-warning-bg)] text-[var(--status-warning)]">
                                  {t.dashboard.loanBadge}
                                </span>
                              )}
                              <span className="text-xs text-[var(--fg-muted)]">
                                {new Date(debt.created_at).toLocaleDateString()}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  debt.status === 'paid'
                                    ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                                    : 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                                }`}
                              >
                                {debt.status === 'paid' ? t.common.paid : t.common.pending}
                              </span>

                              {debt.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleMarkPaid(debt.id)}
                                  title={t.admin.markPaid}
                                  aria-label={t.admin.markPaid}
                                  className="min-w-10 min-h-10 rounded-[10px] bg-[var(--status-success-bg)] text-[var(--status-success)] hover:opacity-85 flex items-center justify-center transition-opacity cursor-pointer"
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Check className="w-4 h-4" />
                                  )}
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteDebtId(debt.id)}
                                title={t.admin.deleteDebt}
                                aria-label={t.admin.deleteDebt}
                                className="min-w-10 min-h-10 rounded-[10px] btn-danger flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums">
                            <span className="text-[var(--fg-muted)]">
                              {t.dashboard.initialAmount}:{' '}
                              <strong className="text-[var(--fg-primary)]">
                                {formatCOP(debt.amount)}
                              </strong>
                            </span>
                            {debt.interest > 0 && (
                              <span className="text-[var(--fg-muted)]">
                                {t.dashboard.accruedInterest}:{' '}
                                <strong className="text-[var(--status-warning)]">
                                  +{formatCOP(debt.interest)}
                                </strong>
                              </span>
                            )}
                            <span className="text-[var(--fg-muted)]">
                              {t.dashboard.paidAmount}:{' '}
                              <strong className="text-[var(--status-success)]">
                                {formatCOP(debt.paid_amount)}
                              </strong>
                            </span>
                          </div>

                          {debtAllocs.length > 0 && (
                            <details className="group/allocs pt-1">
                              <summary className="cursor-pointer list-none inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-bright)] select-none">
                                <span>
                                  {t.dashboard.paymentHistory} ({debtAllocs.length})
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 group-open/allocs:rotate-180 transition-transform" />
                              </summary>
                              <div className="mt-2 divide-y divide-[var(--border-default)] rounded-[10px] bg-[var(--bg-input)] border border-[var(--border-default)]">
                                {debtAllocs.map((alloc) => (
                                  <div
                                    key={alloc.id}
                                    className="flex items-center justify-between px-3 py-2 text-xs tabular-nums"
                                  >
                                    <span className="text-[var(--fg-secondary)]">
                                      {new Date(
                                        alloc.payment_date || alloc.created_at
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
                        </div>
                      )
                    })}
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PAYMENT HISTORY */}
      {tab === 'payments' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={paymentSearch}
              onChange={(e) => setPaymentSearch(e.target.value)}
              placeholder={isEs ? 'Buscar pago por usuario...' : 'Search payment by user...'}
              className="w-full min-h-11 pl-10 pr-4 input-field text-sm"
            />
          </div>

          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {filteredPayments.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                {isEs ? 'No se encontraron pagos registrados.' : 'No payments found.'}
              </p>
            ) : (
              filteredPayments.map((p) => (
                <div
                  key={p.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3 list-virtualized"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[12px] bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[var(--fg-primary)] truncate">
                          {p.username}
                        </span>
                        <span className="text-xs text-[var(--fg-muted)]">
                          {new Date(p.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="font-display font-extrabold text-lg text-[var(--status-success)] tabular-nums">
                        +{formatCOP(p.total_amount)}
                      </p>
                      {p.description && (
                        <p className="text-xs text-[var(--fg-muted)] truncate">{p.description}</p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => setConfirmReversePaymentId(p.id)}
                    className="min-h-11 px-3.5 btn-danger text-xs flex items-center gap-1.5 shrink-0"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.admin.reversePayment}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CONFIRM DELETE DEBT */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteDebtId)}
        onClose={() => setConfirmDeleteDebtId(null)}
        onConfirm={handleConfirmDeleteDebt}
        title={t.admin.deleteDebt}
        body={t.admin.deleteDebtConfirm}
        confirmLabel={t.admin.deleteDebt}
        cancelLabel={t.common.cancel}
        loading={isPending && Boolean(confirmDeleteDebtId)}
        tone="danger"
      />

      {/* CONFIRM REVERSE PAYMENT */}
      <ConfirmDialog
        isOpen={Boolean(confirmReversePaymentId)}
        onClose={() => setConfirmReversePaymentId(null)}
        onConfirm={handleConfirmReversePayment}
        title={t.admin.reversePayment}
        body={t.admin.reversePaymentConfirm}
        confirmLabel={t.admin.reversePayment}
        cancelLabel={t.common.cancel}
        loading={isPending && Boolean(confirmReversePaymentId)}
        tone="danger"
      />
    </div>
  )
}
