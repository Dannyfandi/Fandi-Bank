import { createClient } from '@/utils/supabase/server'
import { calculateDebtInterest, type DebtForCredit } from '@/utils/credit'
import { getAdminShellContext } from '@/lib/admin-server'
import {
  AdminOverviewClient,
  type OverviewLoan,
  type OverviewTicket,
  type OverviewVisit,
  type OverviewPrize,
} from '@/components/admin/AdminOverviewClient'

export default async function AdminOverviewPage() {
  const ctx = await getAdminShellContext()
  const supabase = await createClient()

  // Strictly parallel queries for Overview only (zero chat/events/payment waterfalls)
  const [debtsRes, loansRes, ticketsRes, visitsRes, prizesRes] = await Promise.all([
    supabase
      .from('debts')
      .select('id, user_id, amount, paid_amount, status, is_loan, created_at, fully_paid_at')
      .eq('status', 'pending'),
    supabase
      .from('loan_requests')
      .select('id, user_id, amount, status, created_at, profiles(username)')
      .order('created_at', { ascending: false }),
    supabase
      .from('ticket_requests')
      .select('id, user_id, event_name, event_dates, status, created_at, profiles(username)')
      .order('created_at', { ascending: false }),
    supabase
      .from('visit_requests')
      .select('id, user_id, visit_date, arrival_time, stay_status, status, created_at, profiles(username)')
      .order('created_at', { ascending: false }),
    supabase
      .from('prize_requests')
      .select('id, user_id, item_name, cost, status, created_at, profiles(username, email)')
      .order('created_at', { ascending: false }),
  ])

  const pendingDebts = debtsRes.data || []
  const debtorIds = new Set<string>()
  let grandTotal = 0

  for (const pd of pendingDebts) {
    const interest = calculateDebtInterest(pd as DebtForCredit)
    const remaining = Math.max(0, Number(pd.amount) + interest - Number(pd.paid_amount || 0))
    grandTotal += remaining
    if (remaining > 0) debtorIds.add(pd.user_id)
  }

  const totalCredits = ctx.users.reduce(
    (sum, u) => sum + Math.max(0, Number(u.credit_balance || 0)),
    0
  )

  return (
    <AdminOverviewClient
      lang={ctx.lang}
      grandTotal={grandTotal}
      activeDebtors={debtorIds.size}
      totalCredits={totalCredits}
      loans={(loansRes.data || []) as unknown as OverviewLoan[]}
      tickets={(ticketsRes.data || []) as unknown as OverviewTicket[]}
      visits={(visitsRes.data || []) as unknown as OverviewVisit[]}
      prizes={(prizesRes.data || []) as unknown as OverviewPrize[]}
    />
  )
}
