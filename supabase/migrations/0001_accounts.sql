-- Redline Riot: optional accounts. Run once in the SQL editor of a Supabase project (or with `supabase db push`).
-- Rule: the browser holds only the public key, so every table is closed unless a policy below opens it. Visitors without an account can do nothing here.
begin;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,16}$'),
  name text not null default '' check (char_length(name) <= 24),
  avatar int not null default 0 check (avatar between 0 and 999),
  title text not null default 'title:0' check (char_length(title) <= 40),
  level int not null default 1 check (level between 1 and 100), -- told by the player's own browser: fine among friends, no proof of anything
  privacy text not null default 'everyone' check (privacy in ('everyone', 'friends', 'nobody')), -- who can find this player
  created_at timestamptz not null default now()
);
create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  rev bigint not null default 1 check (rev > 0),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  updated_at timestamptz not null default now()
);
-- One row per pair, the smaller id first, so there can never be two answers to "are we friends".
create table public.friendships (
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  asked_by uuid not null, status text not null default 'asked' check (status in ('asked', 'friends')),
  at timestamptz not null default now(),
  primary key (a, b), check (a < b), check (asked_by in (a, b))
);
create index friendships_b on public.friendships (b);
create table public.blocks (
  who uuid not null references public.profiles on delete cascade, whom uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(), primary key (who, whom), check (who <> whom)
);
create index blocks_whom on public.blocks (whom);
create table public.presence (
  user_id uuid primary key references public.profiles on delete cascade,
  state text not null default 'garage' check (state in ('garage', 'room', 'race')),
  room text check (room ~ '^[A-Z2-9]{5}$'), seen_at timestamptz not null default now()
);
create table public.invites (
  from_id uuid not null references public.profiles on delete cascade, to_id uuid not null references public.profiles on delete cascade,
  room text not null check (room ~ '^[A-Z2-9]{5}$'), at timestamptz not null default now(), primary key (from_id, to_id)
);
create index invites_to on public.invites (to_id);
create table public.records (
  user_id uuid not null references public.profiles on delete cascade,
  board text not null check (board ~ '^(lap:[a-z]{2,16}|level|stars)$'), value numeric not null check (value > 0 and value < 1e7),
  car int not null default 0 check (car between 0 and 999), at timestamptz not null default now(), primary key (user_id, board)
);

-- Questions the policies ask. They run with the owner's rights, so they see rows the player may not, and answer only yes or no.
create schema if not exists private;
create function private.friends(x uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships f where f.status = 'friends' and f.a = least(x, (select auth.uid())) and f.b = greatest(x, (select auth.uid()))) $$;
create function private.linked(x uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships f where f.a = least(x, (select auth.uid())) and f.b = greatest(x, (select auth.uid()))) $$;
create function private.blocked(x uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (who = x and whom = (select auth.uid())) or (who = (select auth.uid()) and whom = x)) $$;
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

alter table public.profiles enable row level security;
alter table public.saves enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.presence enable row level security;
alter table public.invites enable row level security;
alter table public.records enable row level security;
revoke all on public.profiles, public.saves, public.friendships, public.blocks, public.presence, public.invites, public.records from anon, authenticated;
grant select, insert, update on public.profiles, public.saves, public.presence, public.records to authenticated;
grant select on public.friendships to authenticated;
grant select, insert, delete on public.blocks, public.invites to authenticated;
grant update on public.invites to authenticated;

