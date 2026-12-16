'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Landmark,
  Ticket,
  MapPin,
  Gift,
  Check,
  X,
  ArrowRight,
  Users,
  Clock,
  Wallet,
  Loader2,
} from 'lucide-react'
import { formatCOP } from '@/utils/currency'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import {
  updateLoanStatus,
  updateTicketRequestStatus,
  updateVisitStatus,
  updatePrizeRequestStatus,
} from '@/app/admin/actions'
import { getDictionary, type Locale } from '@/lib/i18n'

type QueueTab = 'loans' | 'tickets' | 'visits' | 'prizes'
type StatusFilter = 'pending' | 'all'

export interface OverviewLoan {
  id: string
  user_id: string
  amount: number
  status: string
  created_at: string
  profiles?: { username?: string | null } | null
}

export interface OverviewTicket {
  id: string
  user_id: string
  event_name: string
  event_dates?: string | null
  status: string
  created_at: string
  profiles?: { username?: string | null } | null
}

export interface OverviewVisit {
  id: string
  user_id: string
  visit_date: string
  arrival_time?: string | null
  stay_status?: string | null
  status: string | null
  created_at: string
  profiles?: { username?: string | null } | null
}

export interface OverviewPrize {
  id: string
  user_id: string
  item_name: string
  cost: number
  status: string
  created_at: string
  profiles?: { username?: string | null; email?: string | null } | null
}

interface AdminOverviewClientProps {
  lang: Locale
  grandTotal: number
  activeDebtors: number
  totalCredits: number
  loans: OverviewLoan[]
  tickets: OverviewTicket[]
  visits: OverviewVisit[]
  prizes: OverviewPrize[]
}

