'use client'

import { useState } from 'react'
import { Check, Lock, Palette, Monitor, Smile, Zap, Loader2 } from 'lucide-react'
import { Sheet } from './Sheet'
import { updateTheme } from '@/app/dashboard/actions'
import { starWarsAudio } from '@/utils/starWarsAudio'
import { getDictionary, type Locale } from '@/lib/i18n'
import type { ThemeId, UnlockedThemes } from '@/lib/auth-server'

interface ThemeGalleryModalProps {
  isOpen: boolean
  onClose: () => void
  activeTheme: ThemeId
  unlocked: UnlockedThemes
  lang: Locale
  isAdmin?: boolean
}

export function ThemeGalleryModal({
  isOpen,
  onClose,
  activeTheme,
  unlocked,
  lang,
  isAdmin = false,
}: ThemeGalleryModalProps) {
  const t = getDictionary(lang)
  const [selected, setSelected] = useState<ThemeId>(activeTheme)
  const [updatingId, setUpdatingId] = useState<ThemeId | null>(null)

  const themes = [
    {
      id: 'normal' as ThemeId,
      name: t.themes.normalName,
      sub: t.themes.normalSub,
      desc: t.themes.normalDesc,
      icon: Monitor,
      swatch: ['#0B0911', '#1C172A', '#8B5CF6'],
      isUnlocked: true,
      req: '',
    },
    {
      id: 'smiling_friends' as ThemeId,
      name: t.themes.sfName,
      sub: t.themes.sfSub,
      desc: t.themes.sfDesc,
      icon: Smile,
      swatch: ['#151108', '#2C2210', '#FACC15'],
      isUnlocked: isAdmin || unlocked.smilingFriends,
      req: t.themes.sfReq,
    },
    {
      id: 'star_wars' as ThemeId,
      name: t.themes.swName,
      sub: t.themes.swSub,
      desc: t.themes.swDesc,
      icon: Zap,
      swatch: ['#050811', '#101B33', '#22D3EE'],
      isUnlocked: isAdmin || unlocked.starWars,
      req: t.themes.swReq,
    },
  ]

  const handleApply = async (id: ThemeId) => {
    if (id === selected || updatingId) return
    setUpdatingId(id)
    setSelected(id)
    try {
      if (id === 'star_wars') {
        starWarsAudio.playLightsaberIgnite()
      }
      await updateTheme(id)
      onClose()
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={t.themes.modalTitle}
      subtitle={t.themes.modalSubtitle}
      icon={<Palette className="w-5 h-5" />}
    >
      <div className="space-y-3">
        {themes.map((item) => {
          const Icon = item.icon
          const isCurrent = selected === item.id
          const isBusy = updatingId === item.id

          return (
            <button
              key={item.id}
              type="button"
              disabled={!item.isUnlocked || updatingId !== null}
              onClick={() => item.isUnlocked && handleApply(item.id)}
              className={`w-full text-left p-4 rounded-[14px] border transition-colors ${
                isCurrent
                  ? 'bg-[var(--accent-soft)] border-[var(--border-accent)]'
                  : item.isUnlocked
                  ? 'bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-strong)] cursor-pointer'
                  : 'bg-[var(--bg-input)] border-[var(--border-default)] opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--fg-primary)] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-sm text-[var(--fg-primary)] truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)] truncate">{item.sub}</p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {/* Palette swatches */}
                  <div className="hidden xs:flex items-center gap-1" aria-hidden="true">
                    {item.swatch.map((hex) => (
                      <span
                        key={hex}
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-bright)]" />
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)]">
                      <Check className="w-3.5 h-3.5" />
                      {t.themes.active}
                    </span>
                  ) : !item.isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                      <Lock className="w-3 h-3" />
                      {t.themes.locked}
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[var(--accent-bright)]">
                      {t.themes.apply}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs text-[var(--fg-secondary)] leading-relaxed mt-3">
                {item.desc}
              </p>

              {!item.isUnlocked && item.req && (
                <p className="text-xs text-[var(--status-warning)] font-medium mt-2">
                  {item.req}
                </p>
              )}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
