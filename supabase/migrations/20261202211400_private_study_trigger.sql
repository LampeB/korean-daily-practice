-- Derived state writes belong to a protected trigger, not to the web client.
create schema if not exists korean_internal;
revoke all on schema korean_internal from public,anon,authenticated;
create or replace function korean_internal.korean_update_vocab_study()
returns trigger language plpgsql security definer
set search_path = ''
as $$
declare
  last_at timestamptz;
  prior_streak integer;
  new_streak integer;
  next_days integer;
begin
  -- The function is called only by a database trigger; enforce the JWT owner when present.
  if (select auth.uid()) is not null and (select auth.uid()) <> new.user_id then
    raise exception 'Owner mismatch' using errcode='42501';
  end if;
  insert into public.korean_vocab_study_state (user_id,source_type,source_id)
  values(new.user_id,new.source_type,new.source_id)
  on conflict do nothing;
  select s.last_studied_at, s.consecutive_successes into last_at,prior_streak
  from public.korean_vocab_study_state s
  where s.user_id=new.user_id and s.source_type=new.source_type and s.source_id=new.source_id
  for update;

  if new.is_correct and not new.used_help then
    -- Several right answers within one calendar day don't imply durable retention.
    new_streak := coalesce(prior_streak,0) +
      case when last_at is null or last_at::date<new.studied_at::date then 1 else 0 end;
    next_days := case when new_streak<=1 then 1 when new_streak=2 then 3
      when new_streak=3 then 7 when new_streak=4 then 14 else 30 end;
  else
    new_streak:=0;
    next_days:=1;
  end if;

  update public.korean_vocab_study_state set
    attempts=attempts+1,
    successes=successes+case when new.is_correct then 1 else 0 end,
    failures=failures+case when new.is_correct then 0 else 1 end,
    helped_attempts=helped_attempts+case when new.used_help then 1 else 0 end,
    consecutive_successes=new_streak,
    interval_days=next_days,
    due_on=new.studied_at::date+next_days,
    first_studied_at=coalesce(first_studied_at,new.studied_at),
    last_studied_at=new.studied_at,
    updated_at=now()
  where user_id=new.user_id and source_type=new.source_type and source_id=new.source_id;
  return new;
end $$;

revoke all on function korean_internal.korean_update_vocab_study() from public,anon,authenticated;
drop trigger if exists korean_vocab_record_study on public.korean_vocab_study_attempts;
create trigger korean_vocab_record_study after insert on public.korean_vocab_study_attempts
for each row execute function korean_internal.korean_update_vocab_study();
drop function if exists public.korean_update_vocab_study();
