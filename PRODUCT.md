# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Friends & Members (Mobile-first iOS & Android PWA / Web):** Close-knit group of friends in Bogotá, Colombia who track shared expenses, casual loans, presale concert tickets, hangouts, house visits, and Fandi Coins rewards from their phones.
- **Bank Administrator (Mobile & Desktop):** Single operator managing member balances, FIFO payment allocations, debt receipts, loan/ticket/visit/prize approvals, official events, live support chat, suggestions, and unlockable theme sandboxes.

## Product Purpose

Fandi Bank is a private social banking hub and hangout organizer among friends. It gives members transparent visibility into what they owe in Colombian Pesos (COP), their Fandi Score, upcoming plans, and redeemable rewards — while giving the admin fast, auditable tools to log notes, apply payments, manage events, and keep everyone accountable with humor.

## Positioning

A private friend-group ledger in Bogotá that pairs real COP debt/loan accounting (with FIFO payment allocation, 0.051%/day simple loan interest, presale ticket splitting, and 48h cancellation penalties) with social hangouts, a local Bogotá rewards catalog, Happy Shop (1 Fandi Coin = $1 COP), and full visual theme worlds earned through mini-games.

## Operating Context

- **Currency & Locale:** Colombian Pesos (COP), Bogotá timezone (`-05:00`), bilingual Spanish (default) and English.
- **Quick Settlement:** Members settle balances via Nequi (`dannyfandi.3@gmail.com`).
- **Live Production Database:** Active Supabase PostgreSQL database with 14 production tables (`profiles`, `debts`, `payments`, `payment_allocations`, `ticket_requests`, `visit_requests`, `loan_requests`, `events`, `event_invitations`, `messages`, `friendships`, `friend_messages`, `user_suggestions`, `prize_requests`).
- **Deployment Target:** Next.js 16 + React 19 + Tailwind CSS v4 on Vercel with Supabase Auth & Storage.

## Capabilities and Constraints

- **Database Immutability Constraint:** Existing 14 Supabase tables and columns MUST NOT be edited, renamed, or dropped. New persistence may only be strictly additive (`CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`) with seamless fallback if optional migrations have not been executed yet.
- **Business Rules (Preserved):**
  - Cash loans up to $500,000 COP with simple 0.051%/day interest on original principal.
  - Presale tickets repaid at presale price + 50% of the difference vs. current public price.
  - Canceling a confirmed event RSVP or house visit within 48 hours incurs an automatic $2,000 COP debt penalty.
  - Happy Shop 1:1 pricing (1 Fandi Coin = $1 COP): Small Joint (1×3,000 / 2×5,000), Big Joint (1×6,000 / 2×10,000), payable via Coins or Loan.
  - Bogotá Rewards Catalog exact items & prices: Oreo (2,300), Gomas (3,500), Media Marlboro Rojo (7,000), Media Lucky Sandía (7,000), Helado C&W 800ml (32,900), Helado C&W 1.5L (44,900), Bacardí Mojito 750ml (56,000), Bacardí Zombie 750ml (59,400).
  - Mini-games earn rate capped server-side at 50 Fandi Coins/minute; unlocking all 6 characters in a world unlocks its global theme and grants a 100% coin refund + 200 bonus coins.
  - Only confirmed friends may be invited to user-suggested events.
  - User dashboard debts accordion defaults to closed on initial load.
  - Admin receipt groups display `# Total Debts` per user.
- **Two-Phase Delivery:** Phase 1 covers App Core, Multi-Route Architecture, 3 Complete Theme Worlds, and Admin Suite. Phase 2 covers dedicated arcade engine rewrites of all 10 mini-games.

## Brand Commitments

- **Name & Tagline:** Fandi Bank — *"El banco de los que no tienen banco... ni plata."*
- **Playful Yet Crisp Voice:** Irreverent local humor in Terms & Conditions and game worlds, paired with calm, unmistakable clarity on money, dates, and destructive actions.
- **Brand Assets (`public/`):** `/logo.png`, `/sf_logo.png`, `/sw_logo.png`, `/sf_bg.jpg`, `/sw_bg.jpg`, `/characters/*`, `/star-wars/*`.

## Evidence on Hand

- Live Supabase schema and production data for all 14 core tables.
- Verified Bogotá reward pricing and Happy Shop 1:1 conversion.
- Real theme logos, backgrounds, and character assets in `public/`.
- No fabricated metrics, testimonials, or third-party integrations.

## Product Principles

1. **Numbers First, Noise Last:** Balances, debt status, and pending approvals are immediately legible without scrolling past unrelated modules.
2. **One Domain Per Route:** Separate Money, Events, Shop, Games, Support, and Admin operations into focused routes so every screen loads fast and stays uncluttered.
3. **Earned Immersion Without Sacrificing Usability:** Unlockable worlds (`Smiling Friends` and `Star Wars`) transform the full app atmosphere while maintaining contrast, alignment, and smooth mobile performance.
4. **Zero-Friction Mobile Ergonomics:** Thumb-friendly bottom navigation, ≥48px touch targets, bottom sheets for quick actions, and explicit confirmation before irreversible actions.
5. **Additive Safety Over Destructive Migrations:** Every backend enhancement degrades gracefully on the live database.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 text, ≥3:1 UI) across all 3 theme worlds.
- Pinch-to-zoom enabled (never `user-scalable=no`).
- `prefers-reduced-motion` respected on animations, stop-motion micro-interactions, and number transitions.
- Keyboard-accessible sheets/dialogs (`Escape` close, visible `:focus-visible` ring) and `tabular-nums` on all monetary figures.
