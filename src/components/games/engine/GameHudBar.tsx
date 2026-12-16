'use client'

import { Coins, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useGameAudioMuted } from './gameAudio'
import { MAX_COINS_PER_MINUTE } from './useCoinSession'

export interface GameHudProps {
  title: string
  subtitle?: string
  accentClass?: string
  badgeText?: string
  earnedThisMinute: number
  isPlaying?: boolean
  isPaused?: boolean
  onTogglePause?: () => void
  rightSlot?: React.ReactNode
  lang?: 'es' | 'en'
}

export function GameHudBar({
  title,
  subtitle,
  accentClass = 'text-[var(--accent-bright)]',
  badgeText,
  earnedThisMinute,
  isPlaying = false,
  isPaused = false,
  onTogglePause,
  rightSlot,
  lang = 'es',
}: GameHudProps) {
  const { muted, toggleMute } = useGameAudioMuted()
  const capped = earnedThisMinute >= MAX_COINS_PER_MINUTE

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-default)]">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className={`font-display font-extrabold text-sm sm:text-base tracking-tight ${accentClass}`}>
            {title}
          </h3>
          {badgeText && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[var(--bg-subtle)] text-[var(--fg-secondary)] border border-[var(--border-default)]">
              {badgeText}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 truncate">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {rightSlot}

        <div
          title={
            lang === 'es'
              ? 'Límite compartido de 50 Fandi Coins por minuto'
              : 'Shared 50 Fandi Coins per minute cap'
          }
          className={`inline-flex items-center gap-1.5 px-2.5 min-h-8 rounded-full text-[11px] font-mono font-bold tabular-nums border ${
            capped
              ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning)]/40'
              : 'bg-[var(--bg-subtle)] text-[var(--fg-secondary)] border-[var(--border-default)]'
          }`}
        >
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>
            {earnedThisMinute}/{MAX_COINS_PER_MINUTE}
            <span className="opacity-70">/m</span>
          </span>
        </div>

        {isPlaying && onTogglePause && (
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? (lang === 'es' ? 'Reanudar' : 'Resume') : lang === 'es' ? 'Pausar' : 'Pause'}
            className="min-w-9 min-h-9 rounded-[10px] bg-[var(--bg-subtle)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--fg-primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? (lang === 'es' ? 'Activar sonido' : 'Unmute') : lang === 'es' ? 'Silenciar' : 'Mute'}
          className="min-w-9 min-h-9 rounded-[10px] bg-[var(--bg-subtle)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] flex items-center justify-center transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )
}
