-- Raiz · Etapa 8: Google Agenda pelo link iCal (Google -> Raiz, só leitura)
-- O link secreto fica em calendar_feeds, sem nenhuma permissão de leitura pelo app:
-- o app só grava, remove e consulta o status por funções do banco.
-- A função sync-calendar (service role) lê o link, baixa os eventos e grava em calendar_events.

-- 1) Link da agenda (um por pessoa)
create table if not exists public.calendar_feeds (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ics_url text not null,
  last_sync timestamptz,
  last_error text,
  event_count int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.calendar_feeds enable row level security;
-- sem políticas: ninguém lê ou grava direto pelo app
revoke all on public.calendar_feeds from anon, authenticated;

-- 2) Eventos copiados da agenda
create table if not exists public.calendar_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  uid text not null,
  title text not null,
  location text,
  all_day boolean not null default false,
  starts_at timestamptz,          -- eventos com horário
  ends_at timestamptz,
  day_start date,                 -- eventos de dia inteiro
  day_end date                    -- exclusivo (como no iCal)
);
create index if not exists calendar_events_user_start on public.calendar_events (user_id, starts_at);
create index if not exists calendar_events_user_day on public.calendar_events (user_id, day_start);
alter table public.calendar_events enable row level security;
drop policy if exists "calendar_events_select_own" on public.calendar_events;
create policy "calendar_events_select_own" on public.calendar_events
  for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.calendar_events from anon, authenticated;

-- 3) Funções usadas pelo app
create or replace function public.raiz_calendar_set(p_url text)
returns void language plpgsql security definer set search_path = public as $$
declare v_url text := btrim(coalesce(p_url, ''));
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if v_url !~* '^https://[^\s]+$' or length(v_url) > 2000 then
    raise exception 'link inválido';
  end if;
  insert into calendar_feeds (user_id, ics_url) values (auth.uid(), v_url)
  on conflict (user_id) do update set ics_url = excluded.ics_url, last_sync = null, last_error = null, event_count = 0;
  delete from calendar_events where user_id = auth.uid();
end $$;

create or replace function public.raiz_calendar_remove()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  delete from calendar_feeds where user_id = auth.uid();
  delete from calendar_events where user_id = auth.uid();
end $$;

-- Só o status; o link nunca volta para o app
create or replace function public.raiz_calendar_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when f.user_id is null then jsonb_build_object('connected', false)
    else jsonb_build_object('connected', true, 'last_sync', f.last_sync, 'last_error', f.last_error, 'event_count', f.event_count) end
  from (select auth.uid() as uid) u left join calendar_feeds f on f.user_id = u.uid;
$$;

revoke execute on function public.raiz_calendar_set(text), public.raiz_calendar_remove(), public.raiz_calendar_status() from public, anon;
grant execute on function public.raiz_calendar_set(text), public.raiz_calendar_remove(), public.raiz_calendar_status() to authenticated;

-- 4) Agendamento: a cada 15 minutos o banco chama a função sync-calendar
--    (mesmo segredo do Vault usado pelos lembretes)
select cron.unschedule('raiz-sync-calendar') where exists (select 1 from cron.job where jobname = 'raiz-sync-calendar');
select cron.schedule('raiz-sync-calendar', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://hjpbvfcmhuhhpwvlhewv.supabase.co/functions/v1/sync-calendar',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'raiz_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);

-- ============================================================================
-- Ajuste (mesmo dia): o Google responde 429 aos downloads feitos pelas funções
-- (Edge Functions), mas aceita os feitos pelo banco (pg_net). Então o banco baixa
-- o arquivo e a função sync-calendar só lê a resposta, organiza e grava os eventos.
-- ============================================================================
alter table public.calendar_feeds add column if not exists pending_req bigint;
alter table public.calendar_feeds add column if not exists requested_at timestamptz;

-- Pede o download (uso interno)
create or replace function public.raiz_calendar_request_for(p_user uuid)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_req bigint;
begin
  update calendar_feeds set
    pending_req = net.http_get(
      url := ics_url,
      headers := jsonb_build_object('User-Agent', 'Mozilla/5.0 (compatible; RaizCalendarSync/1.0; +https://app-raiz.pages.dev)'),
      timeout_milliseconds := 20000),
    requested_at = now()
  where user_id = p_user
  returning pending_req into v_req;
  return v_req;
end $$;

-- Agendamento: pede o download de todas as agendas
create or replace function public.raiz_calendar_fetch_all()
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select user_id from calendar_feeds loop
    perform raiz_calendar_request_for(r.user_id); n := n + 1;
  end loop;
  return n;
end $$;

-- App: "Sincronizar agora" (no máximo uma vez a cada 20 segundos)
create or replace function public.raiz_calendar_request()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if exists (select 1 from calendar_feeds where user_id = auth.uid()
             and (requested_at is null or requested_at < now() - interval '20 seconds')) then
    perform raiz_calendar_request_for(auth.uid());
  end if;
end $$;

-- Função sync-calendar (service role): lê a resposta do download
create or replace function public.raiz_calendar_response(p_user uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_req bigint; r record;
begin
  select pending_req into v_req from calendar_feeds where user_id = p_user;
  if v_req is null then return jsonb_build_object('state', 'none'); end if;
  select status_code, content, error_msg, timed_out into r from net._http_response where id = v_req;
  if not found then return jsonb_build_object('state', 'pending'); end if;
  update calendar_feeds set pending_req = null where user_id = p_user and pending_req = v_req;
  return jsonb_build_object('state', 'done', 'status', r.status_code, 'content', r.content,
    'error', coalesce(r.error_msg, case when r.timed_out then 'timeout' end));
end $$;

-- Gravar o link já pede o primeiro download
create or replace function public.raiz_calendar_set(p_url text)
returns void language plpgsql security definer set search_path = public as $$
declare v_url text := btrim(coalesce(p_url, ''));
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if v_url !~* '^https://[^\s]+$' or length(v_url) > 2000 then
    raise exception 'link inválido';
  end if;
  insert into calendar_feeds (user_id, ics_url) values (auth.uid(), v_url)
  on conflict (user_id) do update set ics_url = excluded.ics_url, last_sync = null, last_error = null, event_count = 0, pending_req = null;
  delete from calendar_events where user_id = auth.uid();
  perform raiz_calendar_request_for(auth.uid());
end $$;

revoke execute on function public.raiz_calendar_request_for(uuid), public.raiz_calendar_fetch_all(),
  public.raiz_calendar_response(uuid) from public, anon, authenticated;
grant execute on function public.raiz_calendar_response(uuid) to service_role;
revoke execute on function public.raiz_calendar_request() from public, anon;
grant execute on function public.raiz_calendar_request() to authenticated;
revoke execute on function public.raiz_calendar_set(text) from public, anon;
grant execute on function public.raiz_calendar_set(text) to authenticated;

-- Agendamento em dois tempos: aos 0, 15, 30 e 45 minutos o banco baixa as agendas;
-- 2 minutos depois a função lê as respostas e grava os eventos.
select cron.unschedule('raiz-sync-calendar') where exists (select 1 from cron.job where jobname = 'raiz-sync-calendar');
select cron.unschedule('raiz-fetch-calendar') where exists (select 1 from cron.job where jobname = 'raiz-fetch-calendar');
select cron.schedule('raiz-fetch-calendar', '*/15 * * * *', $$ select public.raiz_calendar_fetch_all(); $$);
select cron.schedule('raiz-sync-calendar', '2-59/15 * * * *', $$
  select net.http_post(
    url := 'https://hjpbvfcmhuhhpwvlhewv.supabase.co/functions/v1/sync-calendar',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'raiz_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);
