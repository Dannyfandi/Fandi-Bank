-- ============================================================================
-- Fandi Bank v2 — Additive Migration (100% Non-Destructive)
-- Zero edits to existing tables or columns. Safe to run on live production DB.
-- The application gracefully falls back even before this script is executed.
-- ============================================================================

-- 1. Server-side sliding-window ledger for the 50 Fandi Coins/minute cap
CREATE TABLE IF NOT EXISTS public.coin_earn_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coin_earn_logs_user_created
  ON public.coin_earn_logs (user_id, created_at DESC);

ALTER TABLE public.coin_earn_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'coin_earn_logs' AND policyname = 'Users read own coin logs'
  ) THEN
    CREATE POLICY "Users read own coin logs" ON public.coin_earn_logs
      FOR SELECT USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'coin_earn_logs' AND policyname = 'Users insert own coin logs'
  ) THEN
    CREATE POLICY "Users insert own coin logs" ON public.coin_earn_logs
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 2. Clean structured metadata for user-suggested events (avoids stuffing text into events.location)
CREATE TABLE IF NOT EXISTS public.event_suggestions_meta (
  event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  estimated_price integer NOT NULL DEFAULT 0,
  date_end date,
  time_slots text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_suggestions_meta ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'event_suggestions_meta' AND policyname = 'Authenticated read event meta'
  ) THEN
    CREATE POLICY "Authenticated read event meta" ON public.event_suggestions_meta
      FOR SELECT USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'event_suggestions_meta' AND policyname = 'Users insert own event meta'
  ) THEN
    CREATE POLICY "Users insert own event meta" ON public.event_suggestions_meta
      FOR INSERT WITH CHECK (auth.uid() = created_by);
  END IF;
END $$;
