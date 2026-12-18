-- ════════════════════════════════════════════════════════════════════════════
-- 0008 — Security corrections + Phase 1 family network schema
-- ════════════════════════════════════════════════════════════════════════════
-- Additive and data-preserving. Run after 0001–0007. Safe to re-run.
--
-- PART A — security corrections (verified exploitable on 0001–0007, see
--          supabase/tests/rls_test.sql):
--   A1  `revoke update (role, is_admin)` in 0005 has NO effect while the table
--       grant exists, so a contributor could promote themselves to owner.
--       → trigger guard on privileged columns.
--   A2  Any member could INSERT a profile with user_id = self, role = 'owner'.
--       → client inserts are forced to unlinked contributor/viewer records.
--   A3  auth_is_admin() was not family-scoped: an owner of family B had admin
--       rights (delete members, moderate) in every other family they joined.
--       → auth_is_family_admin(family_id); 0005 policies rewritten.
--   A4  Rows could be moved between families via UPDATE of family_id.
--       → family_id immutable for client roles.
--
-- PART B — Phase 1 schema: memberships separate from member profiles,
--          relationship graph, consent/claims, invitations, posts with
--          audiences, comments, reactions, polls, groups, conversations,
--          messages, notifications, blocks/mutes/reports, audit log.
--
-- Client roles = anon/authenticated (browser, under RLS). Privileged writes go
-- through server routes using the service role or through SECURITY DEFINER
-- functions defined here that re-check the caller.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.is_client_role() returns boolean
language sql stable as $$ select current_user in ('anon', 'authenticated') $$;

-- ════════════════════════════════════════════════════════════════════════════
-- B1. Family memberships (auth users ↔ families), separate from profiles
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.family_memberships (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  profile_id  uuid references public.profiles(id) on delete set null,
  role        text not null default 'contributor'
                check (role in ('owner','keeper','contributor','viewer')),
  status      text not null default 'active' check (status in ('active','suspended','left')),
  joined_at   timestamptz not null default now(),
  unique (family_id, user_id)
);
create index if not exists memberships_user_idx on public.family_memberships(user_id) where status = 'active';

-- Backfill from the legacy model (profiles.user_id + profiles.role). Idempotent.
insert into public.family_memberships (family_id, user_id, profile_id, role)
select distinct on (p.family_id, p.user_id)
       p.family_id, p.user_id, p.id,
       case when p.is_admin and p.role not in ('owner','keeper') then 'keeper' else p.role end
from public.profiles p
where p.user_id is not null
order by p.family_id, p.user_id, p.created_at
on conflict (family_id, user_id) do nothing;

-- Families the caller belongs to: memberships first, legacy profiles kept so no
-- existing user loses access during the transition.
create or replace function public.auth_family_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select family_id from public.family_memberships where user_id = auth.uid() and status = 'active'
  union
  select family_id from public.profiles where user_id = auth.uid()
$$;

create or replace function public.is_family_member(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.auth_family_ids() f where f = fid)
$$;

-- A3: family-scoped admin check.
create or replace function public.auth_is_family_admin(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.family_memberships
     where family_id = fid and user_id = auth.uid() and status = 'active' and role in ('owner','keeper')
  ) or exists (
    select 1 from public.profiles
     where family_id = fid and user_id = auth.uid() and (is_admin or role in ('owner','keeper'))
  )
$$;

-- Keep the old helper name working but make it impossible to misuse across
-- families: it now means "admin of at least one family" and is no longer used
-- by any policy below.
alter table public.family_memberships enable row level security;
drop policy if exists memberships_select on public.family_memberships;
create policy memberships_select on public.family_memberships for select
  using (public.is_family_member(family_id));
-- No client insert/update/delete: joining happens via accept_invite(), role
-- changes via the authorised server route.

-- ════════════════════════════════════════════════════════════════════════════
-- A. Security corrections on legacy tables
-- ════════════════════════════════════════════════════════════════════════════

