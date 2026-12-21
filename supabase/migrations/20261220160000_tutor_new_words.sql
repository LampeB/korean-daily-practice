-- Mots nouveaux introduits par le tuteur, tirés de la liste officielle NIKL (niveau A).
-- Le sens français est celui donné par le tuteur au moment de l'introduction.
-- Écriture par la page claude.ai « Tuteur de coréen » (connecteur Supabase du propriétaire).
create table if not exists public.korean_tutor_new_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id text not null references public.korean_nikl_lexicon(entry_id),
  word text not null,
  meaning_fr text not null,
  set_id uuid references public.korean_tutor_sets(id) on delete set null,
  introduced_at timestamptz not null default now(),
  primary key (user_id, entry_id)
);
alter table public.korean_tutor_new_words enable row level security;
revoke all on public.korean_tutor_new_words from anon, authenticated;
grant all on public.korean_tutor_new_words to service_role;
grant select on public.korean_tutor_new_words to authenticated;
create policy "owner reads own tutor new words" on public.korean_tutor_new_words
  for select to authenticated using ((select auth.uid()) = user_id);
