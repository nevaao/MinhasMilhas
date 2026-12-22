-- Avisos de promoções de pontos para as contas do usuário. Execute no SQL Editor do Supabase.
alter table public.profiles add column if not exists notify_points boolean not null default true;

-- A função promo-watch (service_role) lê as contas e a preferência.
grant select on public.accounts, public.profiles to service_role;