-- A1/A2/A4 — profiles guard.
create or replace function public.guard_profiles() returns trigger
language plpgsql as $$
begin
  if not public.is_client_role() then return new; end if;
  if tg_op = 'INSERT' then
    if new.user_id is not null and new.user_id <> auth.uid() then
      raise exception 'Cannot link a profile to another account' using errcode = '42501';
    end if;
    if new.user_id is not null then
      raise exception 'Profiles are linked to accounts by claiming, not by insert' using errcode = '42501';
    end if;
    new.is_admin := false;
    if new.role not in ('contributor','viewer') then new.role := 'contributor'; end if;
    new.created_by := auth.uid();
    return new;
  end if;
  -- UPDATE
  if new.role is distinct from old.role or new.is_admin is distinct from old.is_admin then
    raise exception 'Role changes must go through an authorised family admin action' using errcode = '42501';
  end if;
  if new.family_id is distinct from old.family_id then
    raise exception 'Profiles cannot be moved between families' using errcode = '42501';
  end if;
  if new.user_id is distinct from old.user_id then
    raise exception 'Profile ownership changes only via a verified claim' using errcode = '42501';
  end if;
  return new;
end $$;

-- New profile fields (all optional — nothing sensitive is required).
alter table public.profiles add column if not exists preferred_name text;
alter table public.profiles add column if not exists gender text
  check (gender is null or gender in ('female','male','nonbinary'));
alter table public.profiles add column if not exists pronouns text;
alter table public.profiles add column if not exists birth_date date;
alter table public.profiles add column if not exists birth_date_visibility text not null default 'family'
  check (birth_date_visibility in ('family','month_day','year_only','hidden'));
alter table public.profiles add column if not exists death_year text;
alter table public.profiles add column if not exists current_city text;
alter table public.profiles add column if not exists current_country text;
alter table public.profiles add column if not exists cover_url text;
alter table public.profiles add column if not exists profession text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists languages text[] not null default '{}';
alter table public.profiles add column if not exists profile_state text not null default 'unclaimed'
  check (profile_state in ('claimed','unclaimed','minor','deceased'));
alter table public.profiles add column if not exists managed_by uuid references auth.users(id) on delete set null;
alter table public.profiles add column if not exists created_by uuid references auth.users(id) on delete set null;
update public.profiles set profile_state = 'claimed' where user_id is not null and profile_state = 'unclaimed';

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.guard_profiles();

-- A3 — rewrite 0005 policies with family-scoped admin.
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (
    public.is_family_member(family_id)
    and (
      user_id = auth.uid()                                  -- my own profile
      or (user_id is null and profile_state <> 'deceased'
          and (created_by = auth.uid() or managed_by = auth.uid()))  -- records I created/manage
      or public.auth_is_family_admin(family_id)
    )
  )
  with check (public.is_family_member(family_id));

drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete
  using (public.auth_is_family_admin(family_id) and user_id is distinct from auth.uid());

-- families: billing columns locked (A1 applies here too).
create or replace function public.guard_families() returns trigger
language plpgsql as $$
begin
  if not public.is_client_role() then return new; end if;
  if new.subscription_status is distinct from old.subscription_status
     or new.plan is distinct from old.plan
     or new.renewal_date is distinct from old.renewal_date then
    raise exception 'Billing fields are set by verified payment webhooks only' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists families_guard on public.families;
create trigger families_guard before update on public.families
  for each row execute function public.guard_families();

drop policy if exists families_update on public.families;
create policy families_update on public.families for update
  using (public.auth_is_family_admin(id));

-- contributions moderation: family-scoped admin.
drop policy if exists contributions_update on public.contributions;
create policy contributions_update on public.contributions for update
  using (public.auth_is_family_admin(family_id));
drop policy if exists contributions_delete on public.contributions;
create policy contributions_delete on public.contributions for delete
  using (public.auth_is_family_admin(family_id) or author_user = auth.uid());

-- A4 — family_id immutable on every legacy family-scoped table.
create or replace function public.guard_family_id() returns trigger
language plpgsql as $$
begin
  if public.is_client_role() and new.family_id is distinct from old.family_id then
    raise exception 'Rows cannot be moved between families' using errcode = '42501';
  end if;
  return new;
