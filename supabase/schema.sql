-- =============================================================================
-- IIT Placement Runner App — Supabase PostgreSQL + Realtime Schema
-- Paste this entire file into your Supabase Project -> SQL Editor -> Run.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text default '',
  hostel_or_dept text default '',
  access_pin text not null default '',
  created_at timestamptz not null default now()
);

-- 2. Candidate War Rooms (Squads)
create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  invite_code text not null unique,
  status text not null default 'FREE'
    check (status in ('FREE', 'IN_INTERVIEW', 'ON_THE_WAY', 'BREAK', 'DONE')),
  current_company text not null default '',
  current_round text not null default '',
  current_location text not null default '',
  status_note text not null default '',
  status_started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_squads_candidate on public.squads(candidate_id);
create index if not exists idx_squads_invite_code on public.squads(invite_code);

-- 3. Squad Members (Candidate + Runners)
create table if not exists public.squad_members (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('CANDIDATE', 'RUNNER')),
  runner_note text not null default '',
  joined_at timestamptz not null default now(),
  unique (squad_id, user_id)
);

create index if not exists idx_squad_members_user on public.squad_members(user_id);
create index if not exists idx_squad_members_squad on public.squad_members(squad_id);

-- 4. Candidate Priority Shortlist
create table if not exists public.shortlist_companies (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  priority_rank int not null default 1,
  company_name text not null,
  slot_label text not null default 'Day 1 · Slot 1',
  default_venue text not null default '',
  poc_phone text not null default '',
  status text not null default 'WAITING'
    check (status in ('WAITING', 'IN_PROGRESS', 'COMPLETED', 'OFFER', 'REJECTED')),
  created_at timestamptz not null default now()
);

create index if not exists idx_shortlist_squad on public.shortlist_companies(squad_id, priority_rank);

-- 5. Structured Interview Call Cards
create table if not exists public.call_logs (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  claimed_by uuid references public.profiles(id) on delete set null,
  company_name text not null,
  round_name text not null default 'R1',
  venue text not null default '',
  poc_contact text not null default '',
  urgency text not null default 'IMMEDIATE'
    check (urgency in ('IMMEDIATE', 'SCHEDULED', 'INFO')),
  scheduled_time text not null default '',
  message text not null,
  state text not null default 'PENDING'
    check (state in ('PENDING', 'SEEN', 'HEADING_THERE', 'RESOLVED', 'DISMISSED')),
  created_during_interview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  seen_at timestamptz
);

create index if not exists idx_call_logs_squad on public.call_logs(squad_id, created_at desc);

