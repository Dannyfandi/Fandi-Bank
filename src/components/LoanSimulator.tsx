'use client'

import { useState } from 'react'
import { DollarSign, TrendingUp } from 'lucide-react'
import { formatCOP } from '@/utils/currency'
import { getDictionary, type Locale } from '@/lib/i18n'

const DURATIONS = [15, 30, 60, 90, 120, 180]

export function LoanSimulator({ lang = 'es' }: { lang?: Locale }) {
  const t = getDictionary(lang)
  const [amount, setAmount] = useState('')
  const [days, setDays] = useState(30)

  const principal = Math.min(500000, Math.max(0, Number(amount) || 0))
  const dailyInterest = principal * 0.00051
  const totalInterest = dailyInterest * days
  const totalPayment = principal + totalInterest
  const interestPct = principal > 0 ? (totalInterest / principal) * 100 : 0

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="sim-amount" className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.amountCOP}
        </label>
        <div className="relative">
          <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--fg-muted)]" />
          <input
            id="sim-amount"
            type="number"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="100000"
            max={500000}
            className="input-field pl-10 pr-3.5 py-3 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--fg-secondary)] block">
          {t.forms.simDuration}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {DURATIONS.map((d) => {
            const active = days === d
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                aria-pressed={active}
                className={`min-h-11 px-2 rounded-[10px] text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)] border-[var(--border-accent)]'
                    : 'bg-[var(--bg-input)] text-[var(--fg-muted)] border-[var(--border-default)] hover:text-[var(--fg-primary)]'
                }`}
              >
                {d} {t.forms.simDays}
              </button>
            )
          })}
        </div>
      </div>

      {principal > 0 && (
        <div className="p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border-default)] space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--fg-secondary)]">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[var(--status-success)]" />
              {t.forms.simTotalPay}
            </span>
            <span className="text-[var(--status-warning)] tabular-nums">
              +{interestPct.toFixed(2)}%
            </span>
          </div>

          <p className="font-display text-2xl font-extrabold text-[var(--fg-primary)] tabular-nums">
            {formatCOP(totalPayment)}
          </p>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-default)] text-xs">
            <div>
              <span className="text-[var(--fg-muted)] block">{t.forms.simPrincipal}</span>
              <span className="font-bold text-[var(--fg-primary)] tabular-nums">
                {formatCOP(principal)}
              </span>
            </div>
            <div>
              <span className="text-[var(--fg-muted)] block">{t.forms.simDaily}</span>
              <span className="font-bold text-[var(--status-warning)] tabular-nums">
                {formatCOP(dailyInterest)}
              </span>
            </div>
            <div>
              <span className="text-[var(--fg-muted)] block">{t.dashboard.accruedInterest}</span>
              <span className="font-bold text-[var(--status-warning)] tabular-nums">
                +{formatCOP(totalInterest)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
