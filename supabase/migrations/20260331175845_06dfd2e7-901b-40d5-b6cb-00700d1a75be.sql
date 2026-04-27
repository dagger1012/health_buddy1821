CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'consultation_severity'
      AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.consultation_severity AS ENUM ('mild', 'moderate', 'severe');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
  complaints TEXT[] NOT NULL DEFAULT '{}',
  duration TEXT NOT NULL DEFAULT 'Not specified',
  severity public.consultation_severity NOT NULL,
  recommendations TEXT[] NOT NULL DEFAULT '{}',
  suggested_specialists TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  heart_rate_latest INTEGER,
  heart_rate_avg INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vitals_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  bpm INTEGER NOT NULL CHECK (bpm >= 30 AND bpm <= 250),
  source TEXT NOT NULL DEFAULT 'manual',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consultations_user_created_at
  ON public.consultations (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_vitals_samples_user_recorded_at
  ON public.vitals_samples (user_id, recorded_at DESC);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitals_samples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own profile" ON public.profiles;
CREATE POLICY "Users can create own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own consultations" ON public.consultations;
CREATE POLICY "Users can view own consultations"
ON public.consultations
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own consultations" ON public.consultations;
CREATE POLICY "Users can create own consultations"
ON public.consultations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own consultations" ON public.consultations;
CREATE POLICY "Users can update own consultations"
ON public.consultations
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own consultations" ON public.consultations;
CREATE POLICY "Users can delete own consultations"
ON public.consultations
FOR DELETE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own vitals" ON public.vitals_samples;
CREATE POLICY "Users can view own vitals"
ON public.vitals_samples
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own vitals" ON public.vitals_samples;
CREATE POLICY "Users can create own vitals"
ON public.vitals_samples
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own vitals" ON public.vitals_samples;
CREATE POLICY "Users can update own vitals"
ON public.vitals_samples
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own vitals" ON public.vitals_samples;
CREATE POLICY "Users can delete own vitals"
ON public.vitals_samples
FOR DELETE
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_profiles_updated_at();