-- ════════════════════════════════════════════════════════════════════════════
-- RLS / permission tests. Run by scripts/test-db.sh against a throwaway local
-- Postgres after supabase_stub.sql + all migrations. Every assertion raises on
-- failure (ON_ERROR_STOP), so a green run means every check below passed.
-- ════════════════════════════════════════════════════════════════════════════
\set QUIET on
set client_min_messages = notice;

-- ── helpers (security invoker: RLS applies to whoever calls them) ────────────
create or replace function public.t_as(u uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', u::text, false); $$;

create or replace function public.t_count(q text, expected int, label text) returns void
language plpgsql as $$
declare n int;
begin
  execute 'select count(*) from (' || q || ') s' into n;
  if n <> expected then raise exception 'FAIL [%]: expected % rows, got %', label, expected, n; end if;
  raise notice 'PASS %', label;
end $$;

create or replace function public.t_denied(q text, label text) returns void
language plpgsql as $$
declare n int;
begin
  begin
    execute q;
    get diagnostics n = row_count;
  exception when others then
    raise notice 'PASS % (denied: %)', label, sqlerrm;
    return;
  end;
  if n = 0 then raise notice 'PASS % (no rows affected)', label; return; end if;
  raise exception 'FAIL [%]: statement was allowed (% rows)', label, n;
end $$;

create or replace function public.t_ok(q text, label text) returns void
language plpgsql as $$
begin
  execute q;
  raise notice 'PASS %', label;
end $$;
grant execute on function public.t_as(uuid), public.t_count(text,int,text),
  public.t_denied(text,text), public.t_ok(text,text) to authenticated, anon;

-- ── fixtures (as superuser) ──────────────────────────────────────────────────
-- Users: a=Arjun (owner of family F1), b=Priya (contributor in F1),
--        c=Rohan (contributor in F1), x=Outsider (owner of F2, also contributor in F1? no)
--        y=Dual (owner of F2, contributor in F1) — tests cross-family admin scoping.
insert into auth.users(id, email) values
 ('00000000-0000-0000-0000-00000000000a','a@test'), ('00000000-0000-0000-0000-00000000000b','b@test'),
 ('00000000-0000-0000-0000-00000000000c','c@test'), ('00000000-0000-0000-0000-0000000000ff','x@test'),
 ('00000000-0000-0000-0000-0000000000dd','y@test'), ('00000000-0000-0000-0000-0000000000ee','new@test');
insert into families(id, name) values
 ('11111111-0000-0000-0000-000000000001','F1 Sharma'), ('22222222-0000-0000-0000-000000000002','F2 Other');
-- Legacy-style profiles (as 0001-0007 created them) — 0008 backfill already ran,
-- so insert memberships explicitly to mirror the backfill for these fixtures.
insert into profiles(id, family_id, user_id, full_name, role, is_admin, profile_state) values
 ('a0000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Arjun','owner',true,'claimed'),
 ('b0000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','Priya','contributor',false,'claimed'),
 ('c0000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c','Rohan','contributor',false,'claimed'),
 ('d0000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000dd','Dual in F1','contributor',false,'claimed'),
 ('e0000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',null,'Kamala (Dadi, unclaimed)','contributor',false,'unclaimed'),
 ('f0000000-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000ff','Outsider','owner',true,'claimed'),
 ('d0000000-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000dd','Dual in F2 (owner)','owner',true,'claimed');
insert into family_memberships(family_id, user_id, profile_id, role) values
 ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','a0000000-0000-0000-0000-000000000001','owner'),
 ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','b0000000-0000-0000-0000-000000000001','contributor'),
 ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c','c0000000-0000-0000-0000-000000000001','contributor'),
 ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000dd','d0000000-0000-0000-0000-000000000001','contributor'),
 ('22222222-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000ff','f0000000-0000-0000-0000-000000000002','owner'),
 ('22222222-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000dd','d0000000-0000-0000-0000-000000000002','owner');
insert into stories(family_id, profile_id, written_version) values
 ('11111111-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001','Dadi grew up in Varanasi.'),
 ('22222222-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000002','Private F2 story.');

set role authenticated;

-- ════ A. Security corrections ════════════════════════════════════════════════
select t_as('00000000-0000-0000-0000-00000000000b');
select t_denied($$update profiles set role='owner', is_admin=true where id='b0000000-0000-0000-0000-000000000001'$$,
  'A1 contributor cannot self-promote');
select t_denied($$insert into profiles(family_id,user_id,full_name,role,is_admin) values
  ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','Me','owner',true)$$,
  'A2 contributor cannot insert an owner profile for themselves');
select t_ok($$insert into profiles(id,family_id,full_name,role,is_admin) values
  ('b0000000-0000-0000-0000-0000000000aa','11111111-0000-0000-0000-000000000001','Nani (added by Priya)','owner',true)$$,
  'A2 contributor can add an unlinked relative record');
reset role;
do $$ begin
  if (select role from profiles where id='b0000000-0000-0000-0000-0000000000aa') <> 'contributor'
     or (select is_admin from profiles where id='b0000000-0000-0000-0000-0000000000aa') then
    raise exception 'FAIL [A2]: privileged fields were not neutralised on insert';
  end if;
  raise notice 'PASS A2 privileged fields neutralised on insert';
end $$;
set role authenticated;

select t_as('00000000-0000-0000-0000-0000000000dd');   -- owner of F2, contributor of F1
select t_denied($$delete from profiles where id='a0000000-0000-0000-0000-000000000001'$$,
  'A3 admin of another family has no admin rights here');
select t_denied($$update profiles set full_name='hacked' where id='a0000000-0000-0000-0000-000000000001'$$,
  'A3 cannot edit another member''s claimed profile');
select t_denied($$update stories set family_id='22222222-0000-0000-0000-000000000002'
  where family_id='11111111-0000-0000-0000-000000000001'$$, 'A4 rows cannot be moved between families');

select t_as('00000000-0000-0000-0000-00000000000a');
select t_denied($$update families set plan='heritage', subscription_status='active'
  where id='11111111-0000-0000-0000-000000000001'$$, 'A1 even an owner cannot set billing fields');
select t_ok($$update families set name='The Sharma Family' where id='11111111-0000-0000-0000-000000000001'$$,
  'owner can rename family');

-- ════ Cross-family isolation ════════════════════════════════════════════════
select t_as('00000000-0000-0000-0000-0000000000ff');
select t_count($$select * from profiles where family_id='11111111-0000-0000-0000-000000000001'$$, 0, 'outsider sees no F1 profiles');
select t_count($$select * from stories where family_id='11111111-0000-0000-0000-000000000001'$$, 0, 'outsider sees no F1 stories');
select t_count($$select * from family_memberships where family_id='11111111-0000-0000-0000-000000000001'$$, 0, 'outsider sees no F1 memberships');
select t_denied($$insert into posts(family_id,author_user,body) values
  ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000ff','hi')$$, 'outsider cannot post into F1');

-- ════ Relationship graph ═════════════════════════════════════════════════════
select t_as('00000000-0000-0000-0000-00000000000b');
select t_ok($$insert into relationships(family_id,from_profile,to_profile,type,created_by) values
  ('11111111-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','parent','00000000-0000-0000-0000-00000000000b')$$,
  'member records a relationship (unverified)');
select t_denied($$insert into relationships(family_id,from_profile,to_profile,type,created_by) values
  ('11111111-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000002','parent','00000000-0000-0000-0000-00000000000b')$$,
  'cannot link a person from another family');
select t_denied($$insert into relationships(family_id,from_profile,to_profile,type,status,created_by) values
  ('11111111-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001','sibling','verified','00000000-0000-0000-0000-00000000000b')$$,
  'non-participant contributor cannot mark a relationship verified');
select t_as('00000000-0000-0000-0000-0000000000ff');
select t_count($$select * from relationships$$, 0, 'outsider sees no F1 relationships');

-- ════ Posts and audiences ════════════════════════════════════════════════════
select t_as('00000000-0000-0000-0000-00000000000a');
select t_ok($$insert into family_groups(id,family_id,name,created_by) values
  ('99999999-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','Cousins','00000000-0000-0000-0000-00000000000a')$$, 'create group');
select t_ok($$insert into group_members(group_id,user_id) values ('99999999-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c')$$, 'group admin adds Rohan');
select t_denied($$insert into group_members(group_id,user_id) values ('99999999-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000ff')$$, 'cannot add a non-family user to a group');
select t_ok($$insert into posts(id,family_id,author_user,body) values
  ('70000000-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Family post')$$, 'family post');
select t_ok($$insert into posts(id,family_id,author_user,body,audience,group_id) values
  ('70000000-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Cousins only','group','99999999-0000-0000-0000-000000000001')$$, 'group post');
select t_ok($$insert into posts(id,family_id,author_user,body,audience) values
  ('70000000-0000-0000-0000-000000000003','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Just for Priya','members')$$, 'selected-members post');
select t_ok($$insert into post_audience_members(post_id,user_id) values ('70000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-00000000000b')$$, 'add Priya to audience');
select t_ok($$insert into posts(id,family_id,author_user,body,scheduled_for) values
  ('70000000-0000-0000-0000-000000000004','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Scheduled', now() + interval '2 days')$$, 'scheduled post');
select t_ok($$insert into posts(id,family_id,author_user,body,kind,expires_at) values
  ('70000000-0000-0000-0000-000000000005','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Old 24h update','update24h', now() - interval '1 hour')$$, 'expired 24h update');
select t_ok($$insert into posts(id,family_id,author_user,body,pinned,kind) values
  ('70000000-0000-0000-0000-000000000006','11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Reunion on 26 Jan!',true,'announcement')$$, 'owner pins an announcement');
select t_count($$select * from posts$$, 6, 'author sees all own posts incl. scheduled/expired');

select t_as('00000000-0000-0000-0000-00000000000b');  -- Priya: not in Cousins group
select t_count($$select * from posts$$, 3, 'Priya sees family + her members-only + pinned (not group/scheduled/expired)');
select t_denied($$insert into posts(family_id,author_user,body,pinned) values
  ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','pin me',true)$$, 'contributor cannot pin');
select t_denied($$insert into comments(post_id,author_user,body) values
  ('70000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000b','sneaky')$$, 'cannot comment on a post you cannot see');
select t_ok($$insert into comments(id,post_id,author_user,body) values
  ('c1000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','Love this!')$$, 'comment');
select t_ok($$insert into comments(post_id,parent_id,author_user,body) values
  ('70000000-0000-0000-0000-000000000001','c1000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','Nested reply')$$, 'nested reply');
select t_ok($$insert into reactions(post_id,user_id,kind) values ('70000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','proud')$$, 'react');
select t_denied($$insert into reactions(post_id,user_id,kind) values ('70000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','love')$$, 'cannot react as someone else');
select t_denied($$update posts set body='edited by Priya' where id='70000000-0000-0000-0000-000000000001'$$, 'cannot edit someone else''s post');

select t_as('00000000-0000-0000-0000-00000000000c');  -- Rohan: in Cousins
select t_count($$select * from posts$$, 3, 'Rohan sees family + group + pinned (not Priya-only)');

select t_as('00000000-0000-0000-0000-0000000000ff');
select t_count($$select * from posts$$, 0, 'outsider sees no F1 posts');
select t_count($$select * from comments$$, 0, 'outsider sees no F1 comments');
select t_count($$select * from reactions$$, 0, 'outsider sees no F1 reactions');

-- ════ Blocking ═══════════════════════════════════════════════════════════════
select t_as('00000000-0000-0000-0000-00000000000c');
select t_ok($$insert into user_blocks(blocker,blocked) values ('00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000b')$$, 'Rohan blocks Priya');
select t_count($$select * from comments$$, 0, 'blocker no longer sees the blocked person''s comments');
select t_as('00000000-0000-0000-0000-00000000000b');
select t_count($$select * from user_blocks$$, 0, 'blocked person cannot see the block list');

-- ════ Messaging ══════════════════════════════════════════════════════════════
select t_denied($$select start_direct_conversation('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c')$$, 'cannot start a DM with someone who blocked you');
select t_denied($$select start_direct_conversation('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000ff')$$, 'cannot DM a non-family user');
select t_denied($$insert into conversations(family_id,kind,created_by) values ('11111111-0000-0000-0000-000000000001','direct','00000000-0000-0000-0000-00000000000b')$$, 'direct conversations only via the checked function');
select t_ok($$select start_direct_conversation('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a')$$, 'Priya starts a DM with Arjun');
select t_ok($$insert into messages(conversation_id,sender_user,body)
  select id,'00000000-0000-0000-0000-00000000000b','Hi bhaiya' from conversations limit 1$$, 'send message');
select t_count($$select * from messages$$, 1, 'sender sees message');
select t_as('00000000-0000-0000-0000-00000000000a');
select t_count($$select * from messages$$, 1, 'recipient sees message');
select t_denied($$update messages set body='tampered' where sender_user='00000000-0000-0000-0000-00000000000b'$$, 'cannot edit someone else''s message');
select t_as('00000000-0000-0000-0000-00000000000c');
select t_count($$select * from messages$$, 0, 'non-participant family member sees no DMs');
select t_count($$select * from conversations$$, 0, 'non-participant sees no conversations');
select t_as('00000000-0000-0000-0000-0000000000ff');
select t_count($$select * from messages$$, 0, 'outsider sees no messages');

-- ════ Invitations ════════════════════════════════════════════════════════════
reset role;
insert into invites(family_id, token, role, profile_id) values
 ('11111111-0000-0000-0000-000000000001','tok-valid','contributor','e0000000-0000-0000-0000-000000000001');
insert into invites(family_id, token, expires_at) values
 ('11111111-0000-0000-0000-000000000001','tok-expired', now() - interval '1 day');
set role authenticated;
select t_as('00000000-0000-0000-0000-0000000000ee');
select t_count($$select * from invites$$, 0, 'non-member cannot list invite tokens');
select t_denied($$select accept_invite('tok-expired')$$, 'expired invite rejected');
select t_denied($$select accept_invite('no-such-token')$$, 'unknown invite rejected with the same generic error');
select t_ok($$select accept_invite('tok-valid')$$, 'valid invite accepted');
select t_count($$select * from profiles where id='e0000000-0000-0000-0000-000000000001' and user_id='00000000-0000-0000-0000-0000000000ee'$$, 1, 'invite claimed the named unclaimed profile');
select t_count($$select * from posts$$, 2, 'new member now sees family posts (family + pinned)');
select t_denied($$select accept_invite('tok-valid')$$, 'invite cannot be reused');
select t_as('00000000-0000-0000-0000-00000000000b');
select t_count($$select * from invites$$, 0, 'contributor cannot read invite tokens they did not create');

-- ════ Audit log ══════════════════════════════════════════════════════════════
select t_denied($$insert into audit_logs(action) values ('forged')$$, 'clients cannot write audit logs');
select t_as('00000000-0000-0000-0000-00000000000a');
select t_count($$select * from audit_logs where action='invite.accepted'$$, 1, 'owner sees invite acceptance in audit log');

-- ════ Notifications ══════════════════════════════════════════════════════════
reset role;
insert into notifications(user_id, kind) values ('00000000-0000-0000-0000-00000000000a','comment');
set role authenticated;
select t_as('00000000-0000-0000-0000-00000000000b');
select t_count($$select * from notifications$$, 0, 'cannot read other users'' notifications');

reset role;
\echo 'ALL RLS TESTS PASSED'