-- 6. Activity / Quick-Ping Timeline
create table if not exists public.activity_feed (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('STATUS_CHANGE', 'CALL_LOG', 'PING')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_feed_squad on public.activity_feed(squad_id, created_at desc);

-- 7. Pre-Added Runners (Candidate adds runner names/phones before they join via link)
create table if not exists public.pending_runners (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  name text not null,
  phone text not null default '',
  runner_note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_pending_runners_squad on public.pending_runners(squad_id);

-- =============================================================================
-- Helper Functions & Row-Level Security (RLS)
-- =============================================================================

create or replace function public.is_squad_member(p_squad_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.squad_members
    where squad_id = p_squad_id and user_id = auth.uid()
  );
$$;

-- Safe RPC to join a squad via 6-char invite code without leaking all squads
create or replace function public.join_squad_by_code(
  p_invite_code text,
  p_runner_note text default ''
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_squad_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select id into v_squad_id
  from public.squads
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_squad_id is null then
    raise exception 'Invalid squad code';
  end if;

  insert into public.squad_members (squad_id, user_id, role, runner_note)
  values (v_squad_id, auth.uid(), 'RUNNER', coalesce(p_runner_note, ''))
  on conflict (squad_id, user_id) do update
    set runner_note = excluded.runner_note;

  return v_squad_id;
end;
$$;

-- Reclaim existing War Rooms & memberships when a student signs in again on a new session/device
create or replace function public.claim_or_create_profile(
  p_name text,
  p_phone text default '',
  p_hostel_or_dept text default '',
  p_pin text default ''
)
returns table (
  id uuid,
  name text,
  phone text,
  hostel_or_dept text
)
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_phone text := trim(coalesce(p_phone, ''));
  v_dept text := trim(coalesce(p_hostel_or_dept, ''));
  v_pin text := trim(coalesce(p_pin, ''));
  v_old record;
  v_final_phone text := v_phone;
  v_final_dept text := v_dept;
  v_final_pin text := v_pin;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if v_name = '' then
    raise exception 'Name is required';
  end if;

  -- Verify PIN against any existing profile with the same name
  for v_old in
    select p.id, p.phone, p.hostel_or_dept, p.access_pin
    from public.profiles p
    where lower(trim(p.name)) = lower(v_name)
      and p.id <> v_uid
  loop
    if coalesce(v_old.access_pin, '') <> '' then
      if v_pin = '' then
        raise exception 'This name is protected by a 4-digit PIN. Enter your PIN to open your War Room.';
      elsif v_old.access_pin <> v_pin then
        raise exception 'Incorrect 4-digit PIN for %. Please try again.', v_name;
      end if;
    end if;

    if v_final_phone = '' and coalesce(v_old.phone, '') <> '' then
      v_final_phone := v_old.phone;
    end if;
    if v_final_dept = '' and coalesce(v_old.hostel_or_dept, '') <> '' then
      v_final_dept := v_old.hostel_or_dept;
    end if;
    if v_final_pin = '' and coalesce(v_old.access_pin, '') <> '' then
      v_final_pin := v_old.access_pin;
    end if;
  end loop;

  -- Ensure current auth user has a profile row before migrating FKs
  insert into public.profiles (id, name, phone, hostel_or_dept, access_pin)
  values (v_uid, v_name, v_final_phone, v_final_dept, v_final_pin)
  on conflict (id) do update
    set name = excluded.name,
        phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
        hostel_or_dept = case when excluded.hostel_or_dept <> '' then excluded.hostel_or_dept else public.profiles.hostel_or_dept end,
        access_pin = case when excluded.access_pin <> '' then excluded.access_pin else public.profiles.access_pin end;

  -- Migrate all squads, memberships, calls, and feed history from prior sessions with the same name
  for v_old in
    select p.id
    from public.profiles p
    where lower(trim(p.name)) = lower(v_name)
      and p.id <> v_uid
  loop
    update public.squads
      set candidate_id = v_uid
      where candidate_id = v_old.id;

    insert into public.squad_members (squad_id, user_id, role, runner_note, joined_at)
    select sm.squad_id, v_uid, sm.role, sm.runner_note, sm.joined_at
    from public.squad_members sm
    where sm.user_id = v_old.id
    on conflict (squad_id, user_id) do update
      set role = case
        when public.squad_members.role = 'CANDIDATE' or excluded.role = 'CANDIDATE'
        then 'CANDIDATE'
        else public.squad_members.role
      end,
      runner_note = case
        when length(trim(public.squad_members.runner_note)) > 0
        then public.squad_members.runner_note
        else excluded.runner_note
      end;

    delete from public.squad_members where user_id = v_old.id;

    update public.call_logs set created_by = v_uid where created_by = v_old.id;
    update public.call_logs set claimed_by = v_uid where claimed_by = v_old.id;
    update public.activity_feed set actor_id = v_uid where actor_id = v_old.id;

    delete from public.profiles where id = v_old.id;
  end loop;

  return query
    select p.id, p.name, coalesce(p.phone, ''), coalesce(p.hostel_or_dept, '')
    from public.profiles p
    where p.id = v_uid;
end;
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.squads enable row level security;
alter table public.squad_members enable row level security;
alter table public.shortlist_companies enable row level security;
alter table public.call_logs enable row level security;
alter table public.activity_feed enable row level security;
alter table public.pending_runners enable row level security;

-- Profiles policies
create policy "Users can view profiles of shared squad members"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.squad_members m1
      join public.squad_members m2 on m1.squad_id = m2.squad_id
      where m1.user_id = auth.uid() and m2.user_id = profiles.id
    )
  );

create policy "Users can upsert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

-- Squads policies
create policy "Members can view their squads"
  on public.squads for select
  using (candidate_id = auth.uid() or public.is_squad_member(id));

create policy "Authenticated users can create a squad as candidate"
  on public.squads for insert
  with check (candidate_id = auth.uid());

create policy "Candidate can update their squad status"
  on public.squads for update
  using (candidate_id = auth.uid());

create policy "Candidate can delete their squad"
  on public.squads for delete
  using (candidate_id = auth.uid());

-- Squad Members policies
create policy "Members can view squad roster"
  on public.squad_members for select
  using (public.is_squad_member(squad_id));

create policy "Candidate adds self on squad creation"
  on public.squad_members for insert
  with check (user_id = auth.uid());

create policy "Members can update own runner note"
  on public.squad_members for update
  using (user_id = auth.uid());

create policy "Candidate can remove runners or member can leave"
  on public.squad_members for delete
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.squads s
      where s.id = squad_members.squad_id and s.candidate_id = auth.uid()
    )
  );

-- Shortlist policies
create policy "Squad members can view shortlist"
  on public.shortlist_companies for select
  using (public.is_squad_member(squad_id));

create policy "Candidate can manage shortlist"
  on public.shortlist_companies for all
  using (
    exists (
      select 1 from public.squads s
      where s.id = shortlist_companies.squad_id and s.candidate_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.squads s
      where s.id = shortlist_companies.squad_id and s.candidate_id = auth.uid()
    )
  );

-- Call Logs policies
create policy "Squad members can view call logs"
  on public.call_logs for select
  using (public.is_squad_member(squad_id));

create policy "Squad members can create call logs"
  on public.call_logs for insert
  with check (public.is_squad_member(squad_id) and created_by = auth.uid());

create policy "Squad members can update call logs"
  on public.call_logs for update
  using (public.is_squad_member(squad_id));

-- Activity Feed policies
create policy "Squad members can view activity feed"
  on public.activity_feed for select
  using (public.is_squad_member(squad_id));

create policy "Squad members can post to activity feed"
  on public.activity_feed for insert
  with check (public.is_squad_member(squad_id) and actor_id = auth.uid());

-- Pending Runners policies
create policy "Squad members can view pre-added runners"
  on public.pending_runners for select
  using (public.is_squad_member(squad_id));

create policy "Candidate can manage pre-added runners"
  on public.pending_runners for all
  using (
    exists (
      select 1 from public.squads s
      where s.id = pending_runners.squad_id and s.candidate_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.squads s
      where s.id = pending_runners.squad_id and s.candidate_id = auth.uid()
    )
  );

-- =============================================================================
-- Enable Supabase Realtime for live War Room sync
-- =============================================================================
alter publication supabase_realtime add table public.squads;
alter publication supabase_realtime add table public.squad_members;
alter publication supabase_realtime add table public.shortlist_companies;
alter publication supabase_realtime add table public.call_logs;
alter publication supabase_realtime add table public.activity_feed;
alter publication supabase_realtime add table public.pending_runners;
