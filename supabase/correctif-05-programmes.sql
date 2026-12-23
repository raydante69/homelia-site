-- =============================================================================
-- Homelia — correctif n° 5 : programmes gérés depuis l'admin (décembre 2026)
--
-- COMMENT LE PASSER (5 minutes) :
--   1. Ouvrir supabase.com, se connecter, choisir le projet Homelia.
--   2. Menu de gauche : « SQL Editor », puis « New query ».
--   3. Copier TOUT ce fichier et le coller dans la zone de texte.
--   4. Cliquer sur « Run » (en bas à droite). Attendre « Success ».
--   5. Le tableau affiché à la fin (section 8) liste les programmes et leur zone.
--
-- Relançable sans risque : chaque partie vérifie ce qui existe déjà.
-- Tant que ce fichier n'est pas passé, le site marche comme avant : les
-- nouveautés (zone, carrousel « Nos programmes », grille de prix, plan de
-- masse, plans à télécharger, plafonds modifiables) restent invisibles.
--
-- Sommaire
--   1. Nouvelles colonnes de la table des annonces
--   2. Réglage de départ du carrousel « Nos programmes » de l'accueil
--   3. Zone de chaque programme (plafonds du simulateur)
--   4. Typologies corrigées à la demande de Homelia (23/12/2026)
--   5. Plans des logements à télécharger (colonne et rangement « plans »)
--   6. Plafonds de ressources modifiables depuis l'admin (table « plafonds »)
--   7. Sécurité : un nouveau compte ne peut être que « membre »
--   8. Vérification
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Nouvelles colonnes de la table des annonces
-- -----------------------------------------------------------------------------
-- zone        : zone ABC de la commune, qui choisit la grille de plafonds du
--               simulateur d'éligibilité. Valeurs : A, B1, B2, C ou IDF
--               (Île-de-France). B2 et C partagent la même grille.
-- grille_prix : tableau « Typologie / À partir de » de la fiche, par exemple
--               [{"typologie": "T2 avec extérieur", "prix": "159 400 €"}].
-- plan_masse_url : image du plan de masse (bloc « Implantation » de la fiche).
alter table public.annonces add column if not exists zone text;
alter table public.annonces add column if not exists grille_prix jsonb not null default '[]'::jsonb;
alter table public.annonces add column if not exists plan_masse_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'annonces_zone_valide') then
    alter table public.annonces add constraint annonces_zone_valide
      check (zone is null or zone in ('A', 'B1', 'B2', 'C', 'IDF'));
  end if;
end $$;


-- -----------------------------------------------------------------------------
-- 2. Carrousel « Nos programmes » de l'accueil
-- -----------------------------------------------------------------------------
-- carrousel : la carte du programme figure dans la bande « Nos programmes »
-- de l'accueil (case à cocher dans l'admin, rubrique Publication).
-- Un programme créé ensuite y figure d'office (valeur par défaut : oui).
-- Le réglage de départ reprend la bande actuelle, plus Le Clos des Iris.
-- Il n'est fait qu'une fois, à la création de la colonne : relancer ce
-- fichier ne défait pas les choix faits ensuite dans l'admin.
-- (Le carrousel du haut de l'accueil reste réglé par « mis_en_avant ».)
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'annonces' and column_name = 'carrousel') then
    alter table public.annonces add column carrousel boolean not null default true;
    update public.annonces set carrousel = slug in
      ('communay', 'coublevie', 'bourg-saint-christophe', 'frans', 'savigneux', 'saint-julien', 'le-clos-des-iris');
  end if;
end $$;


-- -----------------------------------------------------------------------------
-- 3. Zone de chaque programme
-- -----------------------------------------------------------------------------
-- Zonage officiel en vigueur depuis le 26 juin 2026, comme sur les fiches.
-- Bassens : zone A officielle, mais plafonds abaissés propres au programme,
-- donc grille des zones B2 et C (demande de Homelia du 23/12/2026) : « C ».
-- Seules les zones encore vides sont remplies : une zone changée dans
-- l'admin n'est pas écrasée si ce fichier est relancé.
update public.annonces a set zone = z.zone
from (values
  ('communay', 'B1'), ('saint-julien', 'C'), ('gleize', 'B1'), ('les-cheres', 'B1'),
  ('le-clos-des-iris', 'B1'), ('bassens', 'C'), ('bourg-saint-christophe', 'B1'),
  ('frans', 'B2'), ('savigneux', 'C'), ('coublevie', 'B1'),
  ('la-chapelle-de-guinchay', 'C'), ('drancy', 'IDF'), ('thorigne-fouillard', 'B1')
) as z(slug, zone)
where a.slug = z.slug and a.zone is null;