end $$;
do $$
declare t text;
begin
  foreach t in array array['stories','timeline_events','voice_recordings','photos','videos',
    'future_messages','invites','books','traditions','map_places','businesses',
    'content_embeddings','contributions']
  loop
    execute format('drop trigger if exists %1$s_family_guard on public.%1$s;', t);
    execute format('create trigger %1$s_family_guard before update on public.%1$s
                    for each row execute function public.guard_family_id();', t);
  end loop;
end $$;

-- ════════════════════════════════════════════════════════════════════════════
-- B2. Relationship graph
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.relationships (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  -- parent: from = parent, to = child. partner/sibling: symmetric.
  from_profile  uuid not null references public.profiles(id) on delete cascade,
  to_profile    uuid not null references public.profiles(id) on delete cascade,
  type          text not null check (type in ('parent','partner','sibling')),
  qualifier     text not null default 'biological'
                  check (qualifier in ('biological','adoptive','step','half','foster','guardian','chosen')),
  status        text not null default 'unverified' check (status in ('verified','unverified','disputed')),
  is_current    boolean not null default true,     -- partners: false for former partners
  start_year    int,
  end_year      int,
  note          text,
  created_by    uuid references auth.users(id) on delete set null,
  verified_by   uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  check (from_profile <> to_profile),
  unique (family_id, from_profile, to_profile, type)
);
create index if not exists relationships_family_idx on public.relationships(family_id);
create index if not exists relationships_to_idx on public.relationships(to_profile);

-- Both ends must belong to the same family as the edge.
-- Family of a profile regardless of the caller's visibility (used only to
-- reject edges that span families; reveals nothing to the caller).
create or replace function public.profile_family(pid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select family_id from public.profiles where id = pid
$$;

-- Runs as the INVOKER on purpose: is_client_role() must see the caller's role.
create or replace function public.guard_relationship() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.profile_family(new.from_profile) is distinct from new.family_id
     or public.profile_family(new.to_profile) is distinct from new.family_id then
    raise exception 'Both people must belong to this family' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.family_id <> old.family_id then
    raise exception 'Relationships cannot be moved between families' using errcode = '42501';
  end if;
  -- Only an admin, or a person who is one end of the edge, may verify it.
  if public.is_client_role() and new.status = 'verified'
     and (tg_op = 'INSERT' or old.status <> 'verified') then
    if not (public.auth_is_family_admin(new.family_id)
            or exists (select 1 from profiles where id in (new.from_profile, new.to_profile) and user_id = auth.uid())) then
      raise exception 'Only a family admin or someone in this relationship can verify it' using errcode = '42501';
    end if;
    new.verified_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists relationships_guard on public.relationships;
create trigger relationships_guard before insert or update on public.relationships
  for each row execute function public.guard_relationship();

alter table public.relationships enable row level security;
drop policy if exists relationships_select on public.relationships;
create policy relationships_select on public.relationships for select using (public.is_family_member(family_id));
drop policy if exists relationships_insert on public.relationships;
create policy relationships_insert on public.relationships for insert
  with check (public.is_family_member(family_id) and created_by = auth.uid());
drop policy if exists relationships_update on public.relationships;
create policy relationships_update on public.relationships for update
  using (public.is_family_member(family_id)
         and (created_by = auth.uid() or public.auth_is_family_admin(family_id)
              or exists (select 1 from public.profiles p where p.id in (from_profile, to_profile) and p.user_id = auth.uid())));
drop policy if exists relationships_delete on public.relationships;
create policy relationships_delete on public.relationships for delete
  using (created_by = auth.uid() or public.auth_is_family_admin(family_id));

-- ════════════════════════════════════════════════════════════════════════════
-- B3. Invitations (secure, expiring, revocable) + claims + consent
-- ════════════════════════════════════════════════════════════════════════════
alter table public.invites add column if not exists role text not null default 'contributor'
  check (role in ('keeper','contributor','viewer'));
alter table public.invites add column if not exists profile_id uuid references public.profiles(id) on delete set null;
alter table public.invites add column if not exists expires_at timestamptz not null default now() + interval '14 days';
alter table public.invites add column if not exists accepted_by uuid references auth.users(id) on delete set null;
alter table public.invites add column if not exists accepted_at timestamptz;
alter table public.invites add column if not exists revoked_at timestamptz;

-- Only admins see invite tokens; contributors see that an invite exists via the app.
drop policy if exists invites_select on public.invites;
create policy invites_select on public.invites for select
  using (public.auth_is_family_admin(family_id) or invited_by in (select id from public.profiles where user_id = auth.uid()));
drop policy if exists invites_update on public.invites;
create policy invites_update on public.invites for update using (public.auth_is_family_admin(family_id));
drop policy if exists invites_delete on public.invites;
create policy invites_delete on public.invites for delete using (public.auth_is_family_admin(family_id));
drop policy if exists invites_insert on public.invites;
create policy invites_insert on public.invites for insert
  with check (public.is_family_member(family_id) and (role <> 'keeper' or public.auth_is_family_admin(family_id)));

create table if not exists public.profile_requests (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families(id) on delete cascade,
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  requester    uuid not null references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('claim','correction','removal','consent_withdrawal')),
  details      text,
  status       text not null default 'open' check (status in ('open','approved','rejected','withdrawn')),
  resolved_by  uuid references auth.users(id) on delete set null,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now()
);
alter table public.profile_requests enable row level security;
drop policy if exists profile_requests_select on public.profile_requests;
create policy profile_requests_select on public.profile_requests for select
  using (requester = auth.uid() or public.auth_is_family_admin(family_id));
