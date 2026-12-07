CREATE TABLE public.card_rooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code text NOT NULL UNIQUE,
 host_hash text NOT NULL,
 guest_hash text,
 state jsonb NOT NULL,
 version integer NOT NULL DEFAULT 0,
 status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'closed')),
 creator_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours')
);
GRANT ALL ON public.card_rooms TO service_role;
ALTER TABLE public.card_rooms ENABLE ROW LEVEL SECURITY;
CREATE INDEX card_rooms_creator_created_idx ON public.card_rooms (creator_hash, created_at DESC);
CREATE INDEX card_rooms_expiry_idx ON public.card_rooms (expires_at);
COMMENT ON TABLE public.card_rooms IS 'Guest-seat server access only. No browser access; server validates hashed HttpOnly seat cookie and returns masked hands.';