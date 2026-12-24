# Homelia — note de reprise

Ce fichier est lu au début de chaque session. Il résume ce que le code ne dit
pas : les décisions prises avec le porteur du projet, sa façon de travailler et
ce qui reste en attente. Il fait foi là où le README, écrit en septembre 2026,
est daté (le README parle encore de 9 fiches et de la seule zone B1).

## Le projet

Site vitrine de **Homelia**, qui commercialise des logements neufs en
**Bail Réel Solidaire (BRS)** : 12 programmes dans 7 départements et 4 régions
(Auvergne-Rhône-Alpes, Bourgogne-Franche-Comté, Île-de-France, Bretagne).

- Site statique : HTML (40 pages), une feuille `assets/css/site.css`, deux
  scripts `assets/js/site.js` (interactions) et `assets/js/app.js` (comptes,
  annonces, favoris, via Supabase). Aucun build.
- **Mise en ligne : chaque push sur `main` est déployé par Vercel** sur
  https://homelia-site.vercel.app en moins d'une minute. Le domaine
  homelia-accession.fr pointe encore vers l'ancien site Wix.
- Supabase : la clé `anon` de `assets/js/supabase-config.js` est publique par
  conception. La clé `service_role` ne doit jamais entrer dans le dépôt, qui
  est public.

## Travailler avec le porteur du projet

- Il écrit et lit en **français**, n'est pas développeur : réponses simples,
  sans jargon, en disant ce qui a changé à l'écran. Ses messages sont souvent
  dictés (« omiliacite » = homelia-site, « raidant69 » = raydante69).
- Il envoie des captures d'écran et des listes de retours : traiter **chaque
  point**, sans en oublier, et dire ce qui n'a pas été fait et pourquoi.
- **Pousser directement sur `main`** une fois le travail vérifié : c'est le
  fonctionnement établi, il regarde le résultat en ligne.
- Il juge le rendu à l'œil, sur ordinateur **et** sur téléphone. Ce qu'il
  rejette : tout ce qui fait « site bricolé », « fait par une IA » ou
  « dropshipping » : titres coupés au milieu de l'écran, trous, espacements
  irréguliers, mots seuls en fin de ligne, éléments qui sautent au chargement,
  trop de polices, trop d'encarts. **La lisibilité passe avant tout.**

## Décisions de design (ne pas revenir dessus sans qu'il le demande)

- **Une seule police**, Schibsted Grotesk, et rien d'autre. Les mots d'accent
  en italique doré (Fraunces) ont été retirés le 05/12/2026 : il y voyait la
  marque d'un site « fait par une IA ». Ne pas en remettre.
- **Uniquement de vraies photos**, jamais d'image générée par une IA. Chaque
  photo ajoutée est notée dans `assets/img/CREDITS.md` (source, auteur,
  licence).
- Fond beige `--fond` (#F2EDE4), bleu nuit `--deep`, sable `--sand`, ciel `--ciel`.
- **En-tête** : bandeau bleu nuit pleine largeur, logo blanc à 52 px de haut
  (46 px une fois la page défilée, 44 px en menu burger, 38 px sur téléphone ;
  agrandi le 23/12/2026 à la demande de Homelia, 41 px était trop discret), liens en graisse normale centrés,
  92 px de haut puis 82 px une fois la page défilée. Menu « burger » sous
  1 060 px. Le bouton « Connexion » est présent dès l'affichage (sinon les
  liens sautent à chaque changement de page).
- **Bandeau de page** (`.phead`) identique partout : fil d'Ariane, titre sur
  toute la largeur, chapeau dessous, ligne d'information (`.phead-meta` :
  commune et statut, région, date), boutons. Jamais le nom de la page répété
  sous le fil d'Ariane.
- **Accueil** : héros d'origine (texte à gauche, carrousel d'annonces à
  droite, défilement 3 s avec barre de progression synchronisée), sans
  surtitre. Peu d'encarts : seule « Pourquoi le même logement coûte 30 à
  50 % de moins » est dans un encart blanc. Sur téléphone, l'annonce du héros est une barre compacte
  en bas de la photo.
- **Tête de section avec un texte d'introduction** (`.sec-tete`) : le titre sur
  une ligne, le texte dessous sur toute la largeur. Il a refusé le 05/12/2026
  le titre à gauche et le texte à droite (le titre se coupait en deux lignes).
