-- #21: suggested vocabulary pool, independent of taught/mastered items.
-- Candidate words are NEVER implicitly graded as taught or acquired.
create table if not exists public.korean_vocab_candidates (
  user_id uuid not null references auth.users(id) on delete cascade,
  candidate_id text not null,
  expression text not null,
  meaning_fr text not null,
  category text not null,
  suggested_track text not null check (suggested_track in ('Débutant 1','Débutant 2')),
  priority integer not null check (priority between 1 and 999),
  source_name text not null,
  source_url text not null,
  source_note text,
  selection_status text not null default 'suggested' check (selection_status in ('suggested','selected','deferred')),
  created_at timestamptz not null default now(),
  primary key(user_id,candidate_id)
);
create index if not exists korean_vocab_candidates_order_idx
  on public.korean_vocab_candidates(user_id,suggested_track,priority);
alter table public.korean_vocab_candidates enable row level security;
revoke all on public.korean_vocab_candidates from anon,authenticated;
grant select on public.korean_vocab_candidates to authenticated;
grant all on public.korean_vocab_candidates to service_role;
create policy "owner reads own vocabulary candidates"
  on public.korean_vocab_candidates for select to authenticated
  using ((select auth.uid())=user_id);
comment on table public.korean_vocab_candidates is
  'Teacher-curated vocabulary suggestions (not a certified full NIKL list); do not infer taught or mastered from membership.';