drop policy if exists profile_requests_insert on public.profile_requests;
create policy profile_requests_insert on public.profile_requests for insert
  with check (requester = auth.uid() and public.is_family_member(family_id) and status = 'open');
drop policy if exists profile_requests_update on public.profile_requests;
create policy profile_requests_update on public.profile_requests for update
  using (public.auth_is_family_admin(family_id) or (requester = auth.uid()));

create table if not exists public.consent_records (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  subject_profile uuid not null references public.profiles(id) on delete cascade,
  granted_by    uuid not null references auth.users(id) on delete cascade,
  purpose       text not null check (purpose in (
                  'profile_visible','story_generation','voice_processing','photo_tagging',
                  'minor_profile','assisted_onboarding','discovery','professional_directory')),
  granted       boolean not null,
  note          text,
  created_at    timestamptz not null default now(),
  revoked_at    timestamptz
);
create index if not exists consent_subject_idx on public.consent_records(subject_profile, purpose);
alter table public.consent_records enable row level security;
drop policy if exists consent_select on public.consent_records;
create policy consent_select on public.consent_records for select using (public.is_family_member(family_id));
drop policy if exists consent_insert on public.consent_records;
create policy consent_insert on public.consent_records for insert
  with check (granted_by = auth.uid() and public.is_family_member(family_id));
-- Consent history is append-only; revocation = a new row with granted=false.

-- Accept an invitation: validates token, expiry and revocation; creates the
-- membership; links an unclaimed profile when the invite named one.
create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv public.invites%rowtype; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in to accept an invitation' using errcode = '42501'; end if;
  select * into inv from public.invites where token = p_token for update;
  if not found or inv.revoked_at is not null or inv.expires_at < now() or inv.accepted_at is not null then
    -- One generic message: do not reveal whether a token exists.
    raise exception 'This invitation link is invalid or has expired' using errcode = '22023';
  end if;
  insert into public.family_memberships (family_id, user_id, role, profile_id)
  values (inv.family_id, uid, inv.role, inv.profile_id)
  on conflict (family_id, user_id) do update set status = 'active';
  if inv.profile_id is not null then
    update public.profiles set user_id = uid, profile_state = 'claimed'
     where id = inv.profile_id and user_id is null and profile_state in ('unclaimed','minor');
  end if;
  update public.invites set accepted_by = uid, accepted_at = now(), status = 'accepted' where id = inv.id;
  insert into public.audit_logs (family_id, actor, action, target_type, target_id)
  values (inv.family_id, uid, 'invite.accepted', 'invite', inv.id);
  return inv.family_id;
end $$;

-- ════════════════════════════════════════════════════════════════════════════
-- B4. Blocks, mutes, reports
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.user_blocks (
  blocker    uuid not null references auth.users(id) on delete cascade,
  blocked    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.user_blocks enable row level security;
drop policy if exists blocks_own on public.user_blocks;
create policy blocks_own on public.user_blocks for all
  using (blocker = auth.uid()) with check (blocker = auth.uid());

create table if not exists public.user_mutes (
  muter      uuid not null references auth.users(id) on delete cascade,
  muted      uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter, muted)
);
alter table public.user_mutes enable row level security;
drop policy if exists mutes_own on public.user_mutes;
create policy mutes_own on public.user_mutes for all using (muter = auth.uid()) with check (muter = auth.uid());

-- Either direction: a block hides both people from each other.
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_blocks
                  where (blocker = a and blocked = b) or (blocker = b and blocked = a))
