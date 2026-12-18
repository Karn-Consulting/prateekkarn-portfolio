alter table public.visits add column if not exists traffic_type text not null default 'unknown';

comment on column public.visits.traffic_type is 'Analytics hint only: human | datacenter | vpn | bot | unknown. Never used for access control.';