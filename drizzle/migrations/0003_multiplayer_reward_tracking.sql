ALTER TABLE public.card_rooms
  ADD COLUMN IF NOT EXISTS host_user_id text,
  ADD COLUMN IF NOT EXISTS guest_user_id text;

CREATE TABLE IF NOT EXISTS public.multiplayer_match_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL,
  game_version integer NOT NULL,
  winner_user_id text NOT NULL,
  loser_user_id text NOT NULL,
  trophies_awarded integer NOT NULL DEFAULT 0 CHECK (trophies_awarded IN (0, 20)),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_code, game_version)
);
CREATE INDEX IF NOT EXISTS multiplayer_rewards_pair_recent_idx
  ON public.multiplayer_match_rewards (winner_user_id, loser_user_id, created_at DESC);
ALTER TABLE public.multiplayer_match_rewards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.multiplayer_match_rewards FROM anon, authenticated;
GRANT ALL ON public.multiplayer_match_rewards TO service_role;
