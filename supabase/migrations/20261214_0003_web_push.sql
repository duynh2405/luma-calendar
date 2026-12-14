-- Web Push: reminders that arrive while the web app is closed (iPhone home-screen app, desktop browsers).
-- The app uploads its next planned reminders; every minute pg_cron asks the `push` Edge Function to send the due ones.
-- No key is written here: the function creates the signing key and the scheduler secret on its first call.
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to run again.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- One row. Not reachable through the API (schema not exposed).
create table if not exists private.push_config (
  id            boolean primary key default true check (id),
  function_url  text not null,
  public_key    text not null,
  private_jwk   jsonb not null,
  cron_secret   text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at    timestamptz not null default now()
);

create table if not exists private.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on private.push_subscriptions (user_id);

create table if not exists private.push_queue (
  user_id      uuid not null references auth.users(id) on delete cascade,
  id           text not null,
  fire_at      timestamptz not null,
  title        text not null,
  body         text not null,
  attempts     int not null default 0,
  locked_until timestamptz,
  primary key (user_id, id)
);
create index if not exists push_queue_due_idx on private.push_queue (fire_at);

alter table private.push_config enable row level security;
alter table private.push_subscriptions enable row level security;
alter table private.push_queue enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

-- ---------- called by the signed-in app ----------

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  -- Only real push services: the server will send requests to this address.
  if length(p_endpoint) > 1000 or p_endpoint !~
    '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' then
    raise exception 'endpoint not allowed';
  end if;
  if p_p256dh !~ '^[A-Za-z0-9_-]{87}$' or p_auth !~ '^[A-Za-z0-9_-]{22}$' then raise exception 'invalid keys'; end if;
  -- A browser that changes account moves to the new one.
  insert into private.push_subscriptions (endpoint, user_id, p256dh, auth) values (p_endpoint, uid, p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = uid, p256dh = excluded.p256dh, auth = excluded.auth, seen_at = now();
  -- Keep the ten most recently seen browsers of an account.
  delete from private.push_subscriptions s where s.user_id = uid and s.endpoint not in (
    select k.endpoint from private.push_subscriptions k where k.user_id = uid order by k.seen_at desc, k.endpoint limit 10);
end $$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  delete from private.push_subscriptions where endpoint = p_endpoint and user_id = uid;
  if not exists (select 1 from private.push_subscriptions where user_id = uid) then
    delete from private.push_queue where user_id = uid;
  end if;
end $$;

-- Replaces the account's upcoming reminders. Returns how many are stored (0 when no browser is subscribed).
create or replace function public.replace_push_queue(items jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 60 then raise exception 'invalid batch'; end if;
  -- Serialise two devices of one account uploading at the same moment.
  perform pg_advisory_xact_lock(hashtextextended('push_queue:' || uid::text, 0));
  -- Rows already due stay: the sender is about to pick them up.
  delete from private.push_queue where user_id = uid and fire_at > now();
  if not exists (select 1 from private.push_subscriptions where user_id = uid) then return 0; end if;
  insert into private.push_queue (user_id, id, fire_at, title, body)
    select uid, left(i->>'id', 200), (i->>'fireAt')::timestamptz, left(coalesce(i->>'title', ''), 200), left(coalesce(i->>'body', ''), 300)
    from jsonb_array_elements(items) i
    where i->>'id' is not null and (i->>'fireAt')::timestamptz > now() and (i->>'fireAt')::timestamptz < now() + interval '400 days'
    on conflict (user_id, id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- "Send a test": one row, due now, so it takes the same path as a real reminder.
create or replace function public.queue_test_push(p_title text, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from private.push_subscriptions where user_id = uid) then raise exception 'not subscribed'; end if;
  insert into private.push_queue (user_id, id, fire_at, title, body) values (uid, 'test', now(), left(p_title, 200), left(p_body, 300))
    on conflict (user_id, id) do nothing;
end $$;

-- ---------- called by the Edge Function (service role) only ----------

create or replace function public.push_config_init(p_url text, p_public text, p_private jsonb)
returns text language plpgsql security definer set search_path = '' as $$
begin
  -- The first call wins; later calls just read. The key must never change or every browser has to subscribe again.
  insert into private.push_config (function_url, public_key, private_jwk) values (p_url, p_public, p_private) on conflict (id) do nothing;
  return (select public_key from private.push_config);
end $$;

create or replace function public.push_public_key()
returns text language sql security definer set search_path = '' as $$ select public_key from private.push_config $$;

-- Hands out due reminders with their browsers and the signing key. A claimed row is retried after 2 minutes if not finished.
create or replace function public.claim_due_pushes(p_secret text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare cfg private.push_config; result jsonb;
begin
  select * into cfg from private.push_config;
  if cfg.cron_secret is null or p_secret is distinct from cfg.cron_secret then raise exception 'forbidden'; end if;
  delete from private.push_queue where fire_at < now() - interval '1 hour' or (attempts >= 5 and locked_until < now());
  with due as (
    select user_id, id from private.push_queue
    where fire_at <= now() and (locked_until is null or locked_until < now())
    order by fire_at limit 100 for update skip locked
  ), claimed as (
    update private.push_queue q set attempts = q.attempts + 1, locked_until = now() + interval '2 minutes'
    from due where q.user_id = due.user_id and q.id = due.id
    returning q.user_id, q.id, q.title, q.body
  )
  select coalesce(jsonb_agg(jsonb_build_object('user_id', c.user_id, 'id', c.id, 'title', c.title, 'body', c.body, 'subs', coalesce((
      select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
      from private.push_subscriptions s where s.user_id = c.user_id), '[]'::jsonb))), '[]'::jsonb)
    into result from claimed c;
  return jsonb_build_object('public_key', cfg.public_key, 'private_jwk', cfg.private_jwk, 'items', result);
end $$;

create or replace function public.finish_pushes(done jsonb, gone jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from private.push_queue q using jsonb_array_elements(done) d
    where q.user_id = (d->>'user_id')::uuid and q.id = d->>'id' and q.fire_at <= now();
  delete from private.push_subscriptions s where s.endpoint in (select jsonb_array_elements_text(gone));
end $$;

revoke all on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text),
  public.replace_push_queue(jsonb), public.queue_test_push(text, text), public.push_config_init(text, text, jsonb),
  public.push_public_key(), public.claim_due_pushes(text), public.finish_pushes(jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text),
  public.replace_push_queue(jsonb), public.queue_test_push(text, text) to authenticated;
grant execute on function public.push_config_init(text, text, jsonb), public.push_public_key(),
  public.claim_due_pushes(text), public.finish_pushes(jsonb, jsonb) to service_role;

-- ---------- scheduler ----------

-- Every minute; calls the function only when something is due, so an idle app costs nothing.
create or replace function private.push_tick()
returns void language plpgsql security definer set search_path = '' as $$
declare cfg private.push_config;
begin
  if not exists (select 1 from private.push_queue where fire_at <= now() and (locked_until is null or locked_until < now())) then return; end if;
  select * into cfg from private.push_config;
  if cfg.function_url is null then return; end if;
  perform net.http_post(url := cfg.function_url, body := '{"action":"send"}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', cfg.cron_secret), timeout_milliseconds := 30000);
end $$;
revoke all on function private.push_tick() from public, anon, authenticated;

select cron.schedule('luma-push', '* * * * *', 'select private.push_tick()');
-- The scheduler logs every run; keep three days.
select cron.schedule('luma-push-log', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
