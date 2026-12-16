'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { awardGameCoins, spendFandiCoins } from '@/app/dashboard/actions'

export const MAX_COINS_PER_MINUTE = 50
const WINDOW_MS = 60_000
const FLUSH_INTERVAL_MS = 8_000
const WINDOW_STORAGE_KEY = 'fandi_coin_window_v1'

interface WindowEntry {
  ts: number
  amount: number
}

function readWindow(): WindowEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(WINDOW_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const now = Date.now()
    return parsed.filter(
      (e): e is WindowEntry =>
        Boolean(e) &&
        typeof e.ts === 'number' &&
        typeof e.amount === 'number' &&
        now - e.ts < WINDOW_MS &&
        e.amount > 0
    )
  } catch {
    return []
  }
}

function writeWindow(entries: WindowEntry[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(WINDOW_STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // ignore storage errors
  }
}

function sumWindow(entries: WindowEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amount, 0)
}

/**
 * Shared client + server coin manager with:
 * - Unified 50 Fandi Coins / 60s sliding window across all 10 games
 * - Batched flush every 8s, on game end (flushNow), on tab hide, and on unmount
 * - Instant optimistic balance & live per-minute HUD gauge
 */
export function useCoinSession(initialCoins: number, worldPrefix: 'sf' | 'sw') {
  const [coins, setCoins] = useState(initialCoins)
  const [earnedThisMinute, setEarnedThisMinute] = useState(0)
  const [pendingToSync, setPendingToSync] = useState(0)
  const [syncing, setSyncing] = useState(false)

  const pendingRef = useRef(0)
  const lastGameIdRef = useRef<string>(`${worldPrefix}_arcade`)
  const flushingRef = useRef(false)
  const coinsRef = useRef(initialCoins)

  const refreshMinuteGauge = useCallback(() => {
    const active = readWindow()
    writeWindow(active)
    setEarnedThisMinute(Math.min(MAX_COINS_PER_MINUTE, sumWindow(active)))
  }, [])

  useEffect(() => {
    coinsRef.current = coins
  }, [coins])

  // Keep per-minute gauge fresh as older entries expire
  useEffect(() => {
    const id = setInterval(refreshMinuteGauge, 2500)
    const init = requestAnimationFrame(refreshMinuteGauge)
    return () => {
      clearInterval(id)
      cancelAnimationFrame(init)
    }
  }, [refreshMinuteGauge])

  const flushNow = useCallback(async () => {
    const amount = pendingRef.current
    if (amount <= 0 || flushingRef.current) return
    flushingRef.current = true
    pendingRef.current = 0
    setPendingToSync(0)
    setSyncing(true)

    try {
      const res = await awardGameCoins(amount, lastGameIdRef.current)
      if (res.ok) {
        setCoins(res.coins + pendingRef.current)
        if (res.remainingInWindow <= 0) {
          setEarnedThisMinute(MAX_COINS_PER_MINUTE)
        } else {
          setEarnedThisMinute(Math.max(0, MAX_COINS_PER_MINUTE - res.remainingInWindow))
        }
      } else {
        // Restore pending if temporary failure
        pendingRef.current += amount
        setPendingToSync(pendingRef.current)
      }
    } catch {
      pendingRef.current += amount
      setPendingToSync(pendingRef.current)
    } finally {
      flushingRef.current = false
      setSyncing(false)
    }
  }, [])

  // Periodic batch flush + flush on hide / unmount
  useEffect(() => {
    const timer = setInterval(() => {
      if (pendingRef.current > 0) {
        void flushNow()
      }
    }, FLUSH_INTERVAL_MS)

    const onVisibility = () => {
      if (document.hidden && pendingRef.current > 0) {
        void flushNow()
      }
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      if (pendingRef.current > 0) {
        void awardGameCoins(pendingRef.current, lastGameIdRef.current).catch(() => {})
        pendingRef.current = 0
      }
    }
  }, [flushNow])

  /**
   * Queue earned coins inside the 50/min sliding window.
   * Returns how many coins were actually granted within the current minute cap.
   */
  const earnCoins = useCallback((requested: number, gameId: string): number => {
    const clean = Math.max(0, Math.floor(requested))
    if (clean <= 0) return 0

    const active = readWindow()
    const used = sumWindow(active)
    const remaining = Math.max(0, MAX_COINS_PER_MINUTE - used)
    const granted = Math.min(clean, remaining)

    lastGameIdRef.current = `${worldPrefix}_${gameId}`

    if (granted <= 0) {
      setEarnedThisMinute(MAX_COINS_PER_MINUTE)
      return 0
    }

    const updated = [...active, { ts: Date.now(), amount: granted }]
    writeWindow(updated)
    setEarnedThisMinute(Math.min(MAX_COINS_PER_MINUTE, used + granted))

    pendingRef.current += granted
    setPendingToSync(pendingRef.current)
    setCoins((prev) => prev + granted)

    // Flush immediately if user hit the cap so server ledger reflects full balance right away
    if (used + granted >= MAX_COINS_PER_MINUTE) {
      void flushNow()
    }

    return granted
  }, [worldPrefix, flushNow])

  const spendCoins = useCallback(
    async (cost: number): Promise<{ success: boolean; coins: number }> => {
      if (pendingRef.current > 0) {
        await flushNow()
      }
      const res = await spendFandiCoins(cost)
      if (res.success) {
        setCoins(res.coins)
        return { success: true, coins: res.coins }
      }
      return { success: false, coins: coinsRef.current }
    },
    [flushNow]
  )

  const setSyncedCoins = useCallback((nextCoins: number) => {
    setCoins(nextCoins)
  }, [])

  return {
    coins,
    earnedThisMinute,
    remainingThisMinute: Math.max(0, MAX_COINS_PER_MINUTE - earnedThisMinute),
    isCapped: earnedThisMinute >= MAX_COINS_PER_MINUTE,
    pendingToSync,
    syncing,
    earnCoins,
    flushNow,
    spendCoins,
    setSyncedCoins,
  }
}