export function AdminOverviewClient({
  lang,
  grandTotal,
  activeDebtors,
  totalCredits,
  loans,
  tickets,
  visits,
  prizes,
}: AdminOverviewClientProps) {
  const t = getDictionary(lang)
  const isEs = lang === 'es'

  const pendingLoans = loans.filter((l) => l.status === 'pending')
  const pendingTickets = tickets.filter((r) => r.status === 'pending')
  const pendingVisits = visits.filter((v) => !v.status || v.status === 'pending')
  const pendingPrizes = prizes.filter((p) => p.status === 'pending')

  const totalPending =
    pendingLoans.length + pendingTickets.length + pendingVisits.length + pendingPrizes.length

  const [activeTab, setActiveTab] = useState<QueueTab>(() => {
    if (pendingLoans.length > 0) return 'loans'
    if (pendingPrizes.length > 0) return 'prizes'
    if (pendingTickets.length > 0) return 'tickets'
    if (pendingVisits.length > 0) return 'visits'
    return 'loans'
  })

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    totalPending > 0 ? 'pending' : 'all'
  )

  const [busyId, setBusyId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const runAction = (id: string, fn: () => Promise<void>) => {
    setBusyId(id)
    startTransition(async () => {
      try {
        await fn()
      } finally {
        setBusyId(null)
      }
    })
  }

  const tabs: Array<{ id: QueueTab; label: string; icon: typeof Landmark; pending: number; total: number }> = [
    { id: 'loans', label: t.admin.tabLoans, icon: Landmark, pending: pendingLoans.length, total: loans.length },
    { id: 'tickets', label: t.admin.tabTickets, icon: Ticket, pending: pendingTickets.length, total: tickets.length },
    { id: 'visits', label: t.admin.tabVisits, icon: MapPin, pending: pendingVisits.length, total: visits.length },
    { id: 'prizes', label: t.admin.tabPrizes, icon: Gift, pending: pendingPrizes.length, total: prizes.length },
  ]

  const visibleLoans = statusFilter === 'pending' ? pendingLoans : loans
  const visibleTickets = statusFilter === 'pending' ? pendingTickets : tickets
  const visibleVisits = statusFilter === 'pending' ? pendingVisits : visits
  const visiblePrizes = statusFilter === 'pending' ? pendingPrizes : prizes

  const renderStatusPill = (status: string | null) => {
    const normalized = status || 'pending'
    const label =
      normalized === 'approved'
        ? t.common.approved
        : normalized === 'rejected'
        ? t.common.rejected
        : t.common.pending
    const cls =
      normalized === 'approved'
        ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
        : normalized === 'rejected'
        ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
        : 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
        {label}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Hero — Single Elevated Financial Anchor */}
      <section className="surface-elevated ledger-hero p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--fg-secondary)]">
              {t.admin.grandTotal}
            </p>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[var(--fg-primary)] tracking-tight tabular-nums drop-shadow-[0_4px_22px_color-mix(in_srgb,var(--accent-bright)_48%,transparent)]">
              <AnimatedNumber value={grandTotal} formatAsCurrency={true} duration={700} />
            </h1>
          </div>

          <Link
            href="/admin/ledger"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-4 btn-secondary text-sm shrink-0 self-start sm:self-end"
          >
            <span>{t.nav.adminLedger}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Flat 3-Column Metrics Strip (No Nested Cards) */}
        <div className="pt-4 border-t border-[var(--border-default)] grid grid-cols-3 gap-3 sm:gap-6">
          <div className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)] mb-1">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.admin.activeDebtors}</span>
            </span>
            <p className="font-display font-bold text-lg sm:text-xl text-[var(--fg-primary)] tabular-nums">
              {activeDebtors}
            </p>
          </div>

          <div className="min-w-0 border-l border-[var(--border-default)] pl-3 sm:pl-6">
            <span className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)] mb-1">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.admin.pendingQueue}</span>
            </span>
            <p
              className={`font-display font-bold text-lg sm:text-xl tabular-nums ${
                totalPending > 0 ? 'text-[var(--status-warning)]' : 'text-[var(--fg-primary)]'
              }`}
            >
              {totalPending}
            </p>
          </div>

          <div className="min-w-0 border-l border-[var(--border-default)] pl-3 sm:pl-6">
            <span className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)] mb-1">
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.admin.totalCredits}</span>
            </span>
            <p className="font-display font-bold text-lg sm:text-xl text-[var(--status-success)] tabular-nums truncate">
              {formatCOP(totalCredits)}
            </p>
          </div>
        </div>
      </section>

      {/* Unified Requests Queue */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg sm:text-xl text-[var(--fg-primary)]">
            {t.admin.requestsTitle}
          </h2>

          {/* Pending vs History toggle */}
          <div className="inline-flex p-1 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)] self-start">
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`min-h-9 px-3 rounded-[9px] text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
              }`}
            >
              {t.common.pending} ({totalPending})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-9 px-3 rounded-[9px] text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
              }`}
            >
              {t.common.all}
            </button>
          </div>
        </div>

        {/* 4 Segmented Queue Tabs */}
        <div
          role="tablist"
          aria-label={t.admin.requestsTitle}
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-12 px-3.5 py-2.5 rounded-[12px] border text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
                    tab.pending > 0
                      ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
                  }`}
                >
                  {statusFilter === 'pending' ? tab.pending : tab.total}
                </span>
              </button>
            )
          })}
        </div>

        {/* Active Queue Panel */}
        <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
          {activeTab === 'loans' && (
            <>
              {visibleLoans.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                  {t.admin.noLoans}
                </p>
              ) : (
                visibleLoans.map((req) => {
                  const isBusy = busyId === req.id
                  return (
                    <div
                      key={req.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 list-virtualized"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[var(--fg-primary)]">
                            {req.profiles?.username || req.user_id.slice(0, 8)}
                          </span>
                          {renderStatusPill(req.status)}
                          <span className="text-xs text-[var(--fg-muted)]">
                            {new Date(req.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="font-display font-extrabold text-xl text-[var(--fg-primary)] tabular-nums">
                          {formatCOP(req.amount)}
                        </p>
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('loanId', req.id)
                                fd.append('status', 'approved')
                                await updateLoanStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-primary text-xs flex items-center justify-center gap-1.5"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('loanId', req.id)
                                fd.append('status', 'rejected')
                                await updateLoanStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-danger text-xs flex items-center justify-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </>
          )}

          {activeTab === 'tickets' && (
            <>
              {visibleTickets.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                  {t.admin.noTickets}
                </p>
              ) : (
                visibleTickets.map((req) => {
                  const isBusy = busyId === req.id
                  return (
                    <div
                      key={req.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 list-virtualized"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[var(--fg-primary)]">
                            {req.profiles?.username || req.user_id.slice(0, 8)}
                          </span>
                          {renderStatusPill(req.status)}
                          <span className="text-xs text-[var(--fg-muted)]">
                            {new Date(req.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--fg-primary)] break-words">
                          {req.event_name}
                        </p>
                        {req.event_dates && (
                          <p className="text-xs text-[var(--fg-muted)]">{req.event_dates}</p>
                        )}
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('reqId', req.id)
                                fd.append('status', 'approved')
                                await updateTicketRequestStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-primary text-xs flex items-center justify-center gap-1.5"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('reqId', req.id)
                                fd.append('status', 'rejected')
                                await updateTicketRequestStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-danger text-xs flex items-center justify-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </>
          )}

          {activeTab === 'visits' && (
            <>
              {visibleVisits.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                  {t.admin.noVisits}
                </p>
              ) : (
                visibleVisits.map((visit) => {
                  const isBusy = busyId === visit.id
                  const isPending = !visit.status || visit.status === 'pending'
                  return (
                    <div
                      key={visit.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 list-virtualized"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[var(--fg-primary)]">
                            {visit.profiles?.username || visit.user_id.slice(0, 8)}
                          </span>
                          {renderStatusPill(visit.status)}
                        </div>
                        <p className="text-sm text-[var(--fg-secondary)] tabular-nums">
                          {new Date(visit.visit_date).toLocaleDateString()}
                          {visit.arrival_time
                            ? ` · ${isEs ? 'Hora' : 'ETA'} ${visit.arrival_time.slice(0, 5)}`
                            : ''}
                        </p>
                        {visit.stay_status && (
                          <p className="text-xs font-medium text-[var(--accent-bright)]">
                            {visit.stay_status}
                          </p>
                        )}
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(visit.id, async () => {
                                const fd = new FormData()
                                fd.append('visitId', visit.id)
                                fd.append('status', 'approved')
                                await updateVisitStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-primary text-xs flex items-center justify-center gap-1.5"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(visit.id, async () => {
                                const fd = new FormData()
                                fd.append('visitId', visit.id)
                                fd.append('status', 'rejected')
                                await updateVisitStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-danger text-xs flex items-center justify-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </>
          )}

          {activeTab === 'prizes' && (
            <>
              {visiblePrizes.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--fg-muted)]">
                  {t.admin.noPrizes}
                </p>
              ) : (
                visiblePrizes.map((req) => {
                  const isBusy = busyId === req.id
                  return (
                    <div
                      key={req.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 list-virtualized"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[var(--fg-primary)]">
                            {req.profiles?.username || req.profiles?.email || req.user_id.slice(0, 8)}
                          </span>
                          {renderStatusPill(req.status)}
                          <span className="text-xs text-[var(--fg-muted)]">
                            {new Date(req.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--fg-primary)]">
                          {req.item_name}
                        </p>
                        <p className="text-xs font-bold text-[var(--status-warning)] tabular-nums">
                          {req.cost.toLocaleString()} {t.common.coins}
                        </p>
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('requestId', req.id)
                                fd.append('status', 'approved')
                                await updatePrizeRequestStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-primary text-xs flex items-center justify-center gap-1.5"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(req.id, async () => {
                                const fd = new FormData()
                                fd.append('requestId', req.id)
                                fd.append('status', 'rejected')
                                await updatePrizeRequestStatus(fd)
                              })
                            }
                            className="flex-1 sm:flex-initial min-h-11 px-4 btn-danger text-xs flex items-center justify-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
