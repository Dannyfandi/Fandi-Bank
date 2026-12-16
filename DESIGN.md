# Fandi Bank — Design System (`DESIGN.md`)

## Visual Direction

Fandi Bank uses a **3-World Semantic Token System** controlled via `html[data-theme]` in [`src/app/globals.css`](src/app/globals.css). Components consume semantic CSS variables exclusively — never raw hex values or neon glassmorphism hacks.

### World 1: Fandi Editorial (`data-theme="normal"`)
- **Character:** Fintech Editorial Dark with Brand Purple dominant — calm, matte obsidian surfaces, sharp hairline borders, crisp tabular typography, and high-contrast monetary figures.
- **Palette:**
  - Canvas: `#0B0911` · Surface: `#14111E` · Elevated: `#1C172A` · Subtle: `#241E35` · Input: `#100D18`
  - Borders: Default `#2D2542` · Strong `#463968` · Accent `#8B5CF6`
  - Text: Primary `#F5F3FA` · Secondary `#C9C1DA` · Muted `#9B91B0` · On-Accent `#0B0911`
  - Brand Accent: `#8B5CF6` (Bright `#A78BFA`)
  - Semantic Status: Success `#34D399` · Warning `#FBBF24` · Danger `#FB7185` · Info `#60A5FA`
- **Typography (`next/font/google`):**
  - Display: `Bricolage Grotesque` (500–800)
  - UI Body: `Schibsted Grotesk` (400–800)
  - Mono / Tabular: `JetBrains Mono` (400–700)

### World 2: Smiling Friends Labs (`data-theme="smiling_friends"`)
- **Character:** Full mixed-media cartoon takeover — warm charcoal/amber surfaces, bolder 2px borders, yellow accent (`#FACC15`), `/sf_logo.png`, `/sf_bg.jpg` with clean dark scrim, and GPU-only `steps(4)` stop-motion micro-interactions (`.sf-interactive`, `.sf-badge-motion`).
- **Typography:** `Fredoka` (display & UI) + `Bungee` (`.theme-stamp`), loaded lazily (`preload: false`).

### World 3: Star Wars: Galactic Edition (`data-theme="star_wars"`)
- **Character:** Tactical Galactic Holo-HUD — deep space `#050811` canvas, Kyber Cyan (`#22D3EE`) & Sith Crimson (`#FB3767`) accents, crisp 12px/10px angular radii, `/sw_logo.png`, Death Star backdrop `/sw_bg.jpg` with dark scrim, lightsaber `.theme-divider`, HUD `.ledger-hero` gradient corners, and WebAudio SFX via `starWarsAudio`.
- **Typography:** `Orbitron` (display) + `Chakra Petch` (UI), loaded lazily (`preload: false`).

## Craft Floor & Anti-Slop Invariants

1. **Zero Neon Glassmorphism / Blur Blobs:** No `backdrop-blur-[60px]` cards or animated full-screen blur orbs. Subtle `backdrop-blur-md` is reserved strictly for fixed sticky bars and modal scrims.
2. **Zero Nested Cards:** Lists inside a `.surface-card` use `divide-y divide-[var(--border-default)]` rather than card-inside-card boxes.
3. **Zero Emoji UI Icons:** Every UI icon is a Lucide SVG component; emojis are never used for buttons, nav tabs, or badges.
4. **Zero Gradient Text & Zero Eyebrow Kickers:** Headings use solid high-contrast `var(--fg-primary)` with crisp display weights.
5. **Single-Elevation Discipline:** Cards declare elevation once via `.surface-card` (1px/2px border) or `.surface-elevated` (hero/modal anchor).
6. **Zero One-Sided Colored Stripes:** No `border-l-4` accents on rounded cards.
7. **Tabular Financial Numerals:** Every COP amount, coin counter, score, and date counter applies `.tabular-nums`.

## Component Primitives

- **Surfaces:** `.surface-card`, `.surface-elevated`, `.ledger-hero`, `.theme-divider`, `.list-virtualized` (`content-visibility: auto`).
- **Controls:** `.input-field`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.touch-feedback`.
- **Modals & Overlays:**
  - [`src/components/ui/Sheet.tsx`](src/components/ui/Sheet.tsx): Portal-mounted responsive Bottom Sheet (mobile) / Centered Dialog (desktop) with grab handle, safe-area padding, body scroll lock, and `Escape` dismissal.
  - [`src/components/ui/ConfirmDialog.tsx`](src/components/ui/ConfirmDialog.tsx): Explicit confirmation guard for irreversible actions (48h RSVP/visit cancellations, debt deletion, payment reversal, theme resets, catalog redemptions).
  - [`src/components/ui/ThemeGalleryModal.tsx`](src/components/ui/ThemeGalleryModal.tsx): Central visual theme picker showing live palette swatches, lock requirements, and one-click theme application.
  - [`src/components/ui/OfflineBanner.tsx`](src/components/ui/OfflineBanner.tsx): Safe-area offline status indicator.

## Information & Navigation Architecture

### User Shell (`src/components/shell/UserShell.tsx`)
- **Desktop (`md+`):** 256px left Side Rail with Brand Logo, Fandi Score, primary `Acciones` CTA, 4 primary routes (`/dashboard`, `/events`, `/games`, `/shop`), 4 secondary routes (`/messages`, `/friends`, `/faq`, `/suggest`), Language toggle, Theme Gallery trigger, Admin link (for admins), and Account drawer.
- **Mobile (`<md`):** Compact sticky top bar (logo + score + direct `/messages` Support link + Avatar Account Sheet) and symmetrical 5-column bottom bar (`Inicio`, `Eventos`, central `Acciones` circular CTA opening `next/dynamic` lazy form sheets, `Juegos`, `Tienda`). Zero floating side bubbles.

### Admin Shell (`src/components/shell/AdminShell.tsx`)
- **Desktop (`md+`):** 256px left Side Rail with Brand Logo, `Admin HQ` badge, primary `Operar` CTA, 4 dedicated routes (`/admin`, `/admin/ledger`, `/admin/events`, `/admin/inbox`), Language toggle, Theme Gallery trigger, `Vista Usuario` switcher, and Account drawer.
- **Mobile (`<md`):** Compact sticky top bar (`Admin HQ`, `Usuario` link, Theme button, Avatar) + symmetrical 5-column bottom bar (`Resumen`, `Cuentas`, central `Operar` CTA opening lazy AI Parser / Add Debt / Log Payment / Modify Score / Create Event sheets, `Eventos`, `Bandeja`).
- **Full-Bleed Exception:** `/admin/sandbox/*` bypasses shell chrome to run immersive full-screen sandbox testing.
