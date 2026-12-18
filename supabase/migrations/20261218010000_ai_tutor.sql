-- Tuteur IA : conversations avec Claude, séries d'exercices générées et tentatives corrigées.
-- Les écritures passent par la page claude.ai « Tuteur de coréen » via le connecteur
-- Supabase du propriétaire (rôle privilégié). Depuis le site public, l'élève ne peut que
-- lire son propre historique ; les séries (avec réponses attendues) ne sont pas exposées.
-- Ces résultats sont de la pratique autonome : ils ne modifient pas korean_item_mastery.

create table if not exists public.korean_tutor_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now()
);
create index if not exists korean_tutor_messages_conv_idx
  on public.korean_tutor_messages(user_id, conversation_id, created_at);

create table if not exists public.korean_tutor_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  focus text,
  title text,
  exercises jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists korean_tutor_sets_user_idx
  on public.korean_tutor_sets(user_id, created_at desc);

create table if not exists public.korean_tutor_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  set_id uuid not null references public.korean_tutor_sets(id) on delete cascade,
  exercise_index integer not null check (exercise_index >= 0),
  notion text,
  prompt text,
  answer text not null,
  expected text,
  verdict text not null check (verdict in ('correct','presque','incorrect')),
  feedback text,
  error_tags text[] not null default '{}'::text[],
  created_at timestamptz not null default now()
);
create index if not exists korean_tutor_attempts_user_idx
  on public.korean_tutor_attempts(user_id, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['korean_tutor_messages','korean_tutor_sets','korean_tutor_attempts']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

grant select on public.korean_tutor_messages to authenticated;
grant select on public.korean_tutor_attempts to authenticated;

create policy "owner reads own tutor messages" on public.korean_tutor_messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "owner reads own tutor attempts" on public.korean_tutor_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
