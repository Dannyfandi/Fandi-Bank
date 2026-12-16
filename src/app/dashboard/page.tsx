import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { calculateDebtInterest, type DebtForCredit } from '@/utils/credit'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { DashboardClient } from '@/components/DashboardClient'

export default async function DashboardPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const supabase = await createClient()

  // Single query for debts, then conditional allocations fetch only when user has debts
  const { data: debtsData } = await supabase
    .from('debts')
    .select('id, description, amount, paid_amount, status, is_loan, created_at, fully_paid_at')
    .eq('user_id', ctx.user.id)
    .order('created_at', { ascending: false })

  const debts = debtsData || []
  interface RawAllocationRow {
    id: string
    debt_id: string
    allocated_amount: number | string
    payments?: { created_at?: string } | Array<{ created_at?: string }> | null
  }
  let allocations: Array<{
    id: string
    debt_id: string
    allocated_amount: number | string
    payments?: { created_at?: string } | null
  }> = []

  if (debts.length > 0) {
    const { data: allocData } = await supabase
      .from('payment_allocations')
      .select('id, debt_id, allocated_amount, payments(created_at)')
      .in(
        'debt_id',
        debts.map((d) => d.id)
      )
    allocations = ((allocData || []) as RawAllocationRow[]).map((a) => ({
      id: a.id,
      debt_id: a.debt_id,
      allocated_amount: a.allocated_amount,
      payments: Array.isArray(a.payments) ? a.payments[0] ?? null : a.payments ?? null,
    }))
  }

  const interestMap: Record<string, number> = {}
  let totalOwed = 0
  for (const debt of debts) {
    const interest = calculateDebtInterest(debt as DebtForCredit)
    interestMap[debt.id] = interest
    if (debt.status === 'pending') {
      totalOwed += Math.max(0, Number(debt.amount) + interest - Number(debt.paid_amount || 0))
    }
  }

  return (
    <UserPageShell>
      <DashboardClient
        debts={debts}
        allocations={allocations}
        totalOwed={totalOwed}
        credits={Number(ctx.profile?.credit_balance || 0)}
        score={ctx.score}
        coins={Number(ctx.profile?.fandi_coins || 0)}
        isSuspended={ctx.isSuspended}
        pendingEventCount={ctx.pendingEventCount}
        lang={lang}
        interestMap={interestMap}
      />
    </UserPageShell>
  )
}
