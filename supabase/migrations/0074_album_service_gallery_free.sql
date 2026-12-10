-- 0074 — album service gallery on the Free plan (release/11 review of 0065).
--
-- 0065 lifted the Free 30-day deadline for an album's own unpublished
-- gallery. On Free that let photos be kept indefinitely (within the quota)
-- just by creating "empty" albums. Now the lift applies only while the owner
-- has a paid plan; on Free the service gallery follows the normal Free term
-- like any other gallery. Same signature as 0065 (create or replace), safe
-- for the code on production.
create or replace function public.galleries_album_service_keep()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and public.album_is_service_gallery(new.id) then
    if not new.is_published and public.owner_has_paid_plan(new.owner_id) then
      new.free_expires_at := null;
      new.free_expired_at := null;
    elsif new.free_expires_at is null
          and new.free_purged_at is null
          and not public.owner_has_paid_plan(new.owner_id) then
      -- Free (published or not): a normal Free gallery from now on.
      new.free_expires_at := now() + interval '30 days';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.galleries_album_service_keep() from public, anon, authenticated;
