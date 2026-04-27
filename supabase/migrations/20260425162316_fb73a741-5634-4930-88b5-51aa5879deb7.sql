
-- Make user_id nullable so anonymous device-scoped records can be stored
ALTER TABLE public.consultations ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.vitals_samples ALTER COLUMN user_id DROP NOT NULL;

-- Add device_id columns for anonymous scoping
ALTER TABLE public.consultations ADD COLUMN IF NOT EXISTS device_id text;
ALTER TABLE public.vitals_samples ADD COLUMN IF NOT EXISTS device_id text;

-- Drop old auth-based policies on consultations
DROP POLICY IF EXISTS "Users can view own consultations" ON public.consultations;
DROP POLICY IF EXISTS "Users can create own consultations" ON public.consultations;
DROP POLICY IF EXISTS "Users can update own consultations" ON public.consultations;
DROP POLICY IF EXISTS "Users can delete own consultations" ON public.consultations;

-- Public access policies for consultations (no-auth app)
CREATE POLICY "Public can view consultations" ON public.consultations FOR SELECT USING (true);
CREATE POLICY "Public can insert consultations" ON public.consultations FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update consultations" ON public.consultations FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Public can delete consultations" ON public.consultations FOR DELETE USING (true);

-- Drop old auth-based policies on vitals_samples
DROP POLICY IF EXISTS "Users can view own vitals" ON public.vitals_samples;
DROP POLICY IF EXISTS "Users can create own vitals" ON public.vitals_samples;
DROP POLICY IF EXISTS "Users can update own vitals" ON public.vitals_samples;
DROP POLICY IF EXISTS "Users can delete own vitals" ON public.vitals_samples;

-- Public access policies for vitals_samples
CREATE POLICY "Public can view vitals" ON public.vitals_samples FOR SELECT USING (true);
CREATE POLICY "Public can insert vitals" ON public.vitals_samples FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update vitals" ON public.vitals_samples FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Public can delete vitals" ON public.vitals_samples FOR DELETE USING (true);
