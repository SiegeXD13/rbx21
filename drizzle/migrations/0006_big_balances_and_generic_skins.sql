-- Reward codes: larger amount fields
ALTER TABLE public.reward_codes
  ADD COLUMN credits_amount bigint NOT NULL DEFAULT 0,
  ADD COLUMN lives_amount bigint NOT NULL DEFAULT 0,
  ADD COLUMN trophies_amount bigint NOT NULL DEFAULT 0,
  ADD COLUMN xp_amount bigint NOT NULL DEFAULT 0;
UPDATE public.reward_codes SET credits_amount = credits, lives_amount = lives, trophies_amount = trophies, xp_amount = xp;
ALTER TABLE public.reward_codes DROP CONSTRAINT IF EXISTS reward_codes_check;
ALTER TABLE public.reward_codes
  ADD CONSTRAINT reward_codes_credits_amount_check CHECK (credits_amount BETWEEN 0 AND 10000000000000),
  ADD CONSTRAINT reward_codes_lives_amount_check CHECK (lives_amount BETWEEN 0 AND 10000000000000),
  ADD CONSTRAINT reward_codes_trophies_amount_check CHECK (trophies_amount BETWEEN 0 AND 10000000000000),
  ADD CONSTRAINT reward_codes_xp_amount_check CHECK (xp_amount BETWEEN 0 AND 10000000000000);
COMMENT ON COLUMN public.reward_codes.credits IS 'DEPRECATED: replaced by credits_amount';
COMMENT ON COLUMN public.reward_codes.lives IS 'DEPRECATED: replaced by lives_amount';
COMMENT ON COLUMN public.reward_codes.trophies IS 'DEPRECATED: replaced by trophies_amount';
COMMENT ON COLUMN public.reward_codes.xp IS 'DEPRECATED: replaced by xp_amount';

CREATE OR REPLACE FUNCTION public.reward_codes_copy_legacy_amounts()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.credits_amount = 0 AND NEW.lives_amount = 0 AND NEW.trophies_amount = 0 AND NEW.xp_amount = 0 THEN
    NEW.credits_amount := NEW.credits; NEW.lives_amount := NEW.lives;
    NEW.trophies_amount := NEW.trophies; NEW.xp_amount := NEW.xp;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER reward_codes_copy_legacy_amounts BEFORE INSERT ON public.reward_codes
FOR EACH ROW EXECUTE FUNCTION public.reward_codes_copy_legacy_amounts();

-- Player balances: larger fields
ALTER TABLE public.player_progress
  ADD COLUMN xp_total bigint NOT NULL DEFAULT 0 CHECK (xp_total >= 0),
  ADD COLUMN trophies_total bigint NOT NULL DEFAULT 0 CHECK (trophies_total >= 0),
  ADD COLUMN chips_total bigint NOT NULL DEFAULT 500 CHECK (chips_total >= 0),
  ADD COLUMN lives_total bigint NOT NULL DEFAULT 3 CHECK (lives_total >= 0);
UPDATE public.player_progress SET xp_total = xp, trophies_total = trophies, chips_total = chips, lives_total = lives;
COMMENT ON COLUMN public.player_progress.xp IS 'DEPRECATED: replaced by xp_total';
COMMENT ON COLUMN public.player_progress.trophies IS 'DEPRECATED: replaced by trophies_total';
COMMENT ON COLUMN public.player_progress.chips IS 'DEPRECATED: replaced by chips_total';
COMMENT ON COLUMN public.player_progress.lives IS 'DEPRECATED: replaced by lives_total';

-- Keep old and new balance fields in sync while older app versions still write the old ones.
CREATE OR REPLACE FUNCTION public.player_progress_sync_balances()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE cap constant bigint := 2147483647;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.xp_total = 0 AND NEW.xp <> 0 THEN NEW.xp_total := NEW.xp; END IF;
    IF NEW.trophies_total = 0 AND NEW.trophies <> 0 THEN NEW.trophies_total := NEW.trophies; END IF;
    IF NEW.chips_total = 500 AND NEW.chips <> 500 THEN NEW.chips_total := NEW.chips; END IF;
    IF NEW.lives_total = 3 AND NEW.lives <> 3 THEN NEW.lives_total := NEW.lives; END IF;
  ELSE
    IF NEW.xp_total = OLD.xp_total AND NEW.xp IS DISTINCT FROM OLD.xp THEN NEW.xp_total := NEW.xp; END IF;
    IF NEW.trophies_total = OLD.trophies_total AND NEW.trophies IS DISTINCT FROM OLD.trophies THEN NEW.trophies_total := NEW.trophies; END IF;
    IF NEW.chips_total = OLD.chips_total AND NEW.chips IS DISTINCT FROM OLD.chips THEN NEW.chips_total := NEW.chips; END IF;
    IF NEW.lives_total = OLD.lives_total AND NEW.lives IS DISTINCT FROM OLD.lives THEN NEW.lives_total := NEW.lives; END IF;
  END IF;
  NEW.xp := least(NEW.xp_total, cap)::integer;
  NEW.trophies := least(NEW.trophies_total, cap)::integer;
  NEW.chips := least(NEW.chips_total, cap)::integer;
  NEW.lives := least(NEW.lives_total, cap)::integer;
  RETURN NEW;
