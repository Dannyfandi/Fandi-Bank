'use client'

import { useEffect, useRef, type RefObject } from 'react'

export interface CanvasLoopCallbacks {
  /** Fixed-timestep simulation tick (60Hz: dt = 1/60s) */
  update: (dt: number, elapsedSec: number) => void
  /** Interpolated frame render in CSS pixel coordinates */
  render: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    alpha: number,
    elapsedSec: number
  ) => void
  /** Called whenever canvas CSS dimensions change */
  onResize?: (width: number, height: number) => void
  /** Called when tab visibility triggers auto-pause */
  onAutoPause?: () => void
}

const FIXED_DT = 1 / 60
const MAX_FRAME_DT = 0.1
const MAX_DPR = 2

/**
 * 60fps Retina Canvas loop with fixed-timestep physics, ResizeObserver DPR scaling,
 * and automatic pause on tab hide (web-games / mobile-games / 2d-games).
 */
export function useCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  active: boolean,
  callbacks: CanvasLoopCallbacks
) {
  const callbacksRef = useRef(callbacks)

  useEffect(() => {
    callbacksRef.current = callbacks
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let cssWidth = Math.max(1, Math.floor(canvas.clientWidth || 360))
    let cssHeight = Math.max(1, Math.floor(canvas.clientHeight || 360))

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      const nextW = Math.max(1, Math.floor(rect.width || canvas.clientWidth || 360))
      const nextH = Math.max(1, Math.floor(rect.height || canvas.clientHeight || 360))
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

      cssWidth = nextW
      cssHeight = nextH

      const targetW = Math.floor(nextW * dpr)
      const targetH = Math.floor(nextH * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      callbacksRef.current.onResize?.(cssWidth, cssHeight)
    }

    syncSize()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        syncSize()
        if (!active) {
          callbacksRef.current.render(ctx, cssWidth, cssHeight, 1, 0)
        }
      })
      ro.observe(canvas)
    }

    // Always draw at least one crisp frame even while idle/paused
    if (!active) {
      callbacksRef.current.render(ctx, cssWidth, cssHeight, 1, 0)
      return () => {
        ro?.disconnect()
      }
    }

    let rafId: number | null = null
    let lastTime = performance.now()
    let accumulator = 0
    let elapsedSec = 0
    let hidden = typeof document !== 'undefined' ? document.hidden : false

    const handleVisibility = () => {
      if (document.hidden) {
        hidden = true
        callbacksRef.current.onAutoPause?.()
      } else {
        hidden = false
        lastTime = performance.now()
        accumulator = 0
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    const tick = (now: number) => {
      if (!hidden) {
        const frameDt = Math.min(Math.max((now - lastTime) / 1000, 0), MAX_FRAME_DT)
        lastTime = now
        accumulator += frameDt

        let steps = 0
        while (accumulator >= FIXED_DT && steps < 5) {
          elapsedSec += FIXED_DT
          callbacksRef.current.update(FIXED_DT, elapsedSec)
          accumulator -= FIXED_DT
          steps += 1
        }

        const alpha = accumulator / FIXED_DT
        callbacksRef.current.render(ctx, cssWidth, cssHeight, alpha, elapsedSec)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      ro?.disconnect()
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [canvasRef, active])
}
