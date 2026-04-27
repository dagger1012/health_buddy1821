ALTER TABLE public.consultations
ADD COLUMN IF NOT EXISTS emergency_assistance JSONB;