create policy "see players" on public.profiles for select to authenticated using (id = (select auth.uid()) or (not private.blocked(id) and (privacy = 'everyone' or private.linked(id))));
create policy "make own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "change own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own save: read" on public.saves for select to authenticated using (user_id = (select auth.uid()));
create policy "own save: first" on public.saves for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own save: next" on public.saves for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own friendships" on public.friendships for select to authenticated using ((select auth.uid()) in (a, b)); -- written only by the functions below
create policy "own blocks: read" on public.blocks for select to authenticated using (who = (select auth.uid()));
create policy "own blocks: add" on public.blocks for insert to authenticated with check (who = (select auth.uid()));
create policy "own blocks: lift" on public.blocks for delete to authenticated using (who = (select auth.uid()));
create policy "friends see where I am" on public.presence for select to authenticated using (user_id = (select auth.uid()) or private.friends(user_id));
create policy "say where I am" on public.presence for insert to authenticated with check (user_id = (select auth.uid()));
create policy "say where I am now" on public.presence for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "my invitations" on public.invites for select to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "invite friends" on public.invites for insert to authenticated with check (from_id = (select auth.uid()) and private.friends(to_id));
create policy "invite again" on public.invites for update to authenticated using (from_id = (select auth.uid())) with check (from_id = (select auth.uid()) and private.friends(to_id));
create policy "invitation done" on public.invites for delete to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "friends compare" on public.records for select to authenticated using (user_id = (select auth.uid()) or private.friends(user_id));
create policy "own records: first" on public.records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own records: next" on public.records for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- A record only gets better: laps down, everything else up. Time stamps come from the server.
create function private.better() returns trigger language plpgsql set search_path = '' as $$ begin
  if tg_op = 'UPDATE' and (case when new.board like 'lap:%' then new.value >= old.value else new.value <= old.value end) then return null; end if; new.at := now(); return new; end $$;
create trigger better before insert or update on public.records for each row execute function private.better();
create function private.stamp() returns trigger language plpgsql set search_path = '' as $$ begin
  if tg_table_name = 'saves' then new.updated_at := now(); if tg_op = 'UPDATE' and new.rev <> old.rev + 1 then raise exception 'rev'; end if; elsif tg_table_name = 'presence' then new.seen_at := now(); else new.at := now(); end if; return new; end $$;
create trigger stamp before insert or update on public.saves for each row execute function private.stamp();
create trigger stamp before insert or update on public.presence for each row execute function private.stamp();
create trigger stamp before insert or update on public.invites for each row execute function private.stamp();
create function private.part() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  delete from public.friendships where a = least(new.who, new.whom) and b = greatest(new.who, new.whom); delete from public.invites where (from_id, to_id) in ((new.who, new.whom), (new.whom, new.who)); return new; end $$;
create trigger part after insert on public.blocks for each row execute function private.part();

-- Asking, accepting, declining and ending a friendship. Nobody learns that they were blocked: it looks like an unknown player.
create function public.friend_ask(their_handle text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.profiles; f public.friendships; begin
  if me is null or not exists (select 1 from public.profiles where id = me) then return 'profile'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0)); -- the count below must not be raced
  select * into t from public.profiles where handle = lower(trim(their_handle)); if t.id = me then return 'self'; end if;
  if t.id is null or private.blocked(t.id) then return 'unknown'; end if;
  select * into f from public.friendships where a = least(me, t.id) and b = greatest(me, t.id);
  if f.status = 'friends' then return 'friends'; end if;
  if f.asked_by = t.id then update public.friendships set status = 'friends', at = now() where a = f.a and b = f.b; return 'friends'; end if;
  if f.asked_by = me then return 'asked'; end if; if t.privacy = 'nobody' then return 'unknown'; end if;
  if (select count(*) from public.friendships where asked_by = me and status = 'asked') >= 20 or (select count(*) from public.friendships where me in (a, b)) >= 200 then return 'many'; end if;
  insert into public.friendships (a, b, asked_by) values (least(me, t.id), greatest(me, t.id), me) on conflict do nothing; return 'asked'; end $$;
create function public.friend_answer(them uuid, yes boolean) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); begin
  if yes then update public.friendships set status = 'friends', at = now() where a = least(me, them) and b = greatest(me, them) and asked_by = them and status = 'asked' and not private.blocked(them);
  else delete from public.friendships where a = least(me, them) and b = greatest(me, them); end if; return found; end $$;
-- Everything about this account, gone. The browser's own copy of the progress stays with the player.
create function public.account_delete() returns void language sql security definer set search_path = '' as $$ delete from auth.users where id = (select auth.uid()) $$;
revoke all on function public.friend_ask(text), public.friend_answer(uuid, boolean), public.account_delete() from public, anon;
grant execute on function public.friend_ask(text), public.friend_answer(uuid, boolean), public.account_delete() to authenticated;
commit;