-- -----------------------------------------------------------------------------
-- 4. Typologies corrigées (demande de Homelia du 23/12/2026)
-- -----------------------------------------------------------------------------
-- Les carrousels de l'accueil lisent ces valeurs dans la base.
-- Seules les anciennes valeurs sont remplacées : une typologie changée
-- ensuite dans l'admin n'est pas écrasée si ce fichier est relancé.
update public.annonces set typologies = 'Duplex T3 – T4' where slug = 'communay' and typologies = 'T3 · T4';
update public.annonces set typologies = 'T2 à T3'        where slug = 'coublevie' and typologies = 'T2 à T5';
update public.annonces set typologies = 'Maison T4'      where slug = 'bourg-saint-christophe' and typologies = 'T4 en duplex';
update public.annonces set typologies = 'T4 duplex'      where slug = 'savigneux' and typologies = 'T4';


-- -----------------------------------------------------------------------------
-- 5. Plans des logements à télécharger
-- -----------------------------------------------------------------------------
-- plans : la liste des plans d'un programme, réglée dans l'admin (rubrique
-- « Plans des logements »). Exemple :
--   [{"libelle": "T3 lot 12", "url": "https://…/plans/…pdf"}]
-- Sur la fiche, le visiteur donne son nom, son prénom, son e-mail et son
-- téléphone, puis le plan se télécharge. Sa demande arrive dans l'onglet
-- « Demandes » de l'admin (« Téléchargement du plan … »).
alter table public.annonces add column if not exists plans jsonb not null default '[]'::jsonb;

-- Rangement « plans » : les fichiers (PDF ou image, 20 Mo au plus).
-- Public : chaque fichier s'ouvre avec son adresse. Seuls les comptes
-- « responsable » déposent, remplacent, suppriment ou listent les fichiers.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plans', 'plans', true, 20971520,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "plans listés par les responsables" on storage.objects;
create policy "plans listés par les responsables" on storage.objects
  for select to authenticated using (bucket_id = 'plans' and (select public.est_responsable()));

drop policy if exists "plans déposés par les responsables" on storage.objects;
create policy "plans déposés par les responsables" on storage.objects
  for insert to authenticated with check (bucket_id = 'plans' and (select public.est_responsable()));

drop policy if exists "plans remplacés par les responsables" on storage.objects;
create policy "plans remplacés par les responsables" on storage.objects
  for update to authenticated
  using (bucket_id = 'plans' and (select public.est_responsable()))
  with check (bucket_id = 'plans' and (select public.est_responsable()));

drop policy if exists "plans supprimés par les responsables" on storage.objects;
create policy "plans supprimés par les responsables" on storage.objects
  for delete to authenticated using (bucket_id = 'plans' and (select public.est_responsable()));

-- La demande du visiteur est rangée dans « messages » : la règle existante
-- « message déposable par tous » (schema.sql) l'autorise déjà pour un
-- visiteur sans compte. Elle est reposée ici à l'identique, par sécurité.
drop policy if exists "message déposable par tous" on public.messages;
create policy "message déposable par tous" on public.messages
  for insert with check (utilisateur is null or utilisateur = auth.uid());