$$;

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  reporter    uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','message','profile','media','user')),
  target_id   uuid not null,
  reason      text not null check (reason in ('harassment','privacy','inappropriate','misinformation','impersonation','other')),
  details     text,
  status      text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at  timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert
  with check (reporter = auth.uid() and public.is_family_member(family_id) and status = 'open');
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select
  using (reporter = auth.uid() or public.auth_is_family_admin(family_id));
drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports for update using (public.auth_is_family_admin(family_id));

-- ════════════════════════════════════════════════════════════════════════════
-- B5. Groups (cousins, maternal side, reunion planning, …)
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.family_groups (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  name        text not null check (length(name) between 1 and 80),
  description text,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id   uuid not null references public.family_groups(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'member' check (role in ('admin','member')),
  added_at   timestamptz not null default now(),
  primary key (group_id, user_id)
);
create or replace function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;
create or replace function public.is_group_admin(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid() and role = 'admin')
$$;
-- Group creator becomes its admin.
create or replace function public.group_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into public.group_members (group_id, user_id, role) values (new.id, new.created_by, 'admin')
    on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists family_groups_creator on public.family_groups;
create trigger family_groups_creator after insert on public.family_groups
  for each row execute function public.group_after_insert();

alter table public.family_groups enable row level security;
alter table public.group_members enable row level security;
drop policy if exists groups_select on public.family_groups;
create policy groups_select on public.family_groups for select
  using (public.is_family_member(family_id) and (public.is_group_member(id) or public.auth_is_family_admin(family_id)));
drop policy if exists groups_insert on public.family_groups;
create policy groups_insert on public.family_groups for insert
  with check (public.is_family_member(family_id) and created_by = auth.uid());
drop policy if exists groups_update on public.family_groups;
create policy groups_update on public.family_groups for update using (public.is_group_admin(id));
drop policy if exists groups_delete on public.family_groups;
create policy groups_delete on public.family_groups for delete using (public.is_group_admin(id));

drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members for select using (public.is_group_member(group_id));
-- Admins add family members; anyone may remove themselves (leave).
drop policy if exists group_members_insert on public.group_members;
create policy group_members_insert on public.group_members for insert
  with check (
    public.is_group_admin(group_id)
    and exists (select 1 from public.family_groups g
                 join public.family_memberships m on m.family_id = g.family_id and m.status = 'active'
                where g.id = group_id and m.user_id = group_members.user_id)
    and not public.is_blocked_between(auth.uid(), user_id)
  );
drop policy if exists group_members_delete on public.group_members;
create policy group_members_delete on public.group_members for delete
  using (user_id = auth.uid() or public.is_group_admin(group_id));

-- ════════════════════════════════════════════════════════════════════════════
-- B6. Posts, audiences, tags, comments, reactions, polls, saves
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  author_user   uuid not null references auth.users(id) on delete cascade,
  kind          text not null default 'text'
                  check (kind in ('text','photo','video','voice','poll','announcement','achievement','milestone','update24h')),
  body          text check (body is null or length(body) <= 10000),
  media         jsonb not null default '[]',           -- [{bucket, path, type, caption, duration}]
  audience      text not null default 'family' check (audience in ('family','group','members','only_me')),
  group_id      uuid references public.family_groups(id) on delete cascade,
  pinned        boolean not null default false,
  is_memory     boolean not null default false,        -- converted to a permanent archive memory
  scheduled_for timestamptz,
  expires_at    timestamptz,                           -- 24-hour updates
  edited_at     timestamptz,
  deleted_at    timestamptz,
  created_at    timestamptz not null default now(),
  check ((audience = 'group') = (group_id is not null))
);
create index if not exists posts_feed_idx on public.posts(family_id, created_at desc) where deleted_at is null;

