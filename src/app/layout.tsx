import type { Metadata, Viewport } from 'next'
import {
  Bricolage_Grotesque,
  Schibsted_Grotesk,
  JetBrains_Mono,
  Fredoka,
  Bungee,
  Orbitron,
  Chakra_Petch,
} from 'next/font/google'
import './globals.css'
import { getCurrentProfile, getLocale, resolveTheme } from '@/lib/auth-server'
import { OfflineBanner } from '@/components/ui/OfflineBanner'
import { AuthRecoveryListener } from '@/components/AuthRecoveryListener'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-base',
  display: 'swap',
})

const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans-base',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono-base',
  display: 'swap',
})

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sf-display',
  display: 'swap',
  preload: false,
})

const bungee = Bungee({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-sf-stamp',
  display: 'swap',
  preload: false,
})

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-sw-display',
  display: 'swap',
  preload: false,
})

const chakraPetch = Chakra_Petch({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sw-ui',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'Fandi Bank',
  description: 'El banco de los que no tienen banco... ni plata.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Fandi Bank',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0B0911',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [profile, locale] = await Promise.all([getCurrentProfile(), getLocale()])
  const theme = resolveTheme(profile?.active_theme)

  const fontVars = [
    bricolage.variable,
    schibsted.variable,
    jetbrainsMono.variable,
    fredoka.variable,
    bungee.variable,
    orbitron.variable,
    chakraPetch.variable,
  ].join(' ')

  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${fontVars} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--fg-primary)] relative overflow-x-hidden" suppressHydrationWarning>
        <AuthRecoveryListener />
        {/* Lightweight, GPU-safe theme backdrop (zero animated heavy blur blobs) */}
        <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden bg-[var(--bg-canvas)]" aria-hidden="true">
          {theme === 'star_wars' && (
            <>
              <img
                src="/sw_bg.jpg"
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(5,8,17,0.72) 0%, rgba(5,8,17,0.58) 45%, rgba(5,8,17,0.92) 100%)',
                }}
              />
            </>
          )}

          {theme === 'smiling_friends' && (
            <>
              <img
                src="/sf_bg.jpg"
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-center opacity-22"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(21,17,8,0.82) 0%, rgba(21,17,8,0.75) 50%, rgba(21,17,8,0.94) 100%)',
                }}
              />
            </>
          )}

          {theme === 'normal' && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(110% 60% at 50% 0%, rgba(139,92,246,0.12) 0%, rgba(11,9,17,0) 65%)',
              }}
            />
          )}
        </div>

        <OfflineBanner lang={locale} />

        <div className="relative z-0 flex-1 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}
