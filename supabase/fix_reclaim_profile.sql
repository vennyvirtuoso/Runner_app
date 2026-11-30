-- =============================================================================
-- Migration: Reclaim Existing War Rooms on Re-Login (Paste in Supabase SQL Editor)
-- Fixes returning students (like Nachiketa) not seeing rooms created in an
-- earlier anonymous session or on another browser/device.
-- =============================================================================

alter table public.profiles
  add column if not exists access_pin text not null default '';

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
