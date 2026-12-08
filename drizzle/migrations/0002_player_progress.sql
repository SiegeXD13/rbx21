CREATE TABLE IF NOT EXISTS public.player_progress (
  user_id text PRIMARY KEY,
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  trophies integer NOT NULL DEFAULT 0 CHECK (trophies >= 0),
  chips integer NOT NULL DEFAULT 500 CHECK (chips >= 0),
  lives integer NOT NULL DEFAULT 3 CHECK (lives >= 0),
  completed text[] NOT NULL DEFAULT '{}',
  city_index integer NOT NULL DEFAULT 0 CHECK (city_index BETWEEN 0 AND 5),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.player_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.player_progress FROM anon, authenticated;
GRANT ALL ON public.player_progress TO service_role;
