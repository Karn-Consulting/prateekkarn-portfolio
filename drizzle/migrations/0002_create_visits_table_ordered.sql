CREATE TABLE public.visits (
  visit_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date),
  city text,
  country text,
  ip_address text,
  page_path text,
  referrer text,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  id uuid PRIMARY KEY DEFAULT gen_random_uuid()
);

GRANT ALL ON public.visits TO service_role;

ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;

CREATE INDEX visits_created_at_idx ON public.visits (created_at DESC);
CREATE INDEX visits_visit_date_idx ON public.visits (visit_date DESC);

INSERT INTO public.visits (
  visit_date, city, country, ip_address, page_path, referrer, user_agent, created_at, id
)
SELECT
  visit_date, city, country, ip_address, page_path, referrer, user_agent, created_at, id
FROM public.visitor_logs;

COMMENT ON TABLE public.visitor_logs IS 'DEPRECATED: replaced by visits';