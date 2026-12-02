-- #19: per-user learning history and mastery. This file contains schema ONLY.
-- Import legacy evidence privately through the Supabase connector, never via public GitHub.
create table if not exists public.korean_learning_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  item_type text not null check (item_type in ('grammar','vocabulary')),
  category text,
  expression text not null,
  meaning text,
  first_attestation text,
  source_status text not null,
  teaching_stage text not null check (teaching_stage in ('not_taught','mentioned','introduced','practiced','uncertain')),
  source_notes text,
  source_coverage text,
  source_statistics jsonb not null default '{}'::jsonb,
  source_tab text not null,
  source_row integer not null check (source_row > 0),
  imported_at timestamptz not null default now(),
  primary key(user_id,item_id),
  constraint korean_item_id_format check (item_id ~ '^(G[0-9]{2}|V[0-9]{3})$')
);
create table if not exists public.korean_lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_number integer not null check (lesson_number > 0),
  module_number integer not null check (module_number > 0),
  title text not null,
  source_status text not null,
  source_details text,
  source_limitations text,
  mastery_level smallint check (mastery_level between 0 and 5),
  last_assessed_at timestamptz,
  source_row integer,
  imported_at timestamptz not null default now(),
  primary key(user_id,lesson_number)
);
create table if not exists public.korean_learning_evidence (
  user_id uuid not null references auth.users(id) on delete cascade,
  source_key text not null,
  source_row integer,
  event_key text,
  lesson_ref text,
  exercise_ref text,
  item_id text not null,
  classification text not null,
  answer_text text,
  note_text text,
  source_text text,
  observed_on date,
  imported_at timestamptz not null default now(),
  primary key(user_id,source_key),
  foreign key(user_id,item_id) references public.korean_learning_items(user_id,item_id)
);
create index if not exists korean_evidence_item_idx
  on public.korean_learning_evidence(user_id,item_id);
create table if not exists public.korean_item_mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  mastery_level smallint check (mastery_level between 0 and 5),
  independent_successes integer not null default 0 check (independent_successes >= 0),
  assisted_successes integer not null default 0 check (assisted_successes >= 0),
  knowledge_errors integer not null default 0 check (knowledge_errors >= 0),
  last_independent_success_at timestamptz,
  last_evaluated_at timestamptz,
  last_verdict text,
  assessment_note text,
  updated_at timestamptz not null default now(),
  primary key(user_id,item_id),
  foreign key(user_id,item_id) references public.korean_learning_items(user_id,item_id)
);
create table if not exists public.korean_review_plan (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  priority text not null default 'Routine',
  reason text,
  initial_review_hint text,
  later_review_hint text,
  goal text,
  due_on date,
  interval_days integer check (interval_days is null or interval_days >= 1),
  last_review_on date,
  updated_at timestamptz not null default now(),
  primary key(user_id,item_id),
  foreign key(user_id,item_id) references public.korean_learning_items(user_id,item_id)
);
create index if not exists korean_reviews_due_idx
  on public.korean_review_plan(user_id,due_on);
create table if not exists public.korean_corrections (
  correction_id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  question_id text not null,
  attempt_index integer not null default 1 check (attempt_index >= 1),
  response_text text,
  reference_answer text,
  verdict text not null check (verdict in ('correct','correct_with_help','knowledge_error','spelling_error','probable_typo','inconclusive','not_evaluable')),
  used_help boolean,
  item_ids text[] not null default '{}'::text[],
  error_tags text[] not null default '{}'::text[],
  teacher_note text,
  corrected_at timestamptz not null default now(),
  unique(user_id,session_id,question_id,attempt_index)
);
create index if not exists korean_corrections_recent_idx
  on public.korean_corrections(user_id,corrected_at desc);

-- The student may READ only their own progress. All pedagogical writes
-- are privileged and do not originate from the public exercise website.
do $$
declare t text;
begin
  foreach t in array array['korean_learning_items','korean_lesson_progress','korean_learning_evidence',
    'korean_item_mastery','korean_review_plan','korean_corrections']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('grant all on public.%I to service_role',t);
    execute format(
      'create policy "owner reads own pedagogy" on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t
    );
  end loop;
end $$;

-- The teacher inserts a reviewed correction, not an unreviewed browser answer.
-- A successful answer with help cannot increase independent mastery.
-- Multiple correct answers on the same day do not artificially raise mastery.
-- Typo, ambiguous and non-evaluable verdicts do not penalize mastery.
create or replace function public.korean_apply_correction()
returns trigger language plpgsql
set search_path = ''
as $$
declare
  target text;
  stage text;
  prev_level smallint;
  prior_success timestamptz;
  next_level smallint;
  span_days integer;
  scheduled_on date;
begin
  foreach target in array new.item_ids loop
    select li.teaching_stage into stage
      from public.korean_learning_items li
      where li.user_id=new.user_id and li.item_id=target;
    if not found or stage not in ('introduced','practiced') then
      continue; -- Never grade an unverified, merely cited or untaught item.
    end if;
    insert into public.korean_item_mastery(user_id,item_id)
      values (new.user_id,target) on conflict do nothing;
    select m.mastery_level, m.last_independent_success_at
      into prev_level, prior_success
      from public.korean_item_mastery m
      where m.user_id=new.user_id and m.item_id=target
      for update;
    next_level := prev_level;
    scheduled_on := null;
    if new.verdict='correct' and coalesce(new.used_help,false)=false then
      if prior_success is null or prior_success::date < new.corrected_at::date then
        next_level := least(5,coalesce(prev_level,0)+1);
        update public.korean_item_mastery m set
          independent_successes=m.independent_successes+1,
          last_independent_success_at=new.corrected_at
          where m.user_id=new.user_id and m.item_id=target;
      end if;
      span_days := case coalesce(next_level,1)
        when 0 then 1 when 1 then 1 when 2 then 3
        when 3 then 7 when 4 then 14 else 30 end;
      scheduled_on := new.corrected_at::date + span_days;
    elsif new.verdict='knowledge_error' then
      next_level := greatest(0,coalesce(prev_level,0)-1);
      span_days := 1;
      scheduled_on := new.corrected_at::date + 1;
      update public.korean_item_mastery m set
        knowledge_errors=m.knowledge_errors+1
        where m.user_id=new.user_id and m.item_id=target;
    elsif new.verdict='correct_with_help' or
      (new.verdict='correct' and new.used_help=true) then
      span_days := 1;
      scheduled_on := new.corrected_at::date + 1;
      update public.korean_item_mastery m set
        assisted_successes=m.assisted_successes+1
        where m.user_id=new.user_id and m.item_id=target;
    end if;
    update public.korean_item_mastery m set
      mastery_level=next_level, last_evaluated_at=new.corrected_at,
      last_verdict=new.verdict, updated_at=now()
      where m.user_id=new.user_id and m.item_id=target;
    if scheduled_on is not null then
      insert into public.korean_review_plan(user_id,item_id,due_on,interval_days,last_review_on)
      values(new.user_id,target,scheduled_on,span_days,new.corrected_at::date)
      on conflict (user_id,item_id) do update set
        due_on=excluded.due_on, interval_days=excluded.interval_days,
        last_review_on=excluded.last_review_on, updated_at=now();
    end if;
  end loop;
  return new;
end $$;
revoke all on function public.korean_apply_correction() from public, anon, authenticated;
drop trigger if exists korean_correction_updates_progress on public.korean_corrections;
create trigger korean_correction_updates_progress
  after insert on public.korean_corrections
  for each row execute function public.korean_apply_correction();
