-- Web Push checks (migration 0003). Run in the SQL editor. Everything is rolled back. Any problem raises an error.
begin;
insert into auth.users (id, instance_id, aud, role, email) values
 ('00000000-0000-0000-0000-0000000000a5','00000000-0000-0000-0000-000000000000','authenticated','authenticated','a5@test.local'),
 ('00000000-0000-0000-0000-0000000000b6','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b6@test.local');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}',true);
do $$
declare
  k text := rpad('B', 87, 'a');
  a text := rpad('c', 22, 'd');
  item jsonb := jsonb_build_array(jsonb_build_object('id','e:1|0','fireAt', now() + interval '1 hour','title','T','body','B'),
                                  jsonb_build_object('id','old','fireAt', now() - interval '1 minute','title','T','body','B'));
  bad text;
begin
  if public.replace_push_queue(item) <> 0 then raise exception 'QUEUE WITHOUT A BROWSER'; end if;
  foreach bad in array array['http://fcm.googleapis.com/x','https://evil.test/x','https://fcm.googleapis.com.evil.test/x','https://evil.test/?https://fcm.googleapis.com/','https://a@169.254.169.254/'] loop
    begin perform public.save_push_subscription(bad, k, a); raise exception 'BAD ENDPOINT ALLOWED %', bad;
    exception when raise_exception then if sqlerrm <> 'endpoint not allowed' then raise; end if; end;
  end loop;
  perform public.save_push_subscription('https://web.push.apple.com/test-a', k, a);
  if public.replace_push_queue(item) <> 1 then raise exception 'PAST ITEM KEPT OR FUTURE ITEM LOST'; end if;
  if public.replace_push_queue('[]') <> 0 then raise exception 'NOT CLEARED'; end if;
  perform public.queue_test_push('t', 'b');
  if public.replace_push_queue(item) <> 1 then raise exception 'REPLACE FAILED'; end if;
end $$;
do $$ begin
  begin perform count(*) from private.push_queue; raise exception 'PRIVATE READ ALLOWED'; exception when insufficient_privilege then null; end;
  begin perform public.claim_due_pushes('x'); raise exception 'CLAIM ALLOWED'; exception when insufficient_privilege then null; end;
  begin perform public.push_config_init('x','x','{}'); raise exception 'INIT ALLOWED'; exception when insufficient_privilege then null; end;
  begin perform public.finish_pushes('[]','[]'); raise exception 'FINISH ALLOWED'; exception when insufficient_privilege then null; end;
end $$;

-- B cannot remove A's browser.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b6","role":"authenticated"}',true);
select public.delete_push_subscription('https://web.push.apple.com/test-a');
do $$ begin
  begin perform public.queue_test_push('t','b'); raise exception 'TEST WITHOUT A BROWSER'; exception when raise_exception then if sqlerrm <> 'not subscribed' then raise; end if; end;
end $$;

set local role anon;
do $$ begin
  begin perform public.replace_push_queue('[]'); raise exception 'ANON ALLOWED'; exception when insufficient_privilege then null; end;
end $$;

reset role;
do $$
declare s text; r jsonb;
begin
  if (select count(*) from private.push_queue where user_id = '00000000-0000-0000-0000-0000000000a5') <> 2 then raise exception 'DUE ROW LOST ON REPLACE'; end if;
  perform public.push_config_init('https://example.test/push','pub','{}');
  select cron_secret into s from private.push_config;
  begin perform public.claim_due_pushes('wrong'); raise exception 'WRONG SECRET ALLOWED'; exception when raise_exception then if sqlerrm <> 'forbidden' then raise; end if; end;
  begin perform public.claim_due_pushes(null); raise exception 'NULL SECRET ALLOWED'; exception when raise_exception then if sqlerrm <> 'forbidden' then raise; end if; end;
  select jsonb_path_query_array(public.claim_due_pushes(s), '$.items[*] ? (@.user_id == "00000000-0000-0000-0000-0000000000a5")') into r;
  if jsonb_array_length(r) <> 1 or r->0->>'id' <> 'test' or jsonb_array_length(r->0->'subs') <> 1 then raise exception 'WRONG CLAIM %', r; end if;
  select jsonb_path_query_array(public.claim_due_pushes(s), '$.items[*] ? (@.user_id == "00000000-0000-0000-0000-0000000000a5")') into r;
  if jsonb_array_length(r) <> 0 then raise exception 'CLAIMED TWICE'; end if;
  perform public.finish_pushes('[{"user_id":"00000000-0000-0000-0000-0000000000a5","id":"test"}]', '["https://web.push.apple.com/test-a"]');
  if exists (select 1 from private.push_queue where id = 'test' and user_id = '00000000-0000-0000-0000-0000000000a5') or exists (select 1 from private.push_subscriptions where endpoint like '%test-a') then raise exception 'NOT FINISHED'; end if;
  delete from auth.users where id = '00000000-0000-0000-0000-0000000000a5';
  if exists (select 1 from private.push_queue where user_id = '00000000-0000-0000-0000-0000000000a5') then raise exception 'QUEUE SURVIVES ACCOUNT'; end if;
end $$;
rollback;
select 'push checks passed' as result;
