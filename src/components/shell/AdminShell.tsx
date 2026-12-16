'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  Inbox,
  Plus,
  Sparkles,
  PlusCircle,
  Wallet,
  Star,
  CalendarPlus,
  Palette,
  User,
  LogOut,
  ArrowUpRight,
  ChevronRight,
  Shield,
  Loader2,
  Check,
} from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { ThemeGalleryModal } from '@/components/ui/ThemeGalleryModal'
import { LanguageToggle } from '@/components/LanguageToggle'
import { SubmitButton } from '@/components/SubmitButton'
import { createDebt, createPayment, updateManualScore } from '@/app/admin/actions'
import { getDictionary, type Locale } from '@/lib/i18n'
import type { ThemeId, UnlockedThemes } from '@/lib/auth-server'
import type { AdminUserOption } from '@/lib/admin-server'

const FormFallback = () => (
  <div className="py-12 flex items-center justify-center text-[var(--fg-muted)]">
    <Loader2 className="w-5 h-5 animate-spin" />
  </div>
)

const AdminParser = dynamic(
  () => import('@/components/AdminParser').then((m) => m.AdminParser),
  { ssr: false, loading: FormFallback }
)

const AdminCreateEventForm = dynamic(
  () => import('@/components/admin/AdminCreateEventForm').then((m) => m.AdminCreateEventForm),
  { ssr: false, loading: FormFallback }
)

type AdminSheet = 'none' | 'menu' | 'account' | 'parser' | 'debt' | 'payment' | 'score' | 'event'

interface AdminShellProps {
  children: ReactNode
  lang: Locale
  theme: ThemeId
  logoSrc: string
  username: string
  email: string
  avatarUrl: string | null
  pendingCount: number
  unlockedThemes: UnlockedThemes
  users: AdminUserOption[]
}

