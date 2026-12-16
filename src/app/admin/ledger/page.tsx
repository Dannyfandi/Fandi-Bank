import { createClient } from '@/utils/supabase/server'
import { calculateDebtInterest, type DebtForCredit } from '@/utils/credit'
import { computeFullFandiScore } from '@/lib/auth-server'
import { getAdminShellContext } from '@/lib/admin-server'
import {
  AdminLedgerClient,
  type UserLedgerSummary,
  type LedgerDebt,
  type LedgerAllocation,
  type LedgerPayment,
} from '@/components/admin/AdminLedgerClient'

export default async function AdminLedgerPage() {
  const ctx = await getAdminShellContext()
  const supabase = await createClient()

  // Parallel queries strictly for accounting/ledger
  const [debtsRes, paymentsRes, allocationsRes] = await Promise.all([
    supabase
      .from('debts')
      .select('id, user_id, description, amount, paid_amount, status, is_loan, created_at, fully_paid_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('payments')
      .select('id, user_id, total_amount, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('payment_allocations')
      .select('id, payment_id, debt_id, allocated_amount, created_at, payments(created_at)'),
  ])

  const rawDebts = debtsRes.data || []
  const rawPayments = paymentsRes.data || []
  const rawAllocations = allocationsRes.data || []

  const userLookup = new Map(
    ctx.users.map((u) => [
      u.id,
      {
        username: u.username || u.email || u.id.slice(0, 8),
        avatarUrl: u.avatar_url || null,
      },
    ])
  )

  interface RawDebtRow {
    id: string
    user_id: string
    description: string
    amount: number | string
    paid_amount: number | string | null
    status: string
    is_loan: boolean
    created_at: string
    fully_paid_at?: string | null
  }
  interface RawPaymentRow {
    id: string
    user_id: string
    total_amount: number | string
    description?: string | null
    created_at: string
  }
  interface RawAllocationRow {
    id: string
    payment_id: string
    debt_id: string
    allocated_amount: number | string
    created_at: string
    payments?: { created_at?: string } | Array<{ created_at?: string }> | null
  }

  const typedDebts = rawDebts as RawDebtRow[]
  const typedPayments = rawPayments as RawPaymentRow[]
  const typedAllocations = rawAllocations as RawAllocationRow[]

  const debtsByUserId = new Map<string, RawDebtRow[]>()
  for (const d of typedDebts) {
    const arr = debtsByUserId.get(d.user_id) || []
    arr.push(d)
    debtsByUserId.set(d.user_id, arr)
  }

  const userSummaries: UserLedgerSummary[] = ctx.users.map((u) => {
    const userDebts = debtsByUserId.get(u.id) || []
    const { score, isSuspended } = computeFullFandiScore(userDebts as DebtForCredit[], u)

    let totalRemaining = 0
    for (const d of userDebts) {
      if (d.status !== 'pending') continue
      const interest = calculateDebtInterest(d as DebtForCredit)
      totalRemaining += Math.max(0, Number(d.amount) + interest - Number(d.paid_amount || 0))
    }

    return {
      id: u.id,
      username: u.username || u.email || u.id.slice(0, 8),
      email: u.email || '',
      avatarUrl: u.avatar_url || null,
      totalRemaining,
      creditBalance: Number(u.credit_balance || 0),
      score,
      isSuspended,
      debtCount: userDebts.length,
    }
  })

  const serializedDebts: LedgerDebt[] = typedDebts.map((d) => {
    const owner = userLookup.get(d.user_id)
    const interest = d.status === 'pending' ? calculateDebtInterest(d as DebtForCredit) : 0
    return {
      id: d.id,
      user_id: d.user_id,
      description: d.description,
      amount: Number(d.amount || 0),
      paid_amount: Number(d.paid_amount || 0),
      interest,
      status: d.status,
      is_loan: Boolean(d.is_loan),
      created_at: d.created_at,
      username: owner?.username || d.user_id.slice(0, 8),
      avatarUrl: owner?.avatarUrl || null,
    }
  })

  const allocCountByPayment = new Map<string, number>()
  const serializedAllocs: LedgerAllocation[] = typedAllocations.map((a) => {
    allocCountByPayment.set(a.payment_id, (allocCountByPayment.get(a.payment_id) || 0) + 1)
    const payObj = Array.isArray(a.payments) ? a.payments[0] : a.payments
    return {
      id: a.id,
      payment_id: a.payment_id,
      debt_id: a.debt_id,
      allocated_amount: Number(a.allocated_amount || 0),
      created_at: a.created_at,
      payment_date: payObj?.created_at || null,
    }
  })

  const serializedPayments: LedgerPayment[] = typedPayments.map((p) => ({
    id: p.id,
    user_id: p.user_id,
    username: userLookup.get(p.user_id)?.username || p.user_id.slice(0, 8),
    total_amount: Number(p.total_amount || 0),
    description: p.description || null,
    created_at: p.created_at,
    allocationCount: allocCountByPayment.get(p.id) || 0,
  }))

  return (
    <AdminLedgerClient
      lang={ctx.lang}
      users={userSummaries}
      debts={serializedDebts}
      allocations={serializedAllocs}
      payments={serializedPayments}
    />
  )
}
