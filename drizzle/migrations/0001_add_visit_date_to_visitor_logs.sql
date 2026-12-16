ALTER TABLE public.visitor_logs
  ADD COLUMN IF NOT EXISTS visit_date date DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date);

UPDATE public.visitor_logs
SET visit_date = (created_at AT TIME ZONE 'Asia/Kolkata')::date
WHERE visit_date IS NULL;

ALTER TABLE public.visitor_logs
  ALTER COLUMN visit_date SET NOT NULL;

CREATE INDEX IF NOT EXISTS visitor_logs_visit_date_idx ON public.visitor_logs (visit_date DESC);