-- 0073 — security hardening (release/10).
--
-- 1. profiles.logo_url is no longer writable by the user's own client.
--    saveLogoKey (lib/actions/profile.ts) used to delete the *previous* value
--    with the platform's storage credentials; since 0040 let users write the
--    column directly, any storage key (another photographer's photo) could be
--    planted there and then deleted, or signed for reading. The app now writes
--    logo_url only with the service role, after checking the key is under
--    u/<uid>/brand/, and never signs or deletes a key outside that prefix.
revoke update (logo_url) on public.profiles from authenticated;

-- 2. Contact links are rendered as href on public galleries. The app already
--    normalises them (lib/actions/profile.ts) and sanitises on render
--    (lib/safe-href.ts); this rejects javascript:/data: links written straight
--    through the API. NOT VALID: existing rows are left alone (they are
--    sanitised on render), new writes are checked.
alter table public.profiles
  drop constraint if exists profiles_contact_url_scheme;
alter table public.profiles
  add constraint profiles_contact_url_scheme
  check (contact_url is null or contact_url ~* '^(https?:|mailto:|tel:)')
  not valid;

-- 3. sites.custom_domain_status: 'active' means the platform verified and wired
--    the domain. Only the service role / SQL may set it; a user write keeps the
--    current status while the domain is unchanged and falls back to 'pending'
--    for a new domain (same rule lib/actions/site.ts applies in the app).
create or replace function public.sites_domain_status_guard()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.custom_domain_status := 'pending';
    elsif new.custom_domain is distinct from old.custom_domain then
      new.custom_domain_status := 'pending';
    else
      new.custom_domain_status := old.custom_domain_status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists sites_domain_status_guard on public.sites;
create trigger sites_domain_status_guard
  before insert or update on public.sites
  for each row execute function public.sites_domain_status_guard();

-- 4. Client selections. set_selection / list_selections checked only that the
--    gallery is published, not that a password gallery was unlocked, and were
--    executable by anon — so picks could be made (and read) in a password
--    gallery without the password. The app now calls them with the service
--    role, only after its unlock-cookie check (api/galleries/[slug]/selections,
--    g/[slug] page).
revoke execute on function public.set_selection(text, uuid, text, boolean, text) from anon, authenticated;
revoke execute on function public.list_selections(uuid, text) from anon, authenticated;
grant execute on function public.set_selection(text, uuid, text, boolean, text) to service_role;
grant execute on function public.list_selections(uuid, text) to service_role;
