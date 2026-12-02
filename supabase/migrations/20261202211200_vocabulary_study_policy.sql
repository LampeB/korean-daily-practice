-- #23 security hardening: bind candidate ownership explicitly to the outer attempt.
drop policy if exists "learner inserts their own vocabulary practice" on public.korean_vocab_study_attempts;
create policy "learner inserts their own vocabulary practice"
on public.korean_vocab_study_attempts for insert to authenticated
with check (
  (select auth.uid())=user_id
  and (
    (source_type='candidate' and exists(
      select 1 from public.korean_vocab_candidates c
      where c.user_id=korean_vocab_study_attempts.user_id
      and c.candidate_id=korean_vocab_study_attempts.source_id
    ))
    or (source_type='nikl' and exists(
      select 1 from public.korean_nikl_lexicon n
      where n.entry_id=korean_vocab_study_attempts.source_id
    ))
  )
);
