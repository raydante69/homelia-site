-- =============================================================================
-- Homelia — correctif n° 4 : textes du site modifiables depuis un compte admin
--   Bouton « Modifier cette page », visible en bas de chaque page pour les
--   comptes « responsable ». Chaque texte modifié est rangé ici ; le site
--   l'affiche tout de suite, puis il est recopié dans les pages toutes les
--   heures (outils/textes-modifiables.mjs --recopier).
-- À exécuter dans l'éditeur SQL de Supabase, après schema.sql. Relançable sans
-- risque : rien n'est effacé, les textes déjà modifiés sont conservés.
-- =============================================================================

-- Un texte modifié : la page, le repère du texte dans la page, le nouveau texte.
create table if not exists public.textes (
  page        text        not null,   -- '/index.html', ou '*' pour un bloc commun à toutes les pages
  cle         text        not null,   -- repère « data-e » de la page : 't12', 'c2'
  html        text        not null,   -- le texte tel qu'il s'affiche
  origine     text,                   -- le texte d'avant la première modification
  modifie_le  timestamptz not null default now(),
  modifie_par uuid        references auth.users (id) on delete set null,
  primary key (page, cle),
  constraint textes_page_forme check (page = '*' or (page ~ '^/[a-z0-9][a-z0-9/_.-]{0,118}\.html$' and page !~ '\.\.')),
  constraint textes_cle_forme  check (cle ~ '^[ct][0-9]{1,5}$' and (cle like 'c%') = (page = '*')),
  constraint textes_html_taille check (char_length(html) between 1 and 8000
                                       and (origine is null or char_length(origine) <= 8000)),
  -- Seules balises acceptées : gras, italique, exposant, petit texte, retour à
  -- la ligne et lien (adresse web, courriel, téléphone ou page du site).
  -- Tout le reste (script, image, style, attribut « on… ») est refusé.
  constraint textes_html_sur check (
    regexp_replace(
      html,
      '</(b|strong|i|em|sup|sub|small|span|a)>|<(b|strong|i|em|sup|sub|small|span)( class="[a-zA-Z0-9 _-]*")?>|<br>|<a href="(https?://|mailto:|tel:|/|#)[^"<>]*"( target="_blank" rel="noopener")?( class="[a-zA-Z0-9 _-]*")?>',
      '', 'g') !~ '[<>]'
    and html !~ '[\r\n]'
  )
);

comment on table public.textes is
  'Textes du site modifiés depuis un compte responsable (bouton « Modifier cette page »).';

-- La date et l'auteur sont posés par la base, pas par le navigateur.
create or replace function public.textes_tampon()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le := now();
  new.modifie_par := (select auth.uid());
  if tg_op = 'UPDATE' then
    new.origine := coalesce(old.origine, new.origine);   -- le texte d'origine ne change plus
  end if;
  return new;
end;
$$;

drop trigger if exists textes_tampon on public.textes;
create trigger textes_tampon
  before insert or update on public.textes
  for each row execute function public.textes_tampon();

-- Journal : chaque version d'un texte est gardée, pour pouvoir revenir en arrière.
create table if not exists public.textes_journal (
  id      bigint generated always as identity primary key,
  page    text        not null,
  cle     text        not null,
  html    text,                         -- null : le texte modifié a été retiré
  auteur  uuid,
  fait_le timestamptz not null default now()
);
create index if not exists textes_journal_texte on public.textes_journal (page, cle, fait_le desc);

create or replace function public.textes_journaliser()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.textes_journal (page, cle, html, auteur)
    values (old.page, old.cle, null, (select auth.uid()));
    return old;
  end if;
  if tg_op = 'INSERT' or new.html is distinct from old.html then
    insert into public.textes_journal (page, cle, html, auteur)
    values (new.page, new.cle, new.html, (select auth.uid()));
  end if;
  return new;
end;
$$;

revoke all on function public.textes_journaliser() from public, anon, authenticated;

drop trigger if exists textes_journaliser on public.textes;
create trigger textes_journaliser
  after insert or update or delete on public.textes
  for each row execute function public.textes_journaliser();

-- Droits : tout le monde lit les textes (ils sont affichés sur le site),
-- seuls les comptes « responsable » les modifient. Le journal n'est lisible
-- que par les responsables, et personne n'y écrit directement.
alter table public.textes         enable row level security;
alter table public.textes_journal enable row level security;

revoke all on public.textes, public.textes_journal from anon, authenticated;
grant select on public.textes to anon, authenticated;
grant insert, update, delete on public.textes to authenticated;
grant select on public.textes_journal to authenticated;

drop policy if exists "textes lisibles par tous" on public.textes;
create policy "textes lisibles par tous" on public.textes
  for select to anon, authenticated using (true);

drop policy if exists "textes ajoutés par les responsables" on public.textes;
create policy "textes ajoutés par les responsables" on public.textes
  for insert to authenticated with check ((select public.est_responsable()));

drop policy if exists "textes modifiés par les responsables" on public.textes;
create policy "textes modifiés par les responsables" on public.textes
  for update to authenticated
  using ((select public.est_responsable())) with check ((select public.est_responsable()));

drop policy if exists "textes retirés par les responsables" on public.textes;
create policy "textes retirés par les responsables" on public.textes
  for delete to authenticated using ((select public.est_responsable()));

drop policy if exists "journal lu par les responsables" on public.textes_journal;
create policy "journal lu par les responsables" on public.textes_journal
  for select to authenticated using ((select public.est_responsable()));

-- Vérification : les deux tables doivent apparaître, protégées (rls = true).
select c.relname as table_creee, c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as regles
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('textes', 'textes_journal') order by 1;