END; $$;
CREATE TRIGGER player_progress_sync_balances BEFORE INSERT OR UPDATE ON public.player_progress
FOR EACH ROW EXECUTE FUNCTION public.player_progress_sync_balances();

-- Redeem using the larger fields
CREATE OR REPLACE FUNCTION public.redeem_reward_code(p_user_id text, p_code_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE reward public.reward_codes%ROWTYPE; progress public.player_progress%ROWTYPE;
BEGIN
  SELECT * INTO reward FROM public.reward_codes WHERE code_hash = p_code_hash FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_RECOVERY_CODE'; END IF;
  IF reward.redeemed_at IS NOT NULL THEN RAISE EXCEPTION 'CODE_ALREADY_REDEEMED'; END IF;
  INSERT INTO public.player_progress(user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.player_progress SET
    chips_total = chips_total + reward.credits_amount, lives_total = lives_total + reward.lives_amount,
    trophies_total = trophies_total + reward.trophies_amount, xp_total = xp_total + reward.xp_amount, updated_at = now()
  WHERE user_id = p_user_id RETURNING * INTO progress;
  UPDATE public.reward_codes SET redeemed_by = p_user_id, redeemed_at = now() WHERE code_hash = p_code_hash;
  RETURN jsonb_build_object('chips', progress.chips_total, 'lives', progress.lives_total, 'trophies', progress.trophies_total, 'xp', progress.xp_total,
    'reward_chips', reward.credits_amount, 'reward_lives', reward.lives_amount, 'reward_trophies', reward.trophies_amount, 'reward_xp', reward.xp_amount);
END; $function$;
REVOKE ALL ON FUNCTION public.redeem_reward_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_reward_code(text, text) TO service_role;

-- Skins: the server code owns the catalog and prices
CREATE OR REPLACE FUNCTION public.buy_card_skin(p_user_id text, p_skin_id text, p_price bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE current_owned text[]; new_trophies bigint;
BEGIN
  IF p_skin_id !~ '^[a-z0-9-]{1,40}$' OR p_skin_id = 'classic' OR p_price IS NULL OR p_price < 0 THEN
    RAISE EXCEPTION 'INVALID_SKIN_OR_PRICE';
  END IF;
  INSERT INTO public.player_progress (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.player_card_skins (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT owned_skins INTO current_owned FROM public.player_card_skins WHERE user_id = p_user_id FOR UPDATE;
  IF p_skin_id = ANY(current_owned) THEN
    SELECT trophies_total INTO new_trophies FROM public.player_progress WHERE user_id = p_user_id;
    RETURN jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', true);
  END IF;
  UPDATE public.player_progress SET trophies_total = trophies_total - p_price, updated_at = now()
  WHERE user_id = p_user_id AND trophies_total >= p_price RETURNING trophies_total INTO new_trophies;
  IF new_trophies IS NULL THEN RAISE EXCEPTION 'NOT_ENOUGH_TROPHIES'; END IF;
  current_owned := array_append(current_owned, p_skin_id);
  UPDATE public.player_card_skins SET owned_skins = current_owned, updated_at = now() WHERE user_id = p_user_id;
  RETURN jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', false);
END; $function$;
REVOKE ALL ON FUNCTION public.buy_card_skin(text, text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.buy_card_skin(text, text, bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.wear_card_skin(p_user_id text, p_skin_id text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE equipped text;
BEGIN
  IF p_skin_id !~ '^[a-z0-9-]{1,40}$' THEN RAISE EXCEPTION 'INVALID_SKIN'; END IF;
  INSERT INTO public.player_card_skins (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.player_card_skins SET equipped_skin = p_skin_id, updated_at = now()
  WHERE user_id = p_user_id AND p_skin_id = ANY(owned_skins) RETURNING equipped_skin INTO equipped;
  IF equipped IS NULL THEN RAISE EXCEPTION 'SKIN_NOT_OWNED'; END IF;
  RETURN equipped;
END; $function$;
REVOKE ALL ON FUNCTION public.wear_card_skin(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wear_card_skin(text, text) TO service_role;

COMMENT ON FUNCTION public.purchase_player_card_skin(text, text, integer) IS 'DEPRECATED: replaced by buy_card_skin';
COMMENT ON FUNCTION public.equip_player_card_skin(text, text) IS 'DEPRECATED: replaced by wear_card_skin';