-- Accès du tuteur hébergé sur Cloudflare (cloudflare/tuteur) à la base.
-- Le Worker n'a pas la clé de service : il appelle korean_tutor_sql() avec un secret dont
-- seule l'empreinte est stockée ici. La fonction s'exécute avec un rôle limité aux tables du
-- tuteur : lecture, ajout, mise à jour de la seule progression des leçons, jamais de suppression.
-- L'empreinte est insérée au déploiement (voir cloudflare/tuteur/README.md), pas dans ce fichier.

create role korean_tutor_web nologin;
grant korean_tutor_web to postgres;
grant usage on schema public to korean_tutor_web;

do $$
declare t text;
begin
  foreach t in array array['korean_lesson_progress','korean_learning_items','korean_item_mastery',
    'korean_review_plan','korean_corrections','korean_curriculum','korean_nikl_lexicon',
    'korean_tutor_messages','korean_tutor_sets','korean_tutor_attempts','korean_tutor_new_words',
    'korean_tutor_lesson_progress']
  loop
    execute format('grant select on public.%I to korean_tutor_web', t);
    execute format('create policy "tutor web reads" on public.%I for select to korean_tutor_web using (true)', t);
  end loop;
  foreach t in array array['korean_tutor_messages','korean_tutor_sets','korean_tutor_attempts',
    'korean_tutor_new_words','korean_tutor_lesson_progress']
  loop
    execute format('grant insert on public.%I to korean_tutor_web', t);
    execute format('create policy "tutor web adds" on public.%I for insert to korean_tutor_web with check (true)', t);
  end loop;
end $$;
grant update on public.korean_tutor_lesson_progress to korean_tutor_web;
create policy "tutor web updates" on public.korean_tutor_lesson_progress
  for update to korean_tutor_web using (true) with check (true);

create schema korean_tutor_web;
revoke all on schema korean_tutor_web from public;
grant usage on schema korean_tutor_web to korean_tutor_web;
create table korean_tutor_web.access (
  only_row boolean primary key default true check (only_row),
  secret_sha256 text not null check (secret_sha256 ~ '^[0-9a-f]{64}$')
);
grant select on korean_tutor_web.access to korean_tutor_web;

create function public.korean_tutor_sql(p_secret text, p_query text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if not exists (select 1 from korean_tutor_web.access
                 where secret_sha256 = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')) then
    raise exception 'accès refusé' using errcode = '42501';
  end if;
  if p_query ~* '^\s*insert\s' and p_query !~* '\sreturning\s+id\s*$' then
    execute p_query;
    return '[]'::jsonb;
  elsif p_query ~* '^\s*insert\s' then
    execute 'with q as (' || p_query || ') select coalesce(jsonb_agg(to_jsonb(q)), ''[]'') from q' into result;
  else
    execute 'select coalesce(jsonb_agg(to_jsonb(q)), ''[]'') from (' || p_query || ') q' into result;
  end if;
  return result;
end $$;

grant create on schema public to korean_tutor_web;
alter function public.korean_tutor_sql(text, text) owner to korean_tutor_web;
revoke create on schema public from korean_tutor_web;
revoke all on function public.korean_tutor_sql(text, text) from public, authenticated, service_role;
grant execute on function public.korean_tutor_sql(text, text) to anon;