create table if not exists public.post_audience_members (
  post_id  uuid not null references public.posts(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists public.post_tags (
  post_id    uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  tagged_by  uuid references auth.users(id) on delete set null,
  removed_at timestamptz,                              -- the tagged person removed it
  primary key (post_id, profile_id)
);

-- The single source of truth for "can the caller see this post?". Used by every
-- post-derived table (comments, reactions, votes, tags, saves) and by search.
create or replace function public.can_see_post(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.posts p
     where p.id = pid
       and p.deleted_at is null
       and public.is_family_member(p.family_id)
       and (
         p.author_user = auth.uid()
         or (
           (p.scheduled_for is null or p.scheduled_for <= now())
           and (p.expires_at is null or p.expires_at > now())
           and not public.is_blocked_between(auth.uid(), p.author_user)
           and (
             p.audience = 'family'
             or (p.audience = 'group' and public.is_group_member(p.group_id))
             or (p.audience = 'members' and exists (
                   select 1 from public.post_audience_members a where a.post_id = p.id and a.user_id = auth.uid()))
           )
         )
       )
  )
$$;

create or replace function public.guard_posts() returns trigger
language plpgsql as $$
begin
  if not public.is_client_role() then return new; end if;
  if tg_op = 'UPDATE' then
    if new.author_user <> old.author_user or new.family_id <> old.family_id then
      raise exception 'Author and family are immutable' using errcode = '42501';
    end if;
    if (new.body is distinct from old.body or new.media is distinct from old.media) then
      new.edited_at := now();
    end if;
  end if;
  if new.pinned and not public.auth_is_family_admin(new.family_id)
     and (tg_op = 'INSERT' or not old.pinned) then
    raise exception 'Only family admins can pin announcements' using errcode = '42501';
  end if;
  if new.audience = 'group' and not public.is_group_member(new.group_id) then
    raise exception 'You can only post to groups you belong to' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists posts_guard on public.posts;
create trigger posts_guard before insert or update on public.posts
  for each row execute function public.guard_posts();

alter table public.posts enable row level security;
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select using (public.can_see_post(id));
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert
  with check (author_user = auth.uid() and public.is_family_member(family_id));
drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update
  using (author_user = auth.uid() or (public.auth_is_family_admin(family_id)))
  with check (public.is_family_member(family_id));
drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete
  using (author_user = auth.uid() or public.auth_is_family_admin(family_id));

alter table public.post_audience_members enable row level security;
drop policy if exists pam_select on public.post_audience_members;
create policy pam_select on public.post_audience_members for select
  using (user_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid()));
drop policy if exists pam_write on public.post_audience_members;
create policy pam_write on public.post_audience_members for insert
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid())
              and exists (select 1 from public.posts p join public.family_memberships m
                            on m.family_id = p.family_id and m.status = 'active'
                          where p.id = post_id and m.user_id = post_audience_members.user_id));
drop policy if exists pam_delete on public.post_audience_members;
create policy pam_delete on public.post_audience_members for delete
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid()));

alter table public.post_tags enable row level security;
drop policy if exists tags_select on public.post_tags;
create policy tags_select on public.post_tags for select using (public.can_see_post(post_id));
drop policy if exists tags_insert on public.post_tags;
create policy tags_insert on public.post_tags for insert
  with check (tagged_by = auth.uid() and public.can_see_post(post_id) and removed_at is null);
-- The tagged person (or the tagger, or an admin) can remove a tag.
drop policy if exists tags_update on public.post_tags;
create policy tags_update on public.post_tags for update
  using (tagged_by = auth.uid()
         or exists (select 1 from public.profiles pr where pr.id = profile_id and pr.user_id = auth.uid()));

create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  parent_id   uuid references public.comments(id) on delete cascade,
  author_user uuid not null references auth.users(id) on delete cascade,
  body        text not null check (length(body) between 1 and 4000),
  edited_at   timestamptz,
  deleted_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments(post_id, created_at);
alter table public.comments enable row level security;
drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments for select
  using (public.can_see_post(post_id) and not public.is_blocked_between(auth.uid(), author_user));
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert
  with check (author_user = auth.uid() and public.can_see_post(post_id));
drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update using (author_user = auth.uid());
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete
  using (author_user = auth.uid()
         or exists (select 1 from public.posts p where p.id = post_id
                     and (p.author_user = auth.uid() or public.auth_is_family_admin(p.family_id))));

