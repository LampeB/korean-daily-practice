-- #23: official NIKL 2003 learner list, level A (982 entries).
-- Data inserted from NIKL-derived verified TSV via authorized import, never user claims.
-- Original source 국립국어원 (NIKL), KOGL Type 1 (attribution).
create table if not exists public.korean_nikl_lexicon (
  entry_id text primary key,
  word_original text not null,
  word_surface text not null,
  part_of_speech text not null,
  explanation_ko text,
  hanja text,
  frequency_rank integer check (frequency_rank is null or frequency_rank>0),
  nikl_stage text not null default 'A' check (nikl_stage='A'),
  source_name text not null default '국립국어원, 한국어 학습용 어휘 목록 (2003)',
  source_url text not null default 'https://www.korean.go.kr/front/etcData/etcDataView.do?etc_seq=71',
  source_license text not null default 'KOGL Type 1 (attribution)',
  imported_at timestamptz not null default now(),
  unique(word_original,part_of_speech)
);
create index if not exists korean_nikl_surface_idx on public.korean_nikl_lexicon(word_surface);
alter table public.korean_nikl_lexicon enable row level security;
revoke all on public.korean_nikl_lexicon from anon, authenticated;
grant select on public.korean_nikl_lexicon to authenticated;
grant all on public.korean_nikl_lexicon to service_role;
create policy "authenticated users may read official NIKL reference"
on public.korean_nikl_lexicon for select to authenticated
using ((select auth.uid()) is not null);

-- Self-study attempts do not constitute tutor-validated mastery.
-- No service_role key is ever placed on the frontend.
create table if not exists public.korean_vocab_study_attempts (
  attempt_id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check(source_type in ('candidate','nikl')),
  source_id text not null,
  direction text not null check(direction in ('KO_FR','FR_KO')),
  answer_text text not null,
  is_correct boolean not null,
  used_help boolean not null default false,
  studied_at timestamptz not null default now()
);
create index if not exists korean_vocab_attempts_owner_recent_idx
on public.korean_vocab_study_attempts(user_id,studied_at desc);
alter table public.korean_vocab_study_attempts enable row level security;
revoke all on public.korean_vocab_study_attempts from anon,authenticated;
grant select,insert on public.korean_vocab_study_attempts to authenticated;
grant all on public.korean_vocab_study_attempts to service_role;
grant usage,select on sequence public.korean_vocab_study_attempts_attempt_id_seq to authenticated;
create policy "learner reads their own vocabulary practice"
on public.korean_vocab_study_attempts for select to authenticated
using ((select auth.uid())=user_id);
create policy "learner inserts their own vocabulary practice"
on public.korean_vocab_study_attempts for insert to authenticated
with check (
 (select auth.uid())=user_id
 and (
   (source_type='candidate' and exists(
     select 1 from public.korean_vocab_candidates c
     where c.user_id=user_id and c.candidate_id=source_id
   ))
   or (source_type='nikl' and exists(
     select 1 from public.korean_nikl_lexicon n where n.entry_id=source_id
   ))
 )
);

create table if not exists public.korean_vocab_study_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check(source_type in ('candidate','nikl')),
  source_id text not null,
  attempts integer not null default 0,
  successes integer not null default 0,
  failures integer not null default 0,
  helped_attempts integer not null default 0,
  consecutive_successes integer not null default 0,
  interval_days integer not null default 1,
  due_on date,
  first_studied_at timestamptz,
  last_studied_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,source_type,source_id),
  check (attempts>=0 and successes>=0 and failures>=0 and helped_attempts>=0 and consecutive_successes>=0),
  check (interval_days between 1 and 365)
);
create index if not exists korean_vocab_study_due_idx
on public.korean_vocab_study_state(user_id,due_on);
alter table public.korean_vocab_study_state enable row level security;
revoke all on public.korean_vocab_study_state from anon,authenticated;
grant select on public.korean_vocab_study_state to authenticated;
grant all on public.korean_vocab_study_state to service_role;
create policy "learner reads their own vocabulary study state"
on public.korean_vocab_study_state for select to authenticated
using ((select auth.uid())=user_id);

-- Only trigger updates the derived state; independent after-day recalls extend intervals.
create or replace function public.korean_update_vocab_study()
returns trigger language plpgsql
set search_path = ''
as $$
declare
  last_at timestamptz;
  prior_streak integer;
  new_streak integer;
  next_days integer;
begin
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
revoke all on function public.korean_update_vocab_study() from public,anon,authenticated;
drop trigger if exists korean_vocab_record_study on public.korean_vocab_study_attempts;
create trigger korean_vocab_record_study
after insert on public.korean_vocab_study_attempts
for each row execute function public.korean_update_vocab_study();
