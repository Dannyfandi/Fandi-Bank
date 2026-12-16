'use client'

import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { getDictionary, type Locale } from '@/lib/i18n'

export function OfflineBanner({ lang }: { lang: Locale }) {
  const [isOffline, setIsOffline] = useState(false)
  const t = getDictionary(lang)

  useEffect(() => {
    const syncStatus = () => setIsOffline(!navigator.onLine)
    syncStatus()
    window.addEventListener('online', syncStatus)
    window.addEventListener('offline', syncStatus)
    return () => {
      window.removeEventListener('online', syncStatus)
      window.removeEventListener('offline', syncStatus)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 w-full bg-[var(--status-warning)] text-[#151108] px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 safe-area-top"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {t.common.offlineTitle} — {t.common.offlineDesc}
      </span>
    </div>
  )
}
