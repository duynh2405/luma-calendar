-- Account deletion (Google Play requirement). A signed-in user deletes THEIR OWN account.
-- records / record_versions reference auth.users with ON DELETE CASCADE, so all synced data goes with it.
-- Not applied automatically: run in the Supabase SQL editor after review (see docs/RELEASE.md).

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