export function AdminShell({
  children,
  lang,
  theme,
  logoSrc,
  username,
  email,
  avatarUrl,
  pendingCount,
  unlockedThemes,
  users,
}: AdminShellProps) {
  const pathname = usePathname()
  const t = getDictionary(lang)
  const [sheet, setSheet] = useState<AdminSheet>('none')
  const [themeModalOpen, setThemeModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // Full-bleed routes like /admin/sandbox/* render their own focused chrome
  if (pathname.startsWith('/admin/sandbox')) {
    return <>{children}</>
  }

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  const navItems = [
    {
      href: '/admin',
      label: t.nav.adminOverview,
      icon: LayoutDashboard,
      badge: pendingCount,
      match: (p: string) => p === '/admin',
    },
    {
      href: '/admin/ledger',
      label: t.nav.adminLedger,
      icon: BookOpen,
      match: (p: string) => p.startsWith('/admin/ledger'),
    },
    {
      href: '/admin/events',
      label: t.nav.adminEvents,
      icon: Calendar,
      match: (p: string) => p.startsWith('/admin/events'),
    },
    {
      href: '/admin/inbox',
      label: t.nav.adminInbox,
      icon: Inbox,
      match: (p: string) => p.startsWith('/admin/inbox'),
    },
  ]

  const adminOperations = [
    {
      id: 'parser' as const,
      title: t.admin.aiParser,
      desc:
        lang === 'es'
          ? 'Pega notas con formato +20k / -50k en lote'
          : 'Paste raw +20k / -50k notes in bulk',
      icon: Sparkles,
    },
    {
      id: 'debt' as const,
      title: t.admin.addDebt,
      desc:
        lang === 'es'
          ? 'Registra un cargo manual a cualquier usuario'
          : 'Add a manual debt to any user',
      icon: PlusCircle,
    },
    {
      id: 'payment' as const,
      title: t.admin.logPayment,
      desc:
        lang === 'es'
          ? 'Abona pagos y descuenta automáticamente deudas FIFO'
          : 'Log a payment and auto-allocate FIFO',
      icon: Wallet,
    },
    {
      id: 'score' as const,
      title: t.admin.modifyScore,
      desc:
        lang === 'es'
          ? 'Ajusta manualmente el Puntaje Fandi (+ o -)'
          : 'Manually adjust a user Fandi Score (+ or -)',
      icon: Star,
    },
    {
      id: 'event' as const,
      title: t.admin.createEvent,
      desc:
        lang === 'es'
          ? 'Publica un evento oficial e invita amigos'
          : 'Publish an official event and send invites',
      icon: CalendarPlus,
    },
  ]

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* DESKTOP SIDE RAIL */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 z-20 bg-[var(--bg-surface)] border-r border-[var(--border-default)] px-4 py-5">
        <Link href="/admin" className="flex items-center gap-3 px-2 mb-6">
          <div className="w-10 h-10 relative rounded-full overflow-hidden border border-[var(--border-strong)] shrink-0">
            <Image src={logoSrc} alt="Fandi Bank" fill className="object-cover" priority />
          </div>
          <div className="min-w-0">
            <span className="font-display font-extrabold text-base text-[var(--fg-primary)] block truncate">
              {t.common.appName}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-warning)]">
              <Shield className="w-3 h-3" />
              {t.admin.title}
            </span>
          </div>
        </Link>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => setSheet('menu')}
          className="w-full min-h-11 px-4 mb-5 btn-primary text-sm flex items-center justify-center gap-2 sf-interactive"
        >
          <Plus className="w-4 h-4" />
          <span>{t.nav.adminActions}</span>
        </button>

        {/* Navigation Links */}
        <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = item.match(pathname)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-between gap-3 px-3 min-h-11 rounded-[12px] text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                    : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning)] tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="pt-4 mt-4 border-t border-[var(--border-default)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <LanguageToggle currentLang={lang} />
            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              aria-label={t.nav.themes}
              title={t.nav.themes}
              className="min-w-10 min-h-9 px-2.5 rounded-[10px] btn-secondary flex items-center gap-1.5 text-xs"
            >
              <Palette className="w-4 h-4 text-[var(--accent-bright)]" />
            </button>
          </div>

          <Link
            href="/dashboard"
            className="w-full min-h-10 px-3 rounded-[10px] btn-secondary text-xs font-semibold flex items-center justify-center gap-2"
          >
            <span>{t.common.viewAsUser}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setSheet('account')}
            className="w-full p-2 rounded-[12px] hover:bg-[var(--bg-elevated)] transition-colors flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={username} className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4 text-[var(--fg-muted)]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--fg-primary)] truncate">{username}</p>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">{email}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden sticky top-0 z-20 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-default)] px-4 pb-2.5 safe-area-top">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 relative rounded-full overflow-hidden border border-[var(--border-strong)] shrink-0">
              <Image src={logoSrc} alt="Fandi Bank" fill className="object-cover" priority />
            </div>
            <div className="min-w-0">
              <span className="font-display font-extrabold text-sm text-[var(--fg-primary)] block leading-tight truncate">
                {t.admin.title}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-warning)]">
                <Shield className="w-3 h-3" />
                {t.common.appName}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/dashboard"
              className="min-h-11 px-3 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-semibold text-[var(--fg-secondary)] flex items-center gap-1"
            >
              <span>{lang === 'es' ? 'Usuario' : 'User'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              aria-label={t.nav.themes}
              className="min-w-11 min-h-11 rounded-[12px] flex items-center justify-center bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--accent-bright)] cursor-pointer touch-feedback"
            >
              <Palette className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSheet('account')}
              aria-label={t.nav.profile}
              className="min-w-11 min-h-11 rounded-[12px] flex items-center justify-center p-1 bg-[var(--bg-surface)] border border-[var(--border-default)] cursor-pointer touch-feedback"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden bg-[var(--bg-elevated)] flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={username} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-[var(--fg-muted)]" />
                )}
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8">
          {toast && (
            <div
              role="status"
              className="mb-4 px-4 py-3 rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success)]/30 text-[var(--status-success)] text-xs sm:text-sm font-semibold flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION (5 Symmetrical Columns) */}
      <nav
        aria-label="Admin mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-default)] px-2 pt-1.5 safe-area-bottom"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {/* 1. Overview */}
          <Link
            href="/admin"
            aria-current={pathname === '/admin' ? 'page' : undefined}
            className={`relative min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname === '/admin'
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <div className="relative">
              <LayoutDashboard className="w-5 h-5" />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--status-warning)] ring-2 ring-[var(--bg-surface)]" />
              )}
            </div>
            <span className="text-[11px] leading-tight">{t.nav.adminOverview}</span>
          </Link>

          {/* 2. Ledger */}
          <Link
            href="/admin/ledger"
            aria-current={pathname.startsWith('/admin/ledger') ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/admin/ledger')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.adminLedger}</span>
          </Link>

          {/* 3. Central Admin Operate Trigger */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSheet('menu')}
              aria-label={t.nav.adminActions}
              className="w-12 h-12 rounded-full btn-primary flex items-center justify-center shadow-lg touch-feedback"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          {/* 4. Events */}
          <Link
            href="/admin/events"
            aria-current={pathname.startsWith('/admin/events') ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/admin/events')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.adminEvents}</span>
          </Link>

          {/* 5. Inbox */}
          <Link
            href="/admin/inbox"
            aria-current={pathname.startsWith('/admin/inbox') ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/admin/inbox')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <Inbox className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.adminInbox}</span>
          </Link>
        </div>
      </nav>

      {/* ACCOUNT SHEET */}
      <Sheet
        isOpen={sheet === 'account'}
        onClose={() => setSheet('none')}
        title={username}
        subtitle={email}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)]">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">
              {t.common.language}
            </span>
            <LanguageToggle currentLang={lang} />
          </div>

          <div className="divide-y divide-[var(--border-default)] surface-card overflow-hidden">
            <Link
              href="/dashboard"
              onClick={() => setSheet('none')}
              className="flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <ArrowUpRight className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.common.viewAsUser}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setSheet('none')
                setThemeModalOpen(true)
              }}
              className="w-full flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <Palette className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.nav.themes}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </button>

            <Link
              href="/profile"
              onClick={() => setSheet('none')}
              className="flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <User className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.nav.profile}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </Link>
          </div>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full min-h-12 px-4 text-sm btn-danger flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.common.logout}</span>
            </button>
          </form>
        </div>
      </Sheet>

      {/* ADMIN OPERATIONS MENU SHEET */}
      <Sheet
        isOpen={sheet === 'menu'}
        onClose={() => setSheet('none')}
        title={t.admin.actionsTitle}
        subtitle={
          lang === 'es'
            ? 'Acciones directas de contabilidad, puntaje y eventos'
            : 'Direct accounting, score, and event operations'
        }
      >
        <div className="divide-y divide-[var(--border-default)] surface-card overflow-hidden">
          {adminOperations.map((op) => {
            const Icon = op.icon
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => setSheet(op.id)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--fg-primary)] truncate">{op.title}</p>
                    <p className="text-xs text-[var(--fg-muted)] truncate">{op.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
              </button>
            )
          })}
        </div>
      </Sheet>

      {/* 1. AI NOTES PARSER SHEET */}
      <Sheet
        isOpen={sheet === 'parser'}
        onClose={() => setSheet('none')}
        title={t.admin.aiParser}
        icon={<Sparkles className="w-5 h-5" />}
      >
        <AdminParser
          users={users}
          lang={lang}
          onClose={() => {
            setSheet('none')
            showToast(lang === 'es' ? 'Notas aplicadas correctamente.' : 'Notes applied.')
          }}
        />
      </Sheet>

      {/* 2. ADD DEBT SHEET */}
      <Sheet
        isOpen={sheet === 'debt'}
        onClose={() => setSheet('none')}
        title={t.admin.addDebt}
        icon={<PlusCircle className="w-5 h-5" />}
      >
        <form
          action={async (fd) => {
            await createDebt(fd)
            setSheet('none')
            showToast(lang === 'es' ? 'Deuda añadida correctamente.' : 'Debt added.')
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {lang === 'es' ? 'Usuario' : 'User'}
            </label>
            <select name="userId" required className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm">
              <option value="">{t.admin.selectUser}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username || u.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {t.admin.description}
            </label>
            <input
              name="description"
              type="text"
              required
              placeholder={t.admin.descriptionPh}
              className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {t.admin.amount}
            </label>
            <input
              name="amount"
              type="number"
              min="1"
              step="any"
              required
              placeholder="25000"
              className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm tabular-nums"
            />
          </div>
          <SubmitButton
            loadingText={t.common.saving}
            className="w-full min-h-12 px-4 btn-primary text-sm"
          >
            {t.admin.addDebt}
          </SubmitButton>
        </form>
      </Sheet>

      {/* 3. LOG PAYMENT SHEET */}
      <Sheet
        isOpen={sheet === 'payment'}
        onClose={() => setSheet('none')}
        title={t.admin.logPayment}
        icon={<Wallet className="w-5 h-5" />}
      >
        <form
          action={async (fd) => {
            await createPayment(fd)
            setSheet('none')
            showToast(lang === 'es' ? 'Pago registrado correctamente.' : 'Payment logged.')
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {lang === 'es' ? 'Usuario' : 'User'}
            </label>
            <select name="userId" required className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm">
              <option value="">{t.admin.selectUser}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username || u.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {t.admin.amount}
            </label>
            <input
              name="amount"
              type="number"
              min="1"
              step="any"
              required
              placeholder="50000"
              className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {lang === 'es' ? 'Nota (opcional)' : 'Note (optional)'}
            </label>
            <input
              name="description"
              type="text"
              placeholder={lang === 'es' ? 'Ej. Nequi, efectivo...' : 'e.g. Nequi, cash...'}
              className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm"
            />
          </div>
          <SubmitButton
            loadingText={t.common.saving}
            className="w-full min-h-12 px-4 btn-primary text-sm"
          >
            {t.admin.logPayment}
          </SubmitButton>
        </form>
      </Sheet>

      {/* 4. MODIFY FANDI SCORE SHEET */}
      <Sheet
        isOpen={sheet === 'score'}
        onClose={() => setSheet('none')}
        title={t.admin.modifyScore}
        icon={<Star className="w-5 h-5" />}
      >
        <form
          action={async (fd) => {
            await updateManualScore(fd)
            setSheet('none')
            showToast(lang === 'es' ? 'Puntaje Fandi actualizado.' : 'Fandi Score updated.')
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {lang === 'es' ? 'Usuario' : 'User'}
            </label>
            <select name="userId" required className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm">
              <option value="">{t.admin.selectUser}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username || u.email} ({lang === 'es' ? 'Mod' : 'Mod'}: {u.manual_score_modifier || 0})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
              {t.admin.pointsDelta}
            </label>
            <input
              name="amount"
              type="number"
              required
              placeholder="Ej. 50 o -25"
              className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm tabular-nums"
            />
          </div>
          <SubmitButton
            loadingText={t.common.saving}
            className="w-full min-h-12 px-4 btn-primary text-sm"
          >
            {t.admin.applyPoints}
          </SubmitButton>
        </form>
      </Sheet>

      {/* 5. CREATE EVENT SHEET */}
      <Sheet
        isOpen={sheet === 'event'}
        onClose={() => setSheet('none')}
        title={t.admin.createEvent}
        icon={<CalendarPlus className="w-5 h-5" />}
      >
        <AdminCreateEventForm
          users={users}
          lang={lang}
          onSuccess={() => {
            setSheet('none')
            showToast(lang === 'es' ? 'Evento oficial creado.' : 'Official event created.')
          }}
        />
      </Sheet>

      {/* THEME GALLERY MODAL */}
      <ThemeGalleryModal
        isOpen={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        activeTheme={theme}
        unlocked={unlockedThemes}
        lang={lang}
        isAdmin={true}
      />
    </div>
  )
}