-- -----------------------------------------------------------------------------
-- 6. Plafonds de ressources modifiables depuis l'admin
-- -----------------------------------------------------------------------------
-- Une ligne par zone et par taille de foyer. Ils sont lus par le simulateur
-- « Suis-je éligible ? » et par les tableaux de plafonds (pages Le BRS et
-- Éligibilité). Sans cette table, le site garde les montants écrits dans
-- assets/js/site.js.
--   zone      : 'A', 'B1', ou 'B2_C' (une seule grille pour les zones B2 et C)
--   personnes : 1 à 6 (6 = « 6 personnes et plus ») ;
--               7 = montant à ajouter « par personne en plus »
--   montant   : revenu fiscal de référence maximal, en euros
create table if not exists public.plafonds (
  zone       text        not null check (zone in ('A', 'B1', 'B2_C')),
  personnes  integer     not null check (personnes between 1 and 7),
  montant    integer     not null check (montant > 0),
  modifie_le timestamptz not null default now(),
  primary key (zone, personnes)
);

comment on table public.plafonds is
  'Plafonds de ressources BRS par zone et taille de foyer (personnes 7 = par personne en plus).';

alter table public.plafonds enable row level security;

revoke all on public.plafonds from anon, authenticated;
grant select on public.plafonds to anon, authenticated;
grant insert, update, delete on public.plafonds to authenticated;

drop policy if exists "plafonds lisibles par tous" on public.plafonds;
create policy "plafonds lisibles par tous" on public.plafonds
  for select to anon, authenticated using (true);

drop policy if exists "plafonds ajoutés par les responsables" on public.plafonds;
create policy "plafonds ajoutés par les responsables" on public.plafonds
  for insert to authenticated with check ((select public.est_responsable()));

drop policy if exists "plafonds modifiés par les responsables" on public.plafonds;
create policy "plafonds modifiés par les responsables" on public.plafonds
  for update to authenticated
  using ((select public.est_responsable())) with check ((select public.est_responsable()));

drop policy if exists "plafonds retirés par les responsables" on public.plafonds;
create policy "plafonds retirés par les responsables" on public.plafonds
  for delete to authenticated using ((select public.est_responsable()));

-- Montants de départ : les plafonds 2026 déjà affichés sur le site, pour que
-- rien ne change le jour où ce fichier est passé. Un montant changé ensuite
-- dans l'admin n'est jamais écrasé si ce fichier est relancé.
insert into public.plafonds (zone, personnes, montant) values
  ('A', 1, 38844), ('A', 2, 58057), ('A', 3, 76105), ('A', 4, 90863), ('A', 5, 108107), ('A', 6, 121650), ('A', 7, 13557),
  ('B1', 1, 38844), ('B1', 2, 53579), ('B1', 3, 64431), ('B1', 4, 77783), ('B1', 5, 91503), ('B1', 6, 103122), ('B1', 7, 11506),
  ('B2_C', 1, 33771), ('B2_C', 2, 45100), ('B2_C', 3, 54235), ('B2_C', 4, 65476), ('B2_C', 5, 77023), ('B2_C', 6, 86805), ('B2_C', 7, 9683)
on conflict (zone, personnes) do nothing;


-- -----------------------------------------------------------------------------
-- 7. Sécurité : un compte créé ne peut être que « membre »
-- -----------------------------------------------------------------------------
-- Avant ce correctif, la règle de création d'un profil vérifiait seulement
-- que la personne créait SA fiche : quelqu'un d'adroit pouvait se créer
-- directement un profil « responsable » et accéder à l'admin. Désormais,
-- une fiche créée par un visiteur est forcément « membre ». Les comptes
-- responsables existants ne changent pas ; un nouveau responsable se nomme
-- toujours ici, dans l'éditeur SQL (comme dans correctif-01.sql).
-- (Même nom de règle que dans schema.sql : elle remplace l'ancienne.)
drop policy if exists "profil créable par son propriétaire" on public.profils;
create policy "profil créable par son propriétaire" on public.profils
  for insert with check (auth.uid() = id and role = 'membre');


-- -----------------------------------------------------------------------------
-- 8. Vérification : chaque programme avec sa zone, sa typologie, sa place
--    sur l'accueil et son nombre de plans ; puis le nombre de plafonds (21)
-- -----------------------------------------------------------------------------
select slug, ville, nom, zone, typologies, mis_en_avant as carrousel_du_haut,
       carrousel as nos_programmes, ordre, publiee,
       jsonb_array_length(plans) as plans,
       (select count(*) from public.plafonds) as plafonds_enregistres
from public.annonces
order by ordre, ville;
