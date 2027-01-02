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
  floor      INT CHECK (floor BETWEEN 1 AND 30),
  nickname_changed_at TIMESTAMPTZ,
  dorm_changed_at     TIMESTAMPTZ,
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


CREATE TABLE pots (
  id             SERIAL PRIMARY KEY,
  owner_id       UUID NOT NULL REFERENCES users(id),
  category       VARCHAR(20) NOT NULL
                 CHECK (category IN ('single', 'daiso', 'delivery', 'laundry', 'etc')),
  title          VARCHAR(100) NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  dorm_id        INT NOT NULL REFERENCES dorms(id),
  scope          VARCHAR(10) NOT NULL CHECK (scope IN ('dorm', 'zone')),
  meet_place     VARCHAR(100),
  deadline       TIMESTAMPTZ NOT NULL,
  max_members    INT CHECK (max_members >= 2),
  status         VARCHAR(12) NOT NULL DEFAULT 'recruiting'
                 CHECK (status IN ('recruiting', 'waiting', 'ordering', 'shipping', 'ongoing', 'done', 'canceled')),
  waiting_since  TIMESTAMPTZ,
  account_bank   VARCHAR(30),
  account_number VARCHAR(40),
  account_holder VARCHAR(30),
  courier        VARCHAR(30),
  tracking_no    VARCHAR(40),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CHECK (category <> 'laundry' OR scope = 'dorm'),
  CHECK (category IN ('single', 'daiso') OR max_members IS NOT NULL)
);
CREATE INDEX idx_pots_dorm ON pots(dorm_id, status);
ALTER TABLE pots ENABLE ROW LEVEL SECURITY;


CREATE TABLE single_item_buys (
  pot_id         INT PRIMARY KEY REFERENCES pots(id) ON DELETE CASCADE,
  product_url    TEXT NOT NULL,
  item_price     INT NOT NULL CHECK (item_price > 0),
  shipping_fee   INT NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total_qty      INT NOT NULL CHECK (total_qty > 0),
  max_per_person INT CHECK (max_per_person > 0)
);
ALTER TABLE single_item_buys ENABLE ROW LEVEL SECURITY;

CREATE TABLE pot_members (
  id             SERIAL PRIMARY KEY,
  pot_id         INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  user_id        UUID NOT NULL REFERENCES users(id),
  quantity       INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  status         VARCHAR(12) NOT NULL
                 CHECK (status IN ('holding', 'paid', 'requested', 'confirmed', 'rejected', 'left')),
  held_until     TIMESTAMPTZ,
  depositor_name VARCHAR(30),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (pot_id, user_id),
  CHECK (status <> 'paid' OR depositor_name IS NOT NULL)
);
ALTER TABLE pot_members ENABLE ROW LEVEL SECURITY;

ALTER TABLE pots ADD COLUMN photo_paths TEXT[] NOT NULL DEFAULT '{}';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('pot-photos', 'pot-photos', true, 200000, ARRAY['image/jpeg']);

CREATE POLICY "pot photos: upload own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "pot photos: read own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "pot photos: delete own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);





