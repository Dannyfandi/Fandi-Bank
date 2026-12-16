'use client'

import { useSyncExternalStore } from 'react'

const MUTE_STORAGE_KEY = 'fandi_arcade_muted_v1'

type Listener = () => void

/**
 * Procedural Web Audio API sound engine with:
 * - Lazy AudioContext creation on first user interaction (web-games)
 * - Mix hierarchy gain buses (player SFX vs UI, never clipping)
 * - Pitch/filter jitter (3-5 organic variants per sound to prevent fatigue — game-audio)
 * - Persistent mute state synced across React HUDs via useSyncExternalStore
 * - Dual banks: Smiling Friends Cartoon Bank & Star Wars Galactic Bank
 */
class ArcadeAudioEngine {
  private ctx: AudioContext | null = null
  private sfxBus: GainNode | null = null
  private uiBus: GainNode | null = null
  private muted = false
  private initializedMute = false
  private listeners = new Set<Listener>()

  private loadMuteOnce(): void {
    if (this.initializedMute || typeof window === 'undefined') return
    this.initializedMute = true
    try {
      this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1'
    } catch {
      this.muted = false
    }
  }

  isMuted = (): boolean => {
    this.loadMuteOnce()
    return this.muted
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setMuted(next: boolean): void {
    this.loadMuteOnce()
    if (this.muted === next) return
    this.muted = next
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0')
    } catch {
      // storage disabled
    }
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(next ? 0 : 0.42, this.ctx.currentTime, 0.015)
    }
    if (this.uiBus && this.ctx) {
      this.uiBus.gain.setTargetAtTime(next ? 0 : 0.28, this.ctx.currentTime, 0.015)
    }
    this.listeners.forEach((fn) => fn())
  }

  toggleMute(): void {
    this.setMuted(!this.isMuted())
  }

  private ensureContext(): AudioContext | null {
    this.loadMuteOnce()
    if (this.muted || typeof window === 'undefined') return null
    try {
      if (!this.ctx) {
        const win = window as Window & { webkitAudioContext?: typeof AudioContext }
        const Ctor = window.AudioContext || win.webkitAudioContext
        if (!Ctor) return null
        this.ctx = new Ctor()

        const comp = this.ctx.createDynamicsCompressor()
        comp.threshold.value = -12
        comp.ratio.value = 6
        comp.connect(this.ctx.destination)

        this.sfxBus = this.ctx.createGain()
        this.sfxBus.gain.value = 0.42
        this.sfxBus.connect(comp)

        this.uiBus = this.ctx.createGain()
        this.uiBus.gain.value = 0.28
        this.uiBus.connect(comp)
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {})
      }
      return this.ctx
    } catch {
      return null
    }
  }

  private jitter(base: number, spread = 0.07): number {
    return base * (1 + (Math.random() * 2 - 1) * spread)
  }

  private playTone(opts: {
    type: OscillatorType
    fStart: number
    fEnd: number
    duration: number
    volume?: number
    bus?: 'sfx' | 'ui'
    delay?: number
    jitterSpread?: number
  }): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const targetBus = opts.bus === 'ui' ? this.uiBus : this.sfxBus
    if (!targetBus) return

    const t0 = ctx.currentTime + (opts.delay ?? 0)
    const dur = Math.max(0.03, opts.duration)
    const spread = opts.jitterSpread ?? 0.05

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = opts.type
    osc.frequency.setValueAtTime(Math.max(30, this.jitter(opts.fStart, spread)), t0)
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, this.jitter(opts.fEnd, spread)), t0 + dur)

    const vol = opts.volume ?? 0.45
    gain.gain.setValueAtTime(0.001, t0)
    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.2))
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur)

    osc.connect(gain)
    gain.connect(targetBus)

    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  }

  private playNoise(duration: number, filterFreq: number, volume = 0.25): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxBus) return

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = this.jitter(filterFreq, 0.12)
    filter.Q.value = 1.2

    const gain = ctx.createGain()
    const t0 = ctx.currentTime
    gain.gain.setValueAtTime(volume, t0)
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.sfxBus)

    src.start(t0)
    src.stop(t0 + duration + 0.01)
  }

  // ---------- SMILING FRIENDS CARTOON BANK ----------

  sfPop(pitchBoost = 0): void {
    const base = 360 + Math.min(pitchBoost, 320)
    this.playTone({ type: 'sine', fStart: base, fEnd: base * 1.9, duration: 0.09, volume: 0.42 })
  }

  sfBoing(): void {
    this.playTone({ type: 'triangle', fStart: 190, fEnd: 480, duration: 0.14, volume: 0.48 })
    this.playTone({
      type: 'sine',
      fStart: 480,
      fEnd: 260,
      duration: 0.16,
      delay: 0.11,
      volume: 0.34,
    })
  }

  sfCorrect(streak = 0): void {
    const shift = Math.min(streak, 10) * 28
    this.playTone({ type: 'triangle', fStart: 520 + shift, fEnd: 660 + shift, duration: 0.11, volume: 0.42 })
    this.playTone({
      type: 'sine',
      fStart: 780 + shift,
      fEnd: 980 + shift,
      duration: 0.15,
      delay: 0.06,
      volume: 0.38,
    })
  }

  sfWrong(): void {
    this.playTone({ type: 'sawtooth', fStart: 220, fEnd: 115, duration: 0.22, volume: 0.35 })
    this.playTone({ type: 'square', fStart: 165, fEnd: 95, duration: 0.24, delay: 0.05, volume: 0.22 })
  }

  sfBell(): void {
    this.playTone({ type: 'sine', fStart: 880, fEnd: 885, duration: 0.32, volume: 0.45, jitterSpread: 0.02 })
    this.playTone({ type: 'triangle', fStart: 1320, fEnd: 1315, duration: 0.26, volume: 0.24, jitterSpread: 0.02 })
  }

  sfTemptation(): void {
    this.playTone({ type: 'sine', fStart: 620, fEnd: 740, duration: 0.1, volume: 0.2, bus: 'ui' })
  }

  sfMemoryTone(padIndex: number): void {
    const freqs = [330, 440, 554.37, 659.25] // E4, A4, C#5, E5
    const f = freqs[padIndex % freqs.length]
    this.playTone({ type: 'triangle', fStart: f, fEnd: f * 1.02, duration: 0.24, volume: 0.48, jitterSpread: 0.005 })
    this.playTone({ type: 'sine', fStart: f * 2, fEnd: f * 2, duration: 0.16, volume: 0.16, jitterSpread: 0.005 })
  }

  sfFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, idx) => {
      this.playTone({
        type: 'triangle',
        fStart: f,
        fEnd: f * 1.01,
        duration: 0.18,
        delay: idx * 0.075,
        volume: 0.42,
        jitterSpread: 0.01,
      })
    })
  }

  // ---------- STAR WARS GALACTIC BANK ----------

  swSaberIgnite(): void {
    this.playTone({ type: 'sawtooth', fStart: 75, fEnd: 290, duration: 0.24, volume: 0.36 })
    this.playTone({ type: 'sawtooth', fStart: 290, fEnd: 130, duration: 0.28, delay: 0.2, volume: 0.26 })
    this.playNoise(0.18, 950, 0.16)
  }

  swSaberSlash(combo = 0): void {
    const boost = Math.min(combo, 12) * 22
    this.playTone({ type: 'sawtooth', fStart: 420 + boost, fEnd: 185 + boost * 0.4, duration: 0.12, volume: 0.36 })
    this.playNoise(0.08, 1800, 0.2)
  }

  swSaberClash(): void {
    this.playTone({ type: 'square', fStart: 640, fEnd: 135, duration: 0.16, volume: 0.38 })
    this.playNoise(0.14, 2400, 0.26)
  }

  swBlaster(): void {
    this.playTone({ type: 'sawtooth', fStart: 1350, fEnd: 190, duration: 0.14, volume: 0.34 })
    this.playNoise(0.06, 2200, 0.14)
  }

  swThrusterShift(): void {
    this.playTone({ type: 'triangle', fStart: 260, fEnd: 410, duration: 0.075, volume: 0.22, bus: 'ui' })
  }

  swKyberChime(freq = 660): void {
    this.playTone({ type: 'sine', fStart: freq, fEnd: freq * 1.48, duration: 0.24, volume: 0.38, jitterSpread: 0.02 })
    this.playTone({ type: 'triangle', fStart: freq * 1.5, fEnd: freq * 2, duration: 0.22, delay: 0.04, volume: 0.22, jitterSpread: 0.02 })
  }

  swHolocronTone(padIndex: number): void {
    const freqs = [293.66, 369.99, 440, 587.33] // D4, F#4, A4, D5 resonant Kyber triad
    const f = freqs[padIndex % freqs.length]
    this.playTone({ type: 'sine', fStart: f, fEnd: f, duration: 0.3, volume: 0.46, jitterSpread: 0.004 })
    this.playTone({ type: 'triangle', fStart: f * 1.5, fEnd: f * 1.5, duration: 0.22, volume: 0.2, jitterSpread: 0.004 })
  }

  swExplosion(): void {
    this.playTone({ type: 'triangle', fStart: 180, fEnd: 32, duration: 0.46, volume: 0.55 })
    this.playNoise(0.38, 380, 0.38)
  }

  swVaderBreath(): void {
    this.playTone({ type: 'sine', fStart: 105, fEnd: 74, duration: 0.36, volume: 0.22 })
    this.playNoise(0.45, 520, 0.12)
  }
}

export const gameAudio = new ArcadeAudioEngine()

export function useGameAudioMuted(): { muted: boolean; toggleMute: () => void } {
  const muted = useSyncExternalStore(
    gameAudio.subscribe,
    gameAudio.isMuted,
    () => false
  )
  return {
    muted,
    toggleMute: () => gameAudio.toggleMute(),
  }
}