- **Plaquette d'un programme** (bouton « Télécharger la plaquette » =
  impression de la fiche) : 2 à 3 pages A4 propres, sans aucun bouton, sans
  simulateur, rien de coupé ni de superposé. La relire avec
  `node outils/plaquettes.mjs` après toute retouche d'une fiche ou des règles
  d'impression (voir `outils/LISEZMOI.md`).
- **Chiffres clés d'une fiche programme** (`.stats-fiche` : Typologies,
  Programme, Prix, Livraison) : le libellé au-dessus, la valeur dessous, la
  case à la hauteur de son contenu. Il a refusé le 05/12/2026 la grande case
  avec la valeur en haut et le libellé tout en bas (un trou entre les deux).
  Les grandes tuiles restent pour les vrais chiffres (accueil, Nous connaître).
- **Surtitres** (`.eyebrow`) : simple ligne en petites capitales, pas de bulle.
- **Boutons** : rectangles à coins arrondis (11 px), pas de pilules. Le
  bouton secondaire (`.btn-ghost`, ex. « Voir la carte et les programmes »)
  a un fond transparent et un contour bleu nuit (05/12/2026 : le fond blanc
  était trop lourd sur le beige).
- **Style moins « fait par une IA »** (13/12/2026, `outils/style-2026-12.mjs`) :
  coins 16 px pour les blocs, 12 px pour les cartes, 10 px pour les champs,
  8 px pour les photos pleine largeur ; un seul niveau d'encart (pas de carte
  blanche dans un bloc coloré : les sections `.why` sont une bande ciel
  pleine largeur) ; ombres très légères ; au survol, seule la couleur change
  (pas de montée, sauf 2 px pour les cartes d'annonce et d'article) ; plus de
  pictogrammes dans les grilles `.tile` (colonnes de texte séparées par des
  filets) ; plus de verre dépoli ni de pastilles en pilule (coins 6 px) ;
  tuiles de chiffres d'une seule couleur ; étapes d'Accompagnement en frise
  verticale ; colonne de droite de Contact en texte simple ; légende
  « Perspective du promoteur, document non contractuel » sous l'image des
  fiches. Bandeau cookies bleu nuit.
- Simulateur d'éligibilité : un champ où taper son revenu, relié au curseur
  (`outils/mobile-2026-12.mjs` pour les retouches téléphone du 13/12/2026).
- Une information absente d'une annonce (redevance, surface…) s'affiche
  « à confirmer », court, pour tenir dans la case sur téléphone.
- **Questions fréquentes** : chaque question dans un encart blanc, toutes
  fermées à l'arrivée, titre et bouton qui restent à l'écran.
- **Cartes d'annonce** : icône maison/appartement, nom et commune, pastilles,
  photo avec le prix en bulle en bas à droite. Deux par ligne sur téléphone.
  Elles sont nettement séparées (30 px entre les lignes, fin contour gris) :
  il les trouvait « trop collées » sur le fond beige.
