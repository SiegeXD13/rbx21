CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (user_id uuid NOT NULL, role public.app_role NOT NULL, PRIMARY KEY(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
INSERT INTO public.user_roles(user_id,role) VALUES ('dc468345-4cae-4ec7-9c9f-d28806cdf39a','admin');
CREATE TABLE public.reward_codes (
 code_hash text PRIMARY KEY,
 credits integer NOT NULL DEFAULT 0 CHECK(credits BETWEEN 0 AND 1000000),
 lives integer NOT NULL DEFAULT 0 CHECK(lives BETWEEN 0 AND 1000000),
 trophies integer NOT NULL DEFAULT 0 CHECK(trophies BETWEEN 0 AND 1000000),
 xp integer NOT NULL DEFAULT 0 CHECK(xp BETWEEN 0 AND 1000000),
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 redeemed_by text,
 redeemed_at timestamptz,
 CHECK(credits+lives+trophies+xp>0)
);
GRANT ALL ON public.reward_codes TO service_role;
REVOKE ALL ON public.reward_codes FROM anon,authenticated;
ALTER TABLE public.reward_codes ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.redeem_reward_code(p_user_id text,p_code_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE reward public.reward_codes%ROWTYPE; progress public.player_progress%ROWTYPE;
BEGIN
 SELECT * INTO reward FROM public.reward_codes WHERE code_hash=p_code_hash FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_RECOVERY_CODE'; END IF;
 IF reward.redeemed_at IS NOT NULL THEN RAISE EXCEPTION 'CODE_ALREADY_REDEEMED'; END IF;
 INSERT INTO public.player_progress(user_id) VALUES(p_user_id) ON CONFLICT(user_id) DO NOTHING;
 UPDATE public.player_progress SET chips=chips+reward.credits,lives=lives+reward.lives,trophies=trophies+reward.trophies,xp=xp+reward.xp,updated_at=now() WHERE user_id=p_user_id RETURNING * INTO progress;
 UPDATE public.reward_codes SET redeemed_by=p_user_id,redeemed_at=now() WHERE code_hash=p_code_hash;
 RETURN jsonb_build_object('chips',progress.chips,'lives',progress.lives,'trophies',progress.trophies,'xp',progress.xp,'reward_chips',reward.credits,'reward_lives',reward.lives,'reward_trophies',reward.trophies,'reward_xp',reward.xp);
END; $$;
REVOKE EXECUTE ON FUNCTION public.redeem_reward_code(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_reward_code(text,text) TO service_role;