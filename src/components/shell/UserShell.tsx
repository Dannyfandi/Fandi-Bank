'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import {
  Wallet,
  Calendar,
  Plus,
  Gamepad2,
  ShoppingBag,
  MessageCircle,
  Users,
  User,
  Palette,
  HelpCircle,
  Lightbulb,
  Shield,
  LogOut,
  Star,
  CalendarPlus,
  Landmark,
  Calculator,
  Ticket,
  MapPin,
  ChevronRight,
  Loader2,
} from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { ThemeGalleryModal } from '@/components/ui/ThemeGalleryModal'
import { LanguageToggle } from '@/components/LanguageToggle'
import { getDictionary, type Locale } from '@/lib/i18n'
import type { ThemeId, UnlockedThemes } from '@/lib/auth-server'

const FormFallback = () => (
  <div className="py-12 flex items-center justify-center text-[var(--fg-muted)]">
    <Loader2 className="w-5 h-5 animate-spin" />
  </div>
)

// Dynamic imports for every form sheet — zero eager JS overhead on initial page load
const TicketRequestForm = dynamic(
  () => import('@/components/TicketRequestForm').then((m) => m.TicketRequestForm),
  { ssr: false, loading: FormFallback }
)
const LoanRequestForm = dynamic(
  () => import('@/components/LoanRequestForm').then((m) => m.LoanRequestForm),
  { ssr: false, loading: FormFallback }
)
const VisitForm = dynamic(
  () => import('@/components/VisitForm').then((m) => m.VisitForm),
  { ssr: false, loading: FormFallback }
)
const LoanSimulator = dynamic(
  () => import('@/components/LoanSimulator').then((m) => m.LoanSimulator),
  { ssr: false, loading: FormFallback }
)
const SuggestEventForm = dynamic(
  () => import('@/components/SuggestEventForm').then((m) => m.SuggestEventForm),
  { ssr: false, loading: FormFallback }
)
const SuggestForm = dynamic(
  () => import('@/components/SuggestForm').then((m) => m.SuggestForm),
  { ssr: false, loading: FormFallback }
)

type ActiveActionSheet =
  | 'none'
  | 'menu'
  | 'account'
  | 'suggestEvent'
  | 'loan'
  | 'simulator'
  | 'ticket'
  | 'visit'
  | 'suggestIdea'

export interface UserShellProps {
  children: ReactNode
  lang: Locale
  theme: ThemeId
  logoSrc: string
  username: string
  email: string
  avatarUrl: string | null
  role: string
  score: number
  pendingEventCount: number
  unlockedThemes: UnlockedThemes
  friends: Array<{ id: string; username: string | null; avatar_url?: string | null }>
}

export function UserShell({
  children,
  lang,
  theme,
  logoSrc,
  username,
  email,
  avatarUrl,
  role,
  score,
  pendingEventCount,
  unlockedThemes,
  friends,
}: UserShellProps) {
  const pathname = usePathname()
  const t = getDictionary(lang)
  const [sheet, setSheet] = useState<ActiveActionSheet>('none')
  const [themeModalOpen, setThemeModalOpen] = useState(false)

  const isAdmin = role === 'admin'
  const canSwitchThemes = isAdmin || unlockedThemes.hasAnyCustom

  const primaryNav = [
    { href: '/dashboard', label: t.nav.home, icon: Wallet, match: (p: string) => p === '/dashboard' },
    {
      href: '/events',
      label: t.nav.events,
      icon: Calendar,
      badge: pendingEventCount,
      match: (p: string) => p.startsWith('/events'),
    },
    {
      href: '/games',
      label: t.nav.games,
      icon: Gamepad2,
      match: (p: string) => p.startsWith('/games'),
    },
    {
      href: '/shop',
      label: t.nav.shop,
      icon: ShoppingBag,
      match: (p: string) => p.startsWith('/shop'),
    },
  ]

  const secondaryNav = [
    { href: '/messages', label: t.nav.messages, icon: MessageCircle },
    { href: '/friends', label: t.nav.friends, icon: Users },
    { href: '/faq', label: t.nav.faq, icon: HelpCircle },
    { href: '/suggest', label: t.nav.suggest, icon: Lightbulb },
  ]

  const quickActions = [
    {
      id: 'suggestEvent' as const,
      title: t.quickActions.suggestEvent,
      desc: t.quickActions.suggestEventDesc,
      icon: CalendarPlus,
    },
    {
      id: 'loan' as const,
      title: t.quickActions.requestLoan,
      desc: t.quickActions.requestLoanDesc,
      icon: Landmark,
    },
    {
      id: 'simulator' as const,
      title: t.quickActions.loanSimulator,
      desc: t.quickActions.loanSimulatorDesc,
      icon: Calculator,
    },
    {
      id: 'ticket' as const,
      title: t.quickActions.requestTicket,
      desc: t.quickActions.requestTicketDesc,
      icon: Ticket,
    },
    {
      id: 'visit' as const,
      title: t.quickActions.scheduleVisit,
      desc: t.quickActions.scheduleVisitDesc,
      icon: MapPin,
    },
    {
      id: 'suggestIdea' as const,
      title: t.quickActions.suggestIdea,
      desc: t.quickActions.suggestIdeaDesc,
      icon: Lightbulb,
    },
  ]

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* DESKTOP SIDE RAIL */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 z-20 bg-[var(--bg-surface)] border-r border-[var(--border-default)] px-4 py-5">
        <Link href="/dashboard" className="flex items-center gap-3 px-2 mb-6 group">
          <div className="w-10 h-10 relative rounded-full overflow-hidden border border-[var(--border-strong)] shrink-0">
            <Image src={logoSrc} alt="Fandi Bank" fill className="object-cover" priority />
          </div>
          <div className="min-w-0">
            <span className="font-display font-extrabold text-base text-[var(--fg-primary)] block truncate">
              {t.common.appName}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-bright)] tabular-nums">
              <Star className="w-3 h-3" />
              {score} {t.common.points}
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
          <span>{t.nav.actions}</span>
        </button>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
          {primaryNav.map((item) => {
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
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--fg-on-accent)] tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}

          <div className="py-3">
            <div className="theme-divider" />
          </div>

          {secondaryNav.map((item) => {
            const Icon = item.icon
            const active = pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 min-h-10 rounded-[12px] text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="pt-4 mt-4 border-t border-[var(--border-default)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <LanguageToggle currentLang={lang} />
            {canSwitchThemes && (
              <button
                type="button"
                onClick={() => setThemeModalOpen(true)}
                aria-label={t.nav.themes}
                title={t.nav.themes}
                className="min-w-10 min-h-9 px-2.5 rounded-[10px] btn-secondary flex items-center gap-1.5 text-xs"
              >
                <Palette className="w-4 h-4 text-[var(--accent-bright)]" />
              </button>
            )}
          </div>

          {isAdmin && (
            <Link
              href="/admin"
              className="w-full min-h-10 px-3 rounded-[10px] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Shield className="w-4 h-4" />
              <span>{t.common.adminPanel}</span>
            </Link>
          )}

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

      {/* MOBILE TOP BAR (Compact, Zero Floating Side Bubbles) */}
      <header className="md:hidden sticky top-0 z-20 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-default)] px-4 pb-2.5 safe-area-top">
        <div className="flex items-center justify-between gap-3">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 relative rounded-full overflow-hidden border border-[var(--border-strong)] shrink-0">
              <Image src={logoSrc} alt="Fandi Bank" fill className="object-cover" priority />
            </div>
            <div className="min-w-0">
              <span className="font-display font-extrabold text-sm text-[var(--fg-primary)] block leading-tight truncate">
                {t.common.appName}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                  score >= 0 ? 'text-[var(--accent-bright)]' : 'text-[var(--status-danger)]'
                }`}
              >
                <Star className="w-3 h-3" />
                {score} {t.common.points}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/messages"
              aria-label={t.nav.messages}
              className={`min-w-11 min-h-11 rounded-[12px] flex items-center justify-center border transition-colors ${
                pathname.startsWith('/messages')
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--fg-secondary)]'
              }`}
            >
              <MessageCircle className="w-5 h-5" />
            </Link>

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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8">
          {children}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION (5 Symmetrical Columns, Real Route Links, ≥48px Targets) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-default)] px-2 pt-1.5 safe-area-bottom"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {/* 1. Home */}
          <Link
            href="/dashboard"
            aria-current={pathname === '/dashboard' ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname === '/dashboard'
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.home}</span>
          </Link>

          {/* 2. Events */}
          <Link
            href="/events"
            aria-current={pathname.startsWith('/events') ? 'page' : undefined}
            className={`relative min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/events')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <div className="relative">
              <Calendar className="w-5 h-5" />
              {pendingEventCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-surface)]" />
              )}
            </div>
            <span className="text-[11px] leading-tight">{t.nav.events}</span>
          </Link>

          {/* 3. Center Quick Actions Trigger */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSheet('menu')}
              aria-label={t.nav.actions}
              className="w-12 h-12 rounded-full btn-primary flex items-center justify-center shadow-lg touch-feedback"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          {/* 4. Games */}
          <Link
            href="/games"
            aria-current={pathname.startsWith('/games') ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/games')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <Gamepad2 className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.games}</span>
          </Link>

          {/* 5. Shop */}
          <Link
            href="/shop"
            aria-current={pathname.startsWith('/shop') ? 'page' : undefined}
            className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-[10px] transition-colors ${
              pathname.startsWith('/shop')
                ? 'text-[var(--accent-bright)] font-bold'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{t.nav.shop}</span>
          </Link>
        </div>
      </nav>

      {/* ACCOUNT / PROFILE SHEET (Replaces Hamburger + Floating Theme Bubble) */}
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

            {canSwitchThemes && (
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
            )}

            <Link
              href="/friends"
              onClick={() => setSheet('none')}
              className="flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <Users className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.nav.friends}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </Link>

            <Link
              href="/suggest"
              onClick={() => setSheet('none')}
              className="flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <Lightbulb className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.nav.suggest}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </Link>

            <Link
              href="/faq"
              onClick={() => setSheet('none')}
              className="flex items-center justify-between px-4 min-h-12 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
                <HelpCircle className="w-4 h-4 text-[var(--accent-bright)]" />
                {t.nav.faq}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--fg-muted)]" />
            </Link>
          </div>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setSheet('none')}
              className="w-full min-h-12 px-4 rounded-[12px] bg-[var(--status-warning-bg)] text-[var(--status-warning)] font-bold text-sm flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>{t.common.adminPanel}</span>
            </Link>
          )}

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

      {/* QUICK ACTIONS MENU SHEET */}
      <Sheet
        isOpen={sheet === 'menu'}
        onClose={() => setSheet('none')}
        title={t.quickActions.title}
        subtitle={t.quickActions.subtitle}
      >
        <div className="divide-y divide-[var(--border-default)] surface-card overflow-hidden">
          {quickActions.map((act) => {
            const Icon = act.icon
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSheet(act.id)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--fg-primary)] truncate">{act.title}</p>
                    <p className="text-xs text-[var(--fg-muted)] truncate">{act.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
              </button>
            )
          })}
        </div>
      </Sheet>

      {/* LAZY FORM SHEETS */}
      <Sheet
        isOpen={sheet === 'suggestEvent'}
        onClose={() => setSheet('none')}
        title={t.quickActions.suggestEvent}
        icon={<CalendarPlus className="w-5 h-5" />}
      >
        <SuggestEventForm friends={friends} lang={lang} onSuccess={() => setSheet('none')} />
      </Sheet>

      <Sheet
        isOpen={sheet === 'loan'}
        onClose={() => setSheet('none')}
        title={t.quickActions.requestLoan}
        icon={<Landmark className="w-5 h-5" />}
      >
        <LoanRequestForm lang={lang} onSuccess={() => setSheet('none')} />
      </Sheet>

      <Sheet
        isOpen={sheet === 'simulator'}
        onClose={() => setSheet('none')}
        title={t.quickActions.loanSimulator}
        icon={<Calculator className="w-5 h-5" />}
      >
        <LoanSimulator lang={lang} />
      </Sheet>

      <Sheet
        isOpen={sheet === 'ticket'}
        onClose={() => setSheet('none')}
        title={t.quickActions.requestTicket}
        icon={<Ticket className="w-5 h-5" />}
      >
        <TicketRequestForm lang={lang} onSuccess={() => setSheet('none')} />
      </Sheet>

      <Sheet
        isOpen={sheet === 'visit'}
        onClose={() => setSheet('none')}
        title={t.quickActions.scheduleVisit}
        icon={<MapPin className="w-5 h-5" />}
      >
        <VisitForm lang={lang} onSuccess={() => setSheet('none')} />
      </Sheet>

      <Sheet
        isOpen={sheet === 'suggestIdea'}
        onClose={() => setSheet('none')}
        title={t.quickActions.suggestIdea}
        icon={<Lightbulb className="w-5 h-5" />}
      >
        <SuggestForm lang={lang} onSuccess={() => setSheet('none')} />
      </Sheet>

      {/* THEME GALLERY MODAL */}
      <ThemeGalleryModal
        isOpen={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        activeTheme={theme}
        unlocked={unlockedThemes}
        lang={lang}
        isAdmin={isAdmin}
      />
    </div>
  )
}