- **Carrousels** (annonces de l'accueil et bandes de cartes) : on peut les
  faire glisser à la souris en restant appuyé, et au doigt. Le glissement
  s'arrête dès que le bouton est relâché (bogue corrigé le 05/12/2026).
- **Toutes les listes déroulantes du contenu** (filtres, formulaires de
  contact et de rappel, simulateurs) sont les listes maison `.choix` de
  `site.js`, au modèle des filtres de la page Programmes : coins arrondis,
  liste qui reste dans l'écran du téléphone (05/12/2026 : les listes natives
  sortaient de l'écran). Une liste ne doit pas devenir native, sauf avec
  `data-natif`.
- Champs, listes et choix du contenu s'animent au clic ; jamais l'en-tête,
  le pied de page ni le menu.
- Espaces insécables dans les montants, pourcentages et avant « : ? ! ; ».
- La carte de France est en tête de la page Programmes.
- **Aucun tiret long (—) sur le site** (décision du 05/12/2026) : virgule,
  deux-points, parenthèses ou deux phrases ; « · » pour séparer deux
  informations ; titres d'onglet en « … | Homelia ». `textes-2026-12.mjs` et
  `articles.mjs` signalent tout tiret long qui reviendrait.
- Pas de maison animée au défilement, pas de chiffres qui défilent, pas de
  halo lumineux dans les bandeaux : retirés le 05/12/2026, à ne pas remettre.
- Tournures à éviter dans les textes : « zone d'ombre », « né d'un constat
  simple », « X, et X seulement », titres qui comptent (« Six étapes… »,
  « Quatre raisons… »), « ce n'est pas négociable », « précisément ».
  Écrire les nombres en chiffres dans les titres et les encarts.
- Page Accompagnement : la première photo montre un sourire ; pas de légende
  sous la photo des clés.

## Contenu métier déjà arrêté

- **Plafonds de ressources 2026** : fichier « Plafonds SIEG 2026 » fourni par
  Homelia (PSLA et BRS, hors Île-de-France), trois grilles : zone A, zone B1,
  zones B2 et C. En zones A et B1 ce sont des plafonds « intermédiaires ».
- **Zone de chaque programme** : zonage ABC officiel en vigueur depuis le
  26 juin 2026 (data.gouv.fr). Exception : **Bassens** (zone A) est calculé
  avec la grille des zones B2 et C, plafonds abaissés propres au programme
  (demande du 23/12/2026, attribut `data-abaisse`). La table est dans `outils/plafonds-2026.py` ;
  les montants sont aussi dans `assets/js/site.js` : garder les deux identiques.
- **Durée du bail : 99 ans, renouvelable.**
- Redevance du 16 Télégraphe (Communay) : 1,15 €/m² habitable par mois.
  **La redevance varie selon l'OFS et le programme** : ne jamais la présenter
  comme un chiffre général (décision A1 du 05/12/2026). Le chiffre clé de
  l'accueil est « 5,5 % de TVA, au lieu de 20 % ».
- En BRS on ne loue pas son logement : ne pas écrire « vous le louez »
  (décision A2).
- **Plus de simulateur de mensualité** (« Votre budget ») depuis le 23/12/2026 :
  trop de paramètres varient d'un prêt à l'autre. Ne pas le remettre.
- **La commune d'abord** (23/12/2026) : partout où un programme est cité, la
  commune en premier et en gras, le nom du programme après (forme dans
  `site.css`, « commune d'abord »).
- Le mot « Programmes » reste dans le menu (décision B8).

## Décisions du 05/12/2026 et ce qui attend

Relecture du 15/09/2026 (https://claude.ai/artifact/14W1uYwx8W3hRgE8ijuk4F) et
document du 05/12/2026 (https://claude.ai/artifact/6eiy6jrkHgXZD7cB9XLXgL) :
analyse du site, formulations, étapes de bascule, référencement, mode admin.
Sa consigne du 05/12/2026 au soir : « fais tous les changements, mais ne
remplace pas l'ancien site tant que l'équipe Homelia n'a pas validé ».

- **Fait, visible sur l'adresse d'aperçu** : formulations B1 à B7 (celles
  recommandées dans le document ; il peut en changer une à tout moment),
  bandeau de fin « Parlons de votre projet », plus aucun tiret long,
  tournures réécrites, titres et descriptions pour Google, Bretagne citée
  partout, « 30 à 50 % » partout, formulaire de rappel en trois champs,
  bouton « Être rappelé avec ce résultat » sous le simulateur.
- **Fait, en attente de son réglage** : le mode « Modifier cette page » pour
  les comptes responsables (voir plus bas). Il ne s'active qu'une fois
  `supabase/correctif-04-textes.sql` passé dans l'éditeur SQL de Supabase :
  c'est lui qui le fait, ne pas toucher à la base à sa place.
- **Remplacement de l'ancien site Wix : accord de Homelia reçu le
  24/12/2026.** Hébergement retenu : **Cloudflare Pages** (gratuit, usage
  professionnel ; Netlify écarté, sa limite gratuite couperait le site).
  Vercel reste l'adresse d'aperçu jusque-là. La bascule du domaine
  homelia-accession.fr se fait avec lui, un jour choisi (domaine chez
  WordPress.com ; e-mails Microsoft 365 à ne pas toucher). Commande de build : `node outils/cloudflare.mjs`, dossier
  `dist`. Ce jour-là, remplacer Vercel par Cloudflare dans
  `confidentialite.html` et `mentions-legales.html`.
- **Alerte e-mail des demandes de contact** : clé Web3Forms posée le
  05/12/2026 (`HOMELIA_ALERTE.cle` dans `assets/js/supabase-config.js`,
  publique par nature). L'alerte part vers l'adresse qui a créé la clé.
- **Question restée sans réponse** : passages du guide qui disent que la
  location est possible sous conditions (« Revendre, transmettre, louer » et
  la question « Le logement peut-il être loué ? »). Ne pas y toucher sans sa
  réponse.
- « 87 % des Français sous les plafonds » : estimation privée (Logikiz, citée
  par MySweetimmo le 17/11/2026), présentée comme une estimation. À remplacer
  si Homelia a sa propre source.

Autres points ouverts, signalés mais non tranchés :

- Drancy (Île-de-France) : pas de grille de plafonds francilienne ; le
  simulateur renvoie vers l'équipe au lieu de calculer.
- Existe-t-il une grille « standard » plus basse pour les zones A et B1 ?
- Mentions légales : complétées le 06/12/2026 depuis l'annuaire officiel des
  entreprises (SAS, RCS Lyon, TVA FR18 944 647 403, directeur de la
  publication = président de Héloge, présidente de Homelia, adresse Vercel).
  Restent entre crochets, à fournir par Homelia : capital social, carte
  professionnelle, garantie financière, assurance RC pro, médiateur.
- Inscription : si l'e-mail de confirmation ne part pas, c'est un réglage
  Supabase (Authentication : SMTP personnalisé, Site URL et Redirect URLs),
  pas le code. Il le fait lui-même.
- Le bouton de compte d'un responsable connecté s'appelle « Configuration »
  (et la page admin aussi), à sa demande du 06/12/2026.

## Mesure d'audience et cookies (24/12/2026)

- Identifiants dans `HOMELIA_MESURE` (`assets/js/supabase-config.js`) : `ga`
  (Google Analytics, « G-… ») et `meta` (pixel Facebook). **Vides pour
  l'instant : rien n'est chargé.** Une fois remplis, le bandeau propose
  « Tout refuser », « Tout accepter » et « Choisir », de même importance ;
  rien ne part avant l'accord, « Gérer les cookies » apparaît en pied de
  page et la page Cookies se met à jour seule (`data-avec-mesure` /
  `data-sans-mesure`).
- Évènements : `generate_lead` (contact, rappel, plan), `clic_telephone`,
  `clic_email`, `simulateur_utilise`, `telechargement_plaquette`,
  `voir_programme`. **Jamais de nom, d'e-mail, de téléphone ni de revenu.**
  Les pages connexion, espace et admin ne sont jamais mesurées.
- L'ancien site Wix utilise le pixel 1977060783152483 et Google Ads
  AW-18179736853 ; Homelia fait de la publicité Facebook et Instagram.
- Comptes : ce qui a de la valeur (domaine, Google Analytics, Search Console,
  fiche Google) appartient à Homelia, lui en est administrateur. Il garde les
  articles, le référencement et l'entretien du site.

## Méthode de travail

- **Photos** : 1 600 px de large et moins de 350 Ko, avec une petite version
  de 960 px dans `assets/img/m/`, puis `node outils/photos-mobile.mjs`. Les
  photos envoyées depuis l'admin sont allégées à l'envoi.

- **Après toute modification d'un fichier de `assets/`** (CSS, JS, image) :
  `python3 outils/versionner.py`, ou `node outils/versionner.mjs` sur un poste
  sans Python (son ordinateur Windows n'a que Node) : même résultat.
  `vercel.json` fait garder ces fichiers un an par les navigateurs ; sans
  nouvelle empreinte (`?v=…`), les visiteurs garderaient l'ancienne version.
- Une modification répétée sur beaucoup de pages se fait par un script
  idempotent dans `outils/`, documenté dans `outils/LISEZMOI.md` (voir les
  scripts existants). Le relancer deux fois ne doit rien changer.
- Avant de pousser, vérifier en captures d'écran (Chromium sans affichage ou
  Playwright) à 1 440 px et à 390 px, et contrôler qu'aucune des pages ne
  déborde sur le côté à 360 et 390 px. Regarder aussi les largeurs
  intermédiaires (1 000 à 1 240 px) quand l'en-tête change.
- Messages de commit en français, qui disent ce qui change pour le visiteur
  et pourquoi.

## Textes modifiables depuis un compte admin

- Un compte « responsable » connecté a, en bas de chaque page, un bouton
  « Modifier cette page » : clic sur un texte, modification sur place,
  « Enregistrer ». Le texte est rangé dans la table `textes` de Supabase,
  affiché aussitôt à tous par `app.js`, puis recopié dans les pages toutes
  les heures par une tâche GitHub (`.github/workflows/textes.yml`).
- Chaque texte modifiable porte un repère `data-e` posé par
  `node outils/textes-modifiables.mjs` (détails dans `outils/LISEZMOI.md`).
  **Ne jamais retirer ni renuméroter un `data-e`.** Relancer le script après
  l'ajout d'une page ou d'un bloc.
- **Avant de réécrire un texte dans une page**, lancer
  `node outils/textes-modifiables.mjs --liste` : si ce texte a été modifié
  depuis l'admin, c'est la version de la base qui s'affiche. Lui dire alors
  de le changer lui-même avec le bouton, plutôt que de modifier le fichier.
- Textes seulement : les images, l'en-tête, le pied de page, les annonces
  (onglet Annonces de l'admin), les simulateurs et les tableaux de plafonds
  ne se modifient pas par ce bouton.
- **Onglet Annonces de l'admin** (05/12/2026) : annonces rangées par
  territoire (département), le plus fourni en premier ; chaque annonce en
  carte (photo, nom, commune, typologie et prix, puis les pastilles « En
  ligne », « Sur l'accueil » sous le texte). La fiche de modification est
  rangée en rubriques titrées : Le programme, Le lieu, Logements et prix,
  Textes de la fiche, Photo (avec aperçu), Publication ; boutons Enregistrer
  et Annuler toujours visibles en bas. Ne pas changer les `id` des champs :
  `app.js` s'en sert.
- **Programmes gérés depuis l'admin** (23/12/2026) : un programme créé dans
  l'admin (sans `page_statique`) a sa fiche `annonce.html?a=slug` avec les
  mêmes blocs que les 12 fiches, et `app.js` l'ajoute au menu « Programmes »,
  aux nombres de la carte de France, à sa page de territoire, aux carrousels
  et aux listes « Programme visé » et du formulaire de contact. Statut en
  liste de 6 valeurs (une ancienne valeur reste affichée). Les photos réglées
  dans l'admin remplacent aussi celles des 12 fiches et de leurs cartes.
  Zone, bande « Nos programmes », tableau des prix et plan de masse attendent
  `supabase/correctif-05-programmes.sql` (champs cachés tant qu'il n'est pas
  passé). Un département sans programme n'a pas de forme sur la carte de
  France : il faudrait la dessiner à la main.
- **Plans à télécharger et plafonds** (23/12/2026) : rubrique « Plans des
  logements » d'une annonce (rangement `plans`) ; bloc « Télécharger un plan »
  sur la fiche après nom, prénom, e-mail, téléphone (demande rangée dans
  « Demandes »). Onglet « Plafonds » de l'admin : les 3 grilles (table
  `plafonds`) et la zone de chaque programme, lues par le simulateur et les
  tableaux de plafonds (repli sur les montants de `site.js`). Tout attend
  `supabase/correctif-05-programmes.sql`, qui ferme aussi une faille : un
  profil créé par un visiteur ne peut plus être « responsable ».

## Articles et référencement

- **Les pages d'actualité sont fabriquées**, jamais écrites à la main : source
  dans `outils/articles/` (`articles.json`, un `<slug>.htm` par article),
  fabrication par `node outils/articles.mjs` (voir `outils/LISEZMOI.md`).
  Modifier `actualites/*.html` directement ne sert à rien : la fabrication
  suivante écrase.
- **Un article par semaine**, publié par la tâche planifiée « Article de la
  semaine Homelia » (le mardi à 7 h 37, heure de Paris, créée le 05/12/2026 :
  https://claude.ai/code/routines/trig_015yWiWKQxvjCdVDuih5jxxv) qui suit
  `.claude/skills/article-hebdo/SKILL.md` et le calendrier
  `outils/articles/calendrier.md`, et envoie directement sur `main` (sa
  décision du 05/12/2026). Personne ne relit avant publication : le
  contrôle de `articles.mjs` (sources officielles, longueur, photo créditée,
  tournures interdites) ne doit jamais être assoupli.
- Les adresses de l'ancien site Wix sont redirigées dans `vercel.json`. Toute
  page renommée ou supprimée y reçoit sa redirection.
- Après l'ajout d'une page ou d'un programme : `node outils/seo-2026-12.mjs`
  (données structurées, image de partage, sitemap).