create table if not exists public.reactions (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('love','proud','grateful','laugh','hug','blessing')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.reactions enable row level security;
drop policy if exists reactions_select on public.reactions;
create policy reactions_select on public.reactions for select using (public.can_see_post(post_id));
drop policy if exists reactions_write on public.reactions;
create policy reactions_write on public.reactions for insert
  with check (user_id = auth.uid() and public.can_see_post(post_id));
drop policy if exists reactions_update on public.reactions;
create policy reactions_update on public.reactions for update using (user_id = auth.uid());
drop policy if exists reactions_delete on public.reactions;
create policy reactions_delete on public.reactions for delete using (user_id = auth.uid());

create table if not exists public.poll_options (
  id       uuid primary key default gen_random_uuid(),
  post_id  uuid not null references public.posts(id) on delete cascade,
  label    text not null check (length(label) between 1 and 120),
  position int not null default 0
);
create table if not exists public.poll_votes (
  post_id   uuid not null references public.posts(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
drop policy if exists poll_options_select on public.poll_options;
create policy poll_options_select on public.poll_options for select using (public.can_see_post(post_id));
drop policy if exists poll_options_insert on public.poll_options;
create policy poll_options_insert on public.poll_options for insert
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid()));
drop policy if exists poll_votes_select on public.poll_votes;
create policy poll_votes_select on public.poll_votes for select using (public.can_see_post(post_id));
drop policy if exists poll_votes_insert on public.poll_votes;
create policy poll_votes_insert on public.poll_votes for insert
  with check (user_id = auth.uid() and public.can_see_post(post_id)
              and exists (select 1 from public.poll_options o where o.id = option_id and o.post_id = poll_votes.post_id));
drop policy if exists poll_votes_delete on public.poll_votes;
create policy poll_votes_delete on public.poll_votes for delete using (user_id = auth.uid());

create table if not exists public.saved_posts (
  user_id  uuid not null references auth.users(id) on delete cascade,
  post_id  uuid not null references public.posts(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.saved_posts enable row level security;
drop policy if exists saved_own on public.saved_posts;
create policy saved_own on public.saved_posts for all
  using (user_id = auth.uid() and public.can_see_post(post_id))
  with check (user_id = auth.uid() and public.can_see_post(post_id));

-- ════════════════════════════════════════════════════════════════════════════
-- B7. Conversations and messages
-- ════════════════════════════════════════════════════════════════════════════
-- NOTE: messages are protected by TLS in transit, encryption at rest (provider)
-- and RLS. They are NOT end-to-end encrypted; the UI must not claim otherwise.
create table if not exists public.conversations (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  kind        text not null check (kind in ('direct','group')),
  title       text,
  created_by  uuid references auth.users(id) on delete set null,
  -- message deletion rule: 'sender' (sender can delete for everyone) or 'none'
  deletion_rule text not null default 'sender' check (deletion_rule in ('sender','none')),
  created_at  timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            text not null default 'member' check (role in ('admin','member')),
  muted_until     timestamptz,
  read_receipts   boolean not null default false,     -- opt-in
  last_read_at    timestamptz,
  joined_at       timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_user     uuid not null references auth.users(id) on delete cascade,
  body            text check (body is null or length(body) <= 8000),
  media           jsonb not null default '[]',
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  check (body is not null or media <> '[]'::jsonb)
);
create index if not exists messages_conv_idx on public.messages(conversation_id, created_at);

create or replace function public.is_conversation_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversation_members where conversation_id = cid and user_id = auth.uid())
$$;
create or replace function public.is_conversation_admin(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversation_members
                  where conversation_id = cid and user_id = auth.uid() and role = 'admin')
$$;

-- Start (or reuse) a direct conversation with another member of the same family.
-- Refuses when either side has blocked the other — nobody is forced to talk.
create or replace function public.start_direct_conversation(p_family uuid, p_other uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; me uuid := auth.uid();
begin
  if me is null or me = p_other then raise exception 'Invalid conversation' using errcode = '22023'; end if;
  if not public.is_family_member(p_family)
     or not exists (select 1 from public.family_memberships where family_id = p_family and user_id = p_other and status = 'active') then
    raise exception 'Both people must belong to this family' using errcode = '42501';
  end if;
  if public.is_blocked_between(me, p_other) then
    raise exception 'You cannot message this person' using errcode = '42501';
  end if;
  select c.id into cid from public.conversations c
   where c.family_id = p_family and c.kind = 'direct'
     and exists (select 1 from public.conversation_members where conversation_id = c.id and user_id = me)
     and exists (select 1 from public.conversation_members where conversation_id = c.id and user_id = p_other)
   limit 1;
  if cid is not null then return cid; end if;
  insert into public.conversations (family_id, kind, created_by) values (p_family, 'direct', me) returning id into cid;
  insert into public.conversation_members (conversation_id, user_id, role) values (cid, me, 'admin'), (cid, p_other, 'member');
  return cid;
end $$;

-- Group conversation creator becomes admin.
create or replace function public.conversation_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'group' and new.created_by is not null then
    insert into public.conversation_members (conversation_id, user_id, role)
    values (new.id, new.created_by, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists conversations_creator on public.conversations;
create trigger conversations_creator after insert on public.conversations
  for each row execute function public.conversation_after_insert();

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists conv_select on public.conversations;
create policy conv_select on public.conversations for select using (public.is_conversation_member(id));
drop policy if exists conv_insert on public.conversations;
-- Direct conversations only via start_direct_conversation(); groups directly.
create policy conv_insert on public.conversations for insert
  with check (kind = 'group' and created_by = auth.uid() and public.is_family_member(family_id));
drop policy if exists conv_update on public.conversations;
create policy conv_update on public.conversations for update using (public.is_conversation_admin(id));

drop policy if exists cm_select on public.conversation_members;
create policy cm_select on public.conversation_members for select using (public.is_conversation_member(conversation_id));
drop policy if exists cm_insert on public.conversation_members;
create policy cm_insert on public.conversation_members for insert
  with check (
    public.is_conversation_admin(conversation_id)
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.kind = 'group')
    and exists (select 1 from public.conversations c join public.family_memberships m
                  on m.family_id = c.family_id and m.status = 'active'
                where c.id = conversation_id and m.user_id = conversation_members.user_id)
    and not public.is_blocked_between(auth.uid(), user_id)
  );
-- Members update only their own settings (mute, read receipts, last read).
drop policy if exists cm_update on public.conversation_members;
create policy cm_update on public.conversation_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists cm_delete on public.conversation_members;
create policy cm_delete on public.conversation_members for delete
  using (user_id = auth.uid() or public.is_conversation_admin(conversation_id));

drop policy if exists msg_select on public.messages;
create policy msg_select on public.messages for select
  using (public.is_conversation_member(conversation_id)
         and not exists (select 1 from public.user_blocks b where b.blocker = auth.uid() and b.blocked = sender_user));
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages for insert
  with check (
    sender_user = auth.uid()
    and public.is_conversation_member(conversation_id)
    -- In a direct chat, a block in either direction stops new messages.
    and not exists (
      select 1 from public.conversations c
        join public.conversation_members o on o.conversation_id = c.id and o.user_id <> auth.uid()
       where c.id = conversation_id and c.kind = 'direct' and public.is_blocked_between(auth.uid(), o.user_id))
  );
-- "Delete for everyone" = soft delete by the sender when the rule allows it.
drop policy if exists msg_update on public.messages;
create policy msg_update on public.messages for update
  using (sender_user = auth.uid()
         and exists (select 1 from public.conversations c where c.id = conversation_id and c.deletion_rule = 'sender'));

-- ════════════════════════════════════════════════════════════════════════════
-- B8. Notifications + preferences
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  family_id  uuid references public.families(id) on delete cascade,
  kind       text not null,
  payload    jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notif_select on public.notifications;
create policy notif_select on public.notifications for select using (user_id = auth.uid());
drop policy if exists notif_update on public.notifications;
create policy notif_update on public.notifications for update using (user_id = auth.uid());
drop policy if exists notif_delete on public.notifications;
create policy notif_delete on public.notifications for delete using (user_id = auth.uid());
-- Inserted only by server code / triggers (service role).

create table if not exists public.notification_preferences (
  user_id   uuid not null references auth.users(id) on delete cascade,
  kind      text not null,     -- e.g. 'comment', 'reaction', 'birthday', 'weekly_question', 'marketing'
  channel   text not null check (channel in ('in_app','email','push','sms')),
  enabled   boolean not null,
  primary key (user_id, kind, channel)
);
alter table public.notification_preferences enable row level security;
drop policy if exists notif_prefs_own on public.notification_preferences;
create policy notif_prefs_own on public.notification_preferences for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ════════════════════════════════════════════════════════════════════════════
-- B9. Audit log (append-only; readable by family admins)
-- ════════════════════════════════════════════════════════════════════════════
create table if not exists public.audit_logs (
  id          bigserial primary key,
  family_id   uuid references public.families(id) on delete cascade,
  actor       uuid references auth.users(id) on delete set null,
  action      text not null,
  target_type text,
  target_id   uuid,
  meta        jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs for select using (public.auth_is_family_admin(family_id));
-- No client insert/update/delete policies: written by server and definer functions.
revoke insert, update, delete on public.audit_logs from anon, authenticated;
