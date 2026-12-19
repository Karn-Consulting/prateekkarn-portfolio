create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Emails allowed to become dashboard admins. No policies: only backend code can read or change it.
create table public.dashboard_owners (
  email text primary key check (email = lower(email))
);
grant all on public.dashboard_owners to service_role;
alter table public.dashboard_owners enable row level security;
insert into public.dashboard_owners (email) values ('prateekkarn5@gmail.com');

create or replace function public.grant_dashboard_owner_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.dashboard_owners o where o.email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_dashboard_owner_role() from public, anon, authenticated;

create trigger grant_dashboard_owner_role_on_auth_user
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.grant_dashboard_owner_role();

-- Admin-only read access to visits (writes stay with the logging service).
grant select on public.visits to authenticated;
create policy "Admins can read visits" on public.visits
  for select to authenticated using (public.has_role((select auth.uid()), 'admin'));

create table public.weekly_visit_summaries (
  week_start date primary key,
  summary jsonb not null,
  stats jsonb not null,
  model text not null,
  generated_at timestamptz not null default now()
);
grant select, insert, update on public.weekly_visit_summaries to authenticated;
grant all on public.weekly_visit_summaries to service_role;
alter table public.weekly_visit_summaries enable row level security;
create policy "Admins can read weekly summaries" on public.weekly_visit_summaries
  for select to authenticated using (public.has_role((select auth.uid()), 'admin'));
create policy "Admins can create weekly summaries" on public.weekly_visit_summaries
  for insert to authenticated with check (public.has_role((select auth.uid()), 'admin'));
create policy "Admins can refresh weekly summaries" on public.weekly_visit_summaries
  for update to authenticated
  using (public.has_role((select auth.uid()), 'admin'))
  with check (public.has_role((select auth.uid()), 'admin'));

-- Aggregates one Monday-to-Sunday week (India dates). Runs with the caller's access,
-- so only admins get numbers; nobody gets individual addresses.
create or replace function public.weekly_visit_stats(_week date)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
with b as (select date_trunc('week', _week::timestamp)::date as ws),
w as (
  select
    v.visit_date, v.ip_address, v.page_path, v.traffic_type,
    coalesce(nullif(concat_ws(', ', nullif(v.city, ''), nullif(v.country, '')), ''), 'Unknown location') as location,
    case
      when coalesce(h.host, '') = '' then 'Direct or unknown'
      when h.host like 'prateekkarn.%' or h.host like '%.lovable.app' then 'Within the site'
      else h.host
    end as source
  from public.visits v
  cross join b
  left join lateral (
    select regexp_replace(substring(lower(v.referrer) from '^[a-z]+://([^/?#:]+)'), '^www\.', '') as host
  ) h on true
  where v.visit_date between b.ws and b.ws + 6
)
select jsonb_build_object(
  'week_start', b.ws,
  'week_end', b.ws + 6,
  'totals', (
    select jsonb_build_object(
      'page_views', count(*),
      'human_page_views', count(*) filter (where traffic_type = 'human'),
      'human_visitors', count(distinct ip_address) filter (where traffic_type = 'human'),
      'automated_page_views', count(*) filter (where traffic_type = 'datacenter'),
      'vpn_page_views', count(*) filter (where traffic_type = 'vpn'),
      'unknown_page_views', count(*) filter (where traffic_type not in ('human', 'datacenter', 'vpn'))
    ) from w
  ),
  'daily', (
    select jsonb_agg(jsonb_build_object(
      'date', d::date,
      'human', (select count(*) from w where visit_date = d::date and traffic_type = 'human'),
      'automated', (select count(*) from w where visit_date = d::date and traffic_type = 'datacenter'),
      'other', (select count(*) from w where visit_date = d::date and traffic_type not in ('human', 'datacenter'))
    ) order by d)
    from generate_series(b.ws::timestamp, (b.ws + 6)::timestamp, interval '1 day') d
  ),
  'human_locations', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.page_views desc, t.label), '[]'::jsonb) from (
      select location as label, count(*) as page_views, count(distinct ip_address) as visitors
      from w where traffic_type = 'human' group by 1 order by 2 desc, 1 limit 10
    ) t
  ),
  'human_sources', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.page_views desc, t.label), '[]'::jsonb) from (
      select source as label, count(*) as page_views, count(distinct ip_address) as visitors
      from w where traffic_type = 'human' group by 1 order by 2 desc, 1 limit 10
    ) t
  ),
  'human_pages', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.page_views desc, t.label), '[]'::jsonb) from (
      select page_path as label, count(*) as page_views, count(distinct ip_address) as visitors
      from w where traffic_type = 'human' group by 1 order by 2 desc, 1 limit 10
    ) t
  ),
  'automated_locations', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.page_views desc, t.label), '[]'::jsonb) from (
      select location as label, count(*) as page_views, count(distinct ip_address) as visitors
      from w where traffic_type = 'datacenter' group by 1 order by 2 desc, 1 limit 5
    ) t
  )
)
from b
$$;
revoke execute on function public.weekly_visit_stats(date) from public, anon;
grant execute on function public.weekly_visit_stats(date) to authenticated, service_role;