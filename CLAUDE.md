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
  « dropshipping » — titres coupés au milieu de l'écran, trous, espacements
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
- **En-tête** : bandeau bleu nuit pleine largeur, logo blanc à 41 px de haut
  (il a refusé un logo plus grand), liens en graisse normale centrés,
  92 px de haut puis 82 px une fois la page défilée. Menu « burger » sous
  1 060 px. Le bouton « Connexion » est présent dès l'affichage (sinon les
  liens sautent à chaque changement de page).
- **Bandeau de page** (`.phead`) identique partout : fil d'Ariane, titre sur
  toute la largeur, chapeau dessous, ligne d'information (`.phead-meta` :
  commune et statut, région, date), boutons. Jamais le nom de la page répété
  sous le fil d'Ariane.
- **Accueil** : héros d'origine (texte à gauche, carrousel d'annonces à
  droite, défilement 3 s avec barre de progression synchronisée), sans
  surtitre. Peu d'encarts : seule « Où passe la différence de prix » est dans
  un encart blanc. Sur téléphone, l'annonce du héros est une barre compacte
  en bas de la photo.
- **Surtitres** (`.eyebrow`) : simple ligne en petites capitales, pas de bulle.
- **Boutons** : rectangles à coins arrondis (11 px), pas de pilules.
- **Questions fréquentes** : chaque question dans un encart blanc, toutes
  fermées à l'arrivée, titre et bouton qui restent à l'écran.
- **Cartes d'annonce** : icône maison/appartement, nom et commune, pastilles,
  photo avec le prix en bulle en bas à droite. Deux par ligne sur téléphone.
  Elles sont nettement séparées (30 px entre les lignes, fin contour gris) :
  il les trouvait « trop collées » sur le fond beige.
- **Carrousels** (annonces de l'accueil et bandes de cartes) : on peut les
  faire glisser à la souris en restant appuyé, et au doigt. Le glissement
  s'arrête dès que le bouton est relâché (bogue corrigé le 05/12/2026).
- Listes déroulantes compactes maison (`.choix`, dans `site.js`) à la place
  des listes natives, pour les filtres et le « Programme visé ».
- Champs, listes et choix du contenu s'animent au clic ; jamais l'en-tête,
  le pied de page ni le menu.
- Espaces insécables dans les montants, pourcentages et avant « : ? ! ; ».
- La carte de France est en tête de la page Programmes.
- Page Accompagnement : la première photo montre un sourire ; pas de légende
  sous la photo des clés.

## Contenu métier déjà arrêté

- **Plafonds de ressources 2026** : fichier « Plafonds SIEG 2026 » fourni par
  Homelia (PSLA et BRS, hors Île-de-France), trois grilles : zone A, zone B1,
  zones B2 et C. En zones A et B1 ce sont des plafonds « intermédiaires ».
- **Zone de chaque programme** : zonage ABC officiel en vigueur depuis le
  26 juin 2026 (data.gouv.fr). La table est dans `outils/plafonds-2026.py` ;
  les montants sont aussi dans `assets/js/site.js` : garder les deux identiques.
- **Durée du bail : 99 ans, renouvelable.**
- Redevance du 16 Télégraphe (Communay) : 1,15 €/m² habitable par mois.
  **La redevance varie selon l'OFS et le programme** : ne jamais la présenter
  comme un chiffre général (décision A1 du 05/12/2026). Le chiffre clé de
  l'accueil est « 5,5 % de TVA, au lieu de 20 % ».
- En BRS on ne loue pas son logement : ne pas écrire « vous le louez »
  (décision A2).
- **Durée du crédit dans les simulateurs : 25 ans au maximum** (décision A4).
- Le mot « Programmes » reste dans le menu (décision B8).

## En attente de sa décision — ne pas modifier sans accord

Relecture du 15/09/2026 (analyse détaillée :
https://claude.ai/artifact/14W1uYwx8W3hRgE8ijuk4F). Les parties A, C, D, E
et B8 sont faites (A1, A2, A4 et B8 tranchés le 05/12/2026). Reste, **en
attente de son choix** :

- B1 à B7 — Formulations : « Un dispositif complexe, rendu simple », « Où
  passe la différence de prix » et son sous-texte, « expliqué sans jargon »
  (guide), « Où nous intervenons », « Où se situe [programme] », « Combien
  coûte [programme] par mois ? », première phrase de la page Éligibilité.
  Des propositions lui ont été faites le 05/12/2026 : appliquer seulement
  celles qu'il retient.

Le document du 05/12/2026
(https://claude.ai/artifact/6eiy6jrkHgXZD7cB9XLXgL) réunit ces propositions
et ce qui lui a été soumis le même jour, **sans rien appliquer** : analyse du
site côté demandes de contact (alerte e-mail à chaque demande, formulaire de
rappel court, bouton après le simulateur…), tournures et effets qui font
« écrit par une IA », étapes de bascule du nom de domaine, stratégie de
référencement, réglages de la tâche planifiée de l'article hebdomadaire, et
conception du mode « modifier tout le site » pour les comptes admin (attend
son accord et un script SQL qu'il doit passer lui-même dans Supabase).

Autres points ouverts, signalés mais non tranchés :

- Drancy (Île-de-France) : pas de grille de plafonds francilienne ; le
  simulateur renvoie vers l'équipe au lieu de calculer.
- Existe-t-il une grille « standard » plus basse pour les zones A et B1 ?
- Trois textes citent 3 régions et oublient la Bretagne : `programmes.html`,
  `promoteurs.html`, `actualites/qu-est-ce-que-le-bail-reel-solidaire.html`.
- L'article « Qu'est-ce que le BRS ? » dit « jusqu'à 40 % moins cher », le
  reste du site « 30 à 50 % ».
- « Ce qui se passe ensuite » (Éligibilité) répète les quatre encarts de
  l'accueil.
- Mentions légales : champs entre crochets à compléter (RCS, carte
  professionnelle, assurance, etc.).

## Méthode de travail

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

## Articles et référencement

- **Les pages d'actualité sont fabriquées**, jamais écrites à la main : source
  dans `outils/articles/` (`articles.json`, un `<slug>.htm` par article),
  fabrication par `node outils/articles.mjs` (voir `outils/LISEZMOI.md`).
  Modifier `actualites/*.html` directement ne sert à rien : la fabrication
  suivante écrase.
- **Un article par semaine**, publié par une tâche planifiée qui suit
  `.claude/skills/article-hebdo/SKILL.md` et le calendrier
  `outils/articles/calendrier.md`. Personne ne relit avant publication : le
  contrôle de `articles.mjs` (sources officielles, longueur, photo créditée,
  tournures interdites) ne doit jamais être assoupli.
- Les adresses de l'ancien site Wix sont redirigées dans `vercel.json`. Toute
  page renommée ou supprimée y reçoit sa redirection.
- Après l'ajout d'une page ou d'un programme : `node outils/seo-2026-12.mjs`
  (données structurées, image de partage, sitemap).
