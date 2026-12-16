'use client'

import { useState } from 'react'
import {
  Coins,
  Leaf,
  Flame,
  CreditCard,
  ShoppingBag,
  Cookie,
  Candy,
  Cigarette,
  IceCreamCone,
  Wine,
  Check,
  Loader2,
} from 'lucide-react'
import {
  orderHappyShopWithLoan,
  orderHappyShopWithCoins,
  requestPrize,
} from '@/app/dashboard/actions'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatCOP } from '@/utils/currency'
import { getDictionary, type Locale } from '@/lib/i18n'

function RewardIcon({ id }: { id: string }) {
  switch (id) {
    case 'oreo':
      return <Cookie className="w-5 h-5" />
    case 'gummy':
      return <Candy className="w-5 h-5" />
    case 'marlboro':
    case 'lucky':
      return <Cigarette className="w-5 h-5" />
    case 'ice800':
    case 'ice15':
      return <IceCreamCone className="w-5 h-5" />
    default:
      return <Wine className="w-5 h-5" />
  }
}

export function ShopView({
  initialCoins,
  lang,
}: {
  initialCoins: number
  lang: Locale
}) {
  const t = getDictionary(lang)
  const [coins, setCoins] = useState(initialCoins)
  const [tab, setTab] = useState<'happy' | 'catalog'>('happy')

  // Happy Shop state
  const [productIdx, setProductIdx] = useState(0)
  const [optionIdx, setOptionIdx] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<'loan' | 'coins'>('loan')
  const [happyBusy, setHappyBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  // Catalog state
  const [pendingReward, setPendingReward] = useState<{ id: string; name: string; price: number } | null>(
    null
  )
  const [redeemBusy, setRedeemBusy] = useState(false)

  const products = t.shop.happyProducts
  const activeProduct = products[productIdx]
  const activeOption = activeProduct.options[optionIdx]
  const canAffordHappy = coins >= activeOption.priceCoins

  const handleHappyOrder = async () => {
    setHappyBusy(true)
    setFeedback(null)
    try {
      const label = `${activeProduct.name} (${activeOption.label})`
      if (paymentMethod === 'loan') {
        const res = await orderHappyShopWithLoan(label, activeOption.priceCOP)
        if (res.success) {
          setFeedback({ type: 'ok', text: res.message })
        } else {
          setFeedback({ type: 'err', text: res.message || 'Error' })
        }
      } else {
        if (!canAffordHappy) {
          setFeedback({ type: 'err', text: t.shop.notEnoughCoins })
          return
        }
        const res = await orderHappyShopWithCoins(label, activeOption.priceCoins)
        if (res.success) {
          setCoins(res.newCoins ?? Math.max(0, coins - activeOption.priceCoins))
          setFeedback({ type: 'ok', text: t.shop.requestSent })
        } else {
          setFeedback({ type: 'err', text: res.message || 'Error' })
        }
      }
    } finally {
      setHappyBusy(false)
    }
  }

  const handleRedeemCatalog = async () => {
    if (!pendingReward) return
    setRedeemBusy(true)
    setFeedback(null)
    try {
      const res = await requestPrize(pendingReward.name, pendingReward.price)
      if (res.success) {
        setCoins(res.newCoins ?? Math.max(0, coins - pendingReward.price))
        setFeedback({ type: 'ok', text: t.shop.requestSent })
        setPendingReward(null)
      } else {
        setFeedback({ type: 'err', text: res.message || 'Error' })
      }
    } finally {
      setRedeemBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Coins Counter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.shop.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.shop.subtitle}</p>
        </div>

        <div className="surface-card px-4 py-2.5 inline-flex items-center gap-3 self-start sm:self-auto">
          <div className="w-9 h-9 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[var(--fg-muted)] block leading-tight">
              {t.shop.yourCoins}
            </span>
            <span className="font-display text-lg font-extrabold text-[var(--fg-primary)] tabular-nums">
              {coins.toLocaleString('es-CO')}
            </span>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`p-3.5 rounded-[12px] text-sm font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Segmented Control */}
      <div
        role="tablist"
        aria-label={t.shop.title}
        className="grid grid-cols-2 p-1 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'happy'}
          onClick={() => setTab('happy')}
          className={`min-h-11 px-3 rounded-[10px] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            tab === 'happy'
              ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <Leaf className="w-4 h-4" />
          <span>{t.shop.tabHappy}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'catalog'}
          onClick={() => setTab('catalog')}
          className={`min-h-11 px-3 rounded-[10px] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            tab === 'catalog'
              ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>{t.shop.tabCatalog}</span>
        </button>
      </div>

      {/* TAB 1: HAPPY SHOP (1 Coin = 1 COP) */}
      {tab === 'happy' && (
        <section className="surface-card p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[var(--fg-muted)]">{t.shop.happySubtitle}</p>

          {/* Size Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {products.map((prod, idx) => {
              const active = idx === productIdx
              const Icon = prod.id === 'small' ? Leaf : Flame
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => {
                    setProductIdx(idx)
                    setOptionIdx(0)
                  }}
                  aria-pressed={active}
                  className={`p-4 rounded-[14px] border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--border-accent)]'
                      : 'bg-[var(--bg-input)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <Icon className="w-5 h-5 text-[var(--accent-bright)] shrink-0" />
                    <h2 className="font-display font-bold text-base text-[var(--fg-primary)]">
                      {prod.name}
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--fg-muted)]">{prod.subtitle}</p>
                </button>
              )
            })}
          </div>

          {/* Quantity / Pack Selector */}
          <div className="grid grid-cols-2 gap-3">
            {activeProduct.options.map((opt, idx) => {
              const active = idx === optionIdx
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setOptionIdx(idx)}
                  aria-pressed={active}
                  className={`p-3.5 rounded-[12px] border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] border-[var(--border-accent)]'
                      : 'bg-[var(--bg-input)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--fg-muted)]">{opt.label}</p>
                  <p className="font-display text-lg font-extrabold text-[var(--fg-primary)] tabular-nums mt-0.5">
                    {formatCOP(opt.priceCOP)}
                  </p>
                  <p className="text-xs font-semibold text-[var(--accent-bright)] tabular-nums">
                    {opt.priceCoins.toLocaleString('es-CO')} {t.common.coins}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Payment Method Toggle */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod('loan')}
              aria-pressed={paymentMethod === 'loan'}
              className={`min-h-12 px-3 rounded-[12px] border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                paymentMethod === 'loan'
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--fg-primary)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)]'
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>{t.shop.payLoan}</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('coins')}
              aria-pressed={paymentMethod === 'coins'}
              className={`min-h-12 px-3 rounded-[12px] border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                paymentMethod === 'coins'
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--fg-primary)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-muted)]'
              }`}
            >
              <Coins className="w-4 h-4 shrink-0" />
              <span>{t.shop.payCoins}</span>
            </button>
          </div>

          {/* Order CTA */}
          <button
            type="button"
            disabled={happyBusy || (paymentMethod === 'coins' && !canAffordHappy)}
            onClick={handleHappyOrder}
            className="w-full min-h-12 px-4 text-sm btn-primary flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed sf-interactive"
          >
            {happyBusy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {paymentMethod === 'coins' && !canAffordHappy
                ? t.shop.notEnoughCoins
                : `${t.shop.orderNow} · ${
                    paymentMethod === 'loan'
                      ? formatCOP(activeOption.priceCOP)
                      : `${activeOption.priceCoins.toLocaleString('es-CO')} Coins`
                  }`}
            </span>
          </button>
        </section>
      )}

      {/* TAB 2: BOGOTÁ REWARDS CATALOG (Exact original items & Bogotá prices) */}
      {tab === 'catalog' && (
        <section className="space-y-4">
          <p className="text-sm text-[var(--fg-muted)]">{t.shop.catalogSubtitle}</p>

          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {t.shop.rewards.map((item) => {
              const canAfford = coins >= item.price
              return (
                <div
                  key={item.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
                      <RewardIcon id={item.id} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--fg-primary)] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                        {item.category} ·{' '}
                        <span className="font-semibold text-[var(--status-success)]">
                          {item.price.toLocaleString('es-CO')} {t.common.coins}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => setPendingReward(item)}
                    className={`min-h-10 px-3.5 rounded-[10px] text-xs font-bold shrink-0 transition-colors ${
                      canAfford
                        ? 'btn-primary'
                        : 'bg-[var(--bg-input)] text-[var(--fg-muted)] border border-[var(--border-default)] cursor-not-allowed'
                    }`}
                  >
                    {canAfford ? t.shop.redeem : t.shop.needMore}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingReward)}
        onClose={() => setPendingReward(null)}
        onConfirm={handleRedeemCatalog}
        title={t.shop.confirmTitle}
        body={
          pendingReward
            ? `${pendingReward.name} (${pendingReward.price.toLocaleString('es-CO')} ${t.common.coins}). ${t.shop.confirmBody}`
            : ''
        }
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        loading={redeemBusy}
        tone="primary"
      />
    </div>
  )
}
