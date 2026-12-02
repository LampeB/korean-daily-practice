-- #25: Separate deliberate new-vocabulary lessons from unlimited pure reviews.
-- Existing attempted candidate words remain eligible for review.
-- Registry vocabulary may be reviewed only if it was introduced or practiced previously.
alter table public.korean_vocab_study_attempts
  drop constraint if exists korean_vocab_study_attempts_source_type_check;
alter table public.korean_vocab_study_attempts
  add constraint korean_vocab_study_attempts_source_type_check
  check (source_type in ('candidate','nikl','registry'));

alter table public.korean_vocab_study_state
  drop constraint if exists korean_vocab_study_state_source_type_check;
alter table public.korean_vocab_study_state
  add constraint korean_vocab_study_state_source_type_check
  check (source_type in ('candidate','nikl','registry'));

create table if not exists public.korean_vocab_introductions (
  user_id uuid not null references auth.users(id) on delete cascade,
  candidate_id text not null,
  introduced_at timestamptz not null default now(),
  reason text not null default 'explicit-learning-lesson'
    check (reason='explicit-learning-lesson'),
  primary key(user_id,candidate_id),
  foreign key(user_id,candidate_id)
    references public.korean_vocab_candidates(user_id,candidate_id)
);
create index if not exists korean_vocab_introduced_recent_idx
  on public.korean_vocab_introductions(user_id,introduced_at);
alter table public.korean_vocab_introductions enable row level security;
revoke all on public.korean_vocab_introductions from anon,authenticated;
grant select,insert on public.korean_vocab_introductions to authenticated;
grant all on public.korean_vocab_introductions to service_role;
create policy "owner reads deliberate vocabulary introductions"
on public.korean_vocab_introductions
for select to authenticated using ((select auth.uid())=user_id);
create policy "owner records a deliberate vocabulary lesson"
on public.korean_vocab_introductions
for insert to authenticated with check ((select auth.uid())=user_id);

drop policy if exists "learner inserts their own vocabulary practice" on public.korean_vocab_study_attempts;
create policy "learner inserts their own vocabulary practice"
on public.korean_vocab_study_attempts
for insert to authenticated
with check (
  (select auth.uid())=user_id
  and (
    (source_type='candidate' and exists (
      select 1 from public.korean_vocab_candidates c
      where c.user_id=korean_vocab_study_attempts.user_id
      and c.candidate_id=korean_vocab_study_attempts.source_id
    ))
    or (source_type='registry' and exists (
      select 1 from public.korean_learning_items li
      where li.user_id=korean_vocab_study_attempts.user_id
        and li.item_id=korean_vocab_study_attempts.source_id
        and li.item_type='vocabulary'
        and li.teaching_stage in ('practiced','introduced')
    ))
    or (source_type='nikl' and exists (
      select 1 from public.korean_nikl_lexicon n
      where n.entry_id=korean_vocab_study_attempts.source_id
    ))
  )
);
