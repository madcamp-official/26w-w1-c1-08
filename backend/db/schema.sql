CREATE TABLE schools (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(60)  NOT NULL,
  email_domain VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE zones (
  id        SERIAL PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id),
  name      VARCHAR(40) NOT NULL
);

CREATE TABLE dorms (
  id      SERIAL PRIMARY KEY,
  zone_id INT NOT NULL REFERENCES zones(id),
  name    VARCHAR(60) NOT NULL
);

ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE dorms ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.users (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      VARCHAR(120) UNIQUE NOT NULL,
  nickname   VARCHAR(30)  UNIQUE NOT NULL,
  dorm_id    INT NOT NULL REFERENCES dorms(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.check_signup_domain(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_domain text := lower(split_part(event->'user'->>'email', '@', 2));
BEGIN
  IF EXISTS (SELECT 1 FROM public.schools WHERE email_domain = user_domain) THEN
    RETURN '{}'::jsonb;
  END IF;

  RETURN jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', '허용된 학교 메일만 가입할 수 있어요.'
  ));
END;
$$;

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.check_signup_domain TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.check_signup_domain FROM public, anon, authenticated;