# Outils

## cartes-statiques.py

Fabrique les vignettes de carte des fiches programme, dans
`assets/img/cartes/`. Les fonds proviennent des tuiles d'OpenStreetMap,
assemblées une fois puis hébergées par nous : aucune requête n'est faite
vers un tiers quand un visiteur ouvre une fiche.

Le crédit « © OpenStreetMap contributors » est incrusté dans chaque image
et répété sous la carte. Il doit le rester : c'est la condition de la
licence ODbL.

Pour régénérer après l'ajout d'un programme :

    python3 outils/cartes-statiques.py

Le script lit `progs.json` (slug, latitude, longitude de chaque
programme) et met les tuiles en cache dans `tuiles/`, afin de ne pas
les redemander à chaque exécution.

## refonte-2026-10.py

Applique aux pages HTML la refonte d'octobre 2026 : une seule famille de
police, titres de section en deux colonnes, cartes d'annonce regroupées
en un seul encart, menu mobile sorti de l'en-tête, FAQ fermées à
l'arrivée, espaces insécables (« 199 000 € », « 7 à 8 % », « ? », « : »).

Le script est idempotent : on peut le relancer sans risque, il ne touche
que ce qui n'a pas encore été transformé. Utile après l'ajout d'une page
écrite sur l'ancien modèle.

    python3 outils/refonte-2026-10.py

## retouches-2026-10b.py

Retouches du 16/10 : menu « Programmes » groupé par département, surtitre
retiré des bandeaux quand il répétait le nom de la page, héros d'accueil
sans surtitre, « À la une » en titre sur les actualités, légende retirée
sous la photo des clés. Idempotent, comme le précédent.

    python3 outils/retouches-2026-10b.py

## versionner.py

Ajoute une empreinte (`?v=1a2b3c4d`) aux adresses des fichiers de
`assets/` dans toutes les pages. `vercel.json` fait garder ces fichiers un
an par les navigateurs sans revérification : sans empreinte, un visiteur
déjà venu verrait l'ancienne feuille de style après une mise à jour.

**À relancer après chaque modification d'un fichier de `assets/`**
(CSS, JS, images) :

    python3 outils/versionner.py

## retouches-2026-10c.py

Bandeaux de page identiques partout : fil d'Ariane, titre, chapeau, puis
la ligne d'information (commune, région, date) et les boutons. Le
surtitre au-dessus du titre disparaît ; la page 404 reçoit un fil
d'Ariane. Idempotent.

    python3 outils/retouches-2026-10c.py

## plafonds-2026.py

Plafonds de ressources 2026 (fichier « Plafonds SIEG 2026 » transmis par
Homelia, hors Île-de-France) et zone ABC de chaque commune (zonage officiel
en vigueur depuis le 26 juin 2026, data.gouv.fr). Refait les tableaux de
plafonds, règle le simulateur de chaque fiche sur la zone de sa commune,
ajoute le choix « Programme visé » à l'accueil et sur Éligibilité, et écrit
la durée du bail (99 ans, renouvelable). Les montants sont aussi dans
`assets/js/site.js` (simulateur) : les deux doivent rester identiques.

Pour un nouveau programme : l'ajouter à la liste `PROGRAMMES` du script,
avec la zone de sa commune, puis relancer le script et `versionner.py`.

## finitions-2026-10.py

Finitions du 19/10 : bouton « Connexion » présent dès l'affichage (il
décalait le menu de 65 px à chaque changement de page), bloc titre des
questions fréquentes qui reste à l'écran, titre de la page Éligibilité qui
n'est plus coupé à la main. Idempotent.

    python3 outils/finitions-2026-10.py

## mobile-2026-10.py

Passe mobile du 21/10 : « Voir tous les programmes » en dernière ligne du
menu mobile, encart raccourci sous les annonces de la page Programmes,
département isolé dans les cartes (masqué sur les petites cartes mobiles),
« Nos valeurs » en partie distincte et case « 4 régions » sur Nous
connaître. Idempotent.

    python3 outils/mobile-2026-10.py

## versionner.mjs

Le même travail que `versionner.py`, pour les postes où Python n'est pas
installé (il faut seulement Node). Les deux donnent les mêmes empreintes :

    node outils/versionner.mjs

## retouches-2026-12.mjs

Retouches du 05/12, décidées par Homelia après la relecture de septembre :

- plus aucun mot en italique doré dans les titres (la police Fraunces n'est
  plus chargée : une seule police sur tout le site) ;
- A1 — la redevance de 1,15 €/m² n'est plus présentée comme générale : le
  chiffre clé de l'accueil devient « 5,5 % de TVA, au lieu de 20 % » et le
  texte précise que la redevance est fixée par l'OFS pour chaque programme ;
- A2 — « vous le louez » retiré de la réponse « Suis-je vraiment
  propriétaire ? » (accueil et guide) ;
- A4 — durée du crédit du simulateur limitée à 25 ans ;
- vraie photo sur la page Nous connaître (voir `assets/img/CREDITS.md`).

Idempotent. À relancer, suivi de `versionner`, après l'ajout d'une page
écrite sur l'ancien modèle :

    node outils/retouches-2026-12.mjs

## style-2026-12.mjs

Passe « moins gabarit » du 13/12 (le site faisait « généré par une IA ») :
l'essentiel est dans `assets/css/site.css` (coins plus sobres, un seul niveau
d'encart, bandes ciel pleine largeur, filets au lieu de cartes, frise des
étapes, pas de grandes ombres ni de verre dépoli, survol limité à la
couleur). Le script fait la part qui touche aux pages :

- retire les petits pictogrammes en carré beige (`.tile`) des grilles de 4
  (accueil, guide, accompagnement, promoteurs, prestations des fiches, et
  le modèle d'annonce d'`annonce.html`). Le titre et le texte, avec leur
  repère `data-e`, restent ;
- ajoute sous l'image principale de chaque fiche programme la légende
  « Perspective du promoteur, document non contractuel ».

Idempotent. À relancer après l'ajout d'une fiche programme, puis
`textes-modifiables` (la légende reçoit ainsi son repère `data-e` et se
modifie depuis l'admin) et `versionner` :

    node outils/style-2026-12.mjs
    node outils/textes-modifiables.mjs
    node outils/versionner.mjs

## mobile-2026-12.mjs

Passe téléphone du 13/12 (relevé M1 à M18) : l'essentiel est dans
`assets/css/site.css` (bloc « Passe téléphone du 13/12/2026 ») et
`assets/js/site.js`. Le script fait la part qui touche aux pages, sans
jamais toucher un texte à repère `data-e` :

- bandeau cookies : « En savoir plus » devient un lien dans la phrase (plus de
  3e bouton) ; « Cookies essentiels uniquement » a une forme courte,
  « Essentiels uniquement », affichée sur téléphone (`.txt-long` /
  `.txt-court`). Les deux choix restent les mêmes ;
- simulateur d'éligibilité : le montant devient un champ `#rfr-saisie` où
  l'on tape la somme, relié au curseur `#rfr` dans les deux sens (site.js) ;
- simulateur de mensualité : prix et apport en champ texte chiffré (montants
  affichés avec leurs espaces), « 25&nbsp;ans » insécable ;
- pied de page : le « · » devant la commune et le numéro d'un programme
  (« Chênes 2 ») restent collés au nom ;
- accueil : dans la barre d'annonce du héros, le département passe dans un
  `span.loc-dep` (masqué sur téléphone, comme sur les cartes), même forme
  que celle fabriquée par `app.js` ;
- filtres de la page Programmes : formes courtes « Budget » et « Tous »
  (`data-court` sur l'option, lu par les listes `.choix`) sur téléphone.

Idempotent. À relancer après l'ajout d'une page, puis `versionner` :

    node outils/mobile-2026-12.mjs

## articles.mjs, photo-article.mjs et le dossier articles/

Les pages d'actualité ne s'écrivent plus à la main. Leur source est dans
`outils/articles/` :

- `articles.json` : la liste (titre, chapeau, date, photo, requête visée) ;
- `<slug>.htm` : le texte de chaque article ;
- `calendrier.md` : les sujets à venir, un par semaine.

`node outils/articles.mjs` refait chaque page d'article, la liste de la page
Actualités, le plan du site et le sitemap, puis relance les empreintes.
`node outils/articles.mjs --verifier` contrôle sans rien écrire. Un nouvel
article qui ne respecte pas les règles (700 mots au moins, deux sources
officielles en lien, trois liens internes, photo créditée, aucune tournure
« de machine ») bloque la fabrication.

`node outils/photo-article.mjs <image> actu-nom.jpg "<auteur>" "<page>"`
télécharge une vraie photo d'Unsplash ou de Pexels au bon format et l'inscrit
dans `assets/img/CREDITS.md`.

La marche à suivre complète, utilisée par la tâche planifiée de chaque
semaine, est dans `.claude/skills/article-hebdo/SKILL.md`.

## seo-2026-12.mjs

Réglages de référencement invisibles pour le visiteur : données structurées
(Homelia, fil d'Ariane, questions fréquentes), image de partage propre à
chaque programme, page d'erreur et fiche « annonce » sorties de Google, dates
du sitemap. Idempotent : à relancer après l'ajout d'une page.

    node outils/seo-2026-12.mjs

Les redirections des adresses de l'ancien site Wix vers les nouvelles pages
sont dans `vercel.json` (`redirects`). Chaque adresse accentuée y figure deux
fois : telle qu'on la lit, et telle que le navigateur l'envoie.

## demandes-2026-12.mjs

Les demandes de contact : formulaire de rappel en trois champs en tête de la
page Contact (prénom, téléphone, moment préféré), bouton « Être rappelé » de
l'en-tête qui y mène en gardant le programme en mémoire, bouton « Être rappelé
avec ce résultat » sous le simulateur d'éligibilité. Idempotent : à relancer
après l'ajout d'une page ou d'un programme.

    node outils/demandes-2026-12.mjs

L'alerte e-mail envoyée à chaque demande se règle dans
`assets/js/supabase-config.js` (`HOMELIA_ALERTE.cle`, une clé Web3Forms,
publique par conception). Tant que la clé est vide, aucune alerte ne part.

## textes-2026-12.mjs

Reprise des textes du 05/12/2026, sur toutes les pages sauf les articles :

- plus aucun tiret long : titres d'onglet en « … | Homelia », listes en « · »,
  phrases reprises avec une virgule, deux-points ou un point ;
- formulations retenues (B1 à B7), bandeau de fin « Parlons de votre projet »,
  tournures qui faisaient « écrit par une IA » réécrites ;
- titre d'onglet et description pour Google de chaque page (tables
  `PROGRAMMES`, `TERRITOIRES` et `TETES` en tête du script) ;
- retrait de la maison animée, des chiffres qui défilent et des quatre
  encarts répétés sur la page Éligibilité.

Idempotent. **Pour un nouveau programme ou un nouveau territoire, ajouter sa
ligne dans les tables puis relancer**, suivi de `articles.mjs` (les articles
reprennent l'en-tête et le pied de `actualites.html`), `seo-2026-12.mjs` et
`versionner.mjs` :

    node outils/textes-2026-12.mjs

Le script signale toute description de plus de 160 caractères et tout tiret
long qui resterait sur une page.

## textes-modifiables.mjs et le bouton « Modifier cette page »

Un compte « responsable » connecté voit, en bas de chaque page, un bouton
« Modifier cette page ». Il clique sur un texte, le change sur place (gras,
italique, lien, retour au texte d'origine), puis enregistre. Trois pièces :

- `supabase/correctif-04-textes.sql`, à passer une fois dans Supabase : la
  table `textes` (lisible par tous, modifiable par les seuls responsables) et
  son journal `textes_journal`, qui garde chaque version ;
- `assets/js/edition.js`, l'outil, chargé seulement pour un responsable ;
  `assets/js/app.js` pose les textes modifiés pour tous les visiteurs ;
- ce script, qui donne à chaque texte modifiable un repère stable
  (`data-e="t12"`) et recopie les textes modifiés dans les pages.

    node outils/textes-modifiables.mjs             marque les textes (idempotent)
    node outils/textes-modifiables.mjs --essai     dit ce qui serait marqué
    node outils/textes-modifiables.mjs --liste     les textes modifiés en ligne
    node outils/textes-modifiables.mjs --recopier  les écrit dans les pages

**Après l'ajout d'une page ou d'un bloc de texte, relancer le marquage**, puis
`articles.mjs`, `seo-2026-12.mjs` et `versionner.mjs`. Un repère posé ne
change plus : ne jamais renuméroter ni retirer un `data-e` à la main, la
modification enregistrée ne retrouverait plus son texte.

Ne sont pas modifiables de cette façon : les cartes d'annonce (espace admin,
onglet Annonces), les simulateurs, les tableaux de plafonds et leur note, les
formulaires, l'en-tête, le pied de page, les articles, les numéros de
téléphone et les crédits de carte. Le bandeau de fin « Parlons de votre
projet » porte des repères communs (`c1`, `c2`…) : le changer sur une page le
change sur toutes celles qui l'affichent.

La recopie tourne toutes les heures sur GitHub
(`.github/workflows/textes.yml`) et ne publie que s'il y a du nouveau. Seule
forme acceptée pour un texte, vérifiée dans le navigateur, dans la base et à
la recopie : texte, gras, italique, lien, retour à la ligne.

**Avant de réécrire un texte dans une page**, regarder `--liste` : tant que la
ligne d'un texte existe dans la table `textes`, c'est elle qui s'affiche, même
si le fichier dit autre chose.

## serveur.mjs

Pour regarder le site sur son ordinateur avant de pousser :

    node outils/serveur.mjs      puis ouvrir http://127.0.0.1:4173

## plaquettes.mjs

La **plaquette** d'un programme n'est pas un fichier : c'est la fiche elle-même,
imprimée. Le bouton « Télécharger la plaquette » lance l'impression, et le bloc
« plaquette imprimable » de `assets/css/site.css` en fait un document A4 de
2 pages (3 pour Communay, qui a sa grille de prix) : logo, téléphone et e-mail
en tête, titre, grande photo, 4 chiffres clés, texte du programme, prestations,
situation, carte, encart de contact, mention « Document non contractuel ».
Aucun bouton, pas de simulateur, pas d'« autres programmes ».

Pour relire les plaquettes avant de pousser (il faut Chrome ou Edge) :

    node outils/serveur.mjs                          dans une autre fenêtre
    node outils/plaquettes.mjs <dossier hors dépôt>  les 12 fiches, en PDF
    node outils/plaquettes.mjs <dossier> communay    une seule

Le script donne le nombre de pages de chacune et signale celles qui dépassent
3 pages. Ouvrir ensuite les PDF : rien ne doit être coupé, superposé ou
illisible. `--site=https://homelia-site.vercel.app` relit le site en ligne.

À savoir quand on touche à ces règles :

- les navigateurs n'impriment pas les couleurs de fond : aucun texte ne doit
  compter sur un fond coloré (texte sombre sur blanc, encarts dessinés par un
  filet) ;
- une photo présente deux fois dans la fiche ne s'imprime qu'une fois
  (`site.js` lui donne la classe `deja-vue`, sans effet à l'écran) ;
- le pied de page (« Homelia, accession immobilière… » et « 1 / 2 ») vient des
  marges `@page` ; dans Firefox et Safari, qui ne les connaissent pas, c'est la
  date et l'adresse du navigateur qui s'affichent, sauf si l'on décoche
  « En-têtes et pieds de page » dans la fenêtre d'impression.

## chiffres-fiche.mjs

Les quatre tuiles en haut de chaque fiche programme (Typologies, Programme,
Prix, Livraison) reprenaient celles de l'accueil, faites pour un grand chiffre.
Sur une fiche la valeur est un mot (« T3 · T4 », « Été 2028 ») : il restait un
grand vide entre la valeur, en haut, et le libellé, tout en bas de la case.

    node outils/chiffres-fiche.mjs

Le script donne à ces tuiles la classe `stats-fiche` et retire la taille de
texte posée dans la page. Il traite les 12 fiches de `programmes/` et
`annonce.html` (annonces créées depuis l'admin). La mise en forme est dans
`assets/css/site.css`, sous « chiffres clés d'une fiche » : le libellé
au-dessus, la valeur dessous, la case à la hauteur de son contenu.

- Le relancer après l'ajout d'une fiche. Le relancer deux fois ne change rien.
- Les repères `data-e` ne sont pas touchés.
- Pas de `text-wrap:balance` sur la valeur : le montant doit rester seul sur
  sa ligne quand le prix passe sur deux lignes (« À partir de / 199 000 € »).

## demandes-homelia-2026-12.mjs

Retours de Homelia du 23/12/2026, la part qui touche aux pages :

- **la commune d'abord** partout où un programme est cité (menu
  « Programmes », cartes, carrousel de l'accueil, pied de page, listes
  « Programme visé » et formulaire de contact, plan du site) ; sur une fiche,
  la commune passe en gras dans la ligne d'information. La forme à reprendre
  pour toute liste fabriquée par `app.js` est décrite dans `site.css`
  (« commune d'abord ») ;
- typologies : Communay « Duplex T3 – T4 », Coublevie « T2 à T3 »,
  Bourg-Saint-Christophe « Maison T4 », Savigneux « T4 duplex » ;
- Bassens calculé avec les plafonds des zones B2 et C (`data-abaisse`, lu par
  le simulateur de `site.js`), alors que la commune est en zone A ;
- simulateur de mensualité (« Votre budget ») retiré de toutes les pages ;
- pied de page : « Accueil client » (97 rue Delandine, 69002 Lyon) et
  « Siège social » (3 rue de Genève, 69006 Lyon) ; la commune ne s'y coupe
  plus à son trait d'union ;
- relecture : le carrousel du haut de l'accueil reprend les 5 programmes
  « sur l'accueil » de la base, dans son ordre (`ORDRE_HERO`, à tenir à jour
  si Homelia change ce réglage, sinon les photos changent au chargement) ;
  note du héros commune d'abord ; menu « Programmes » souligné sur les pages
  de territoire ; nombres de programmes repérés par `data-nbprog` (« tout »
  ou numéro de département), que `app.js` augmente des programmes créés
  depuis l'admin, sauf texte modifié par Homelia.

Aucun repère `data-e` n'est retiré. Idempotent ; à relancer après l'ajout
d'une page ou après `plafonds-2026.py`, puis `versionner.mjs` :

    node outils/demandes-homelia-2026-12.mjs
    node outils/demandes-homelia-2026-12.mjs --essai

## Plans à télécharger et plafonds modifiables (23/12/2026, sans script)

Pas de script à lancer : tout se règle dans l'admin, une fois
`supabase/correctif-05-programmes.sql` passé dans Supabase (SQL Editor,
coller le fichier, Run ; le mode d'emploi est en tête du fichier).

- **Plans des logements** : rubrique « Plans des logements » de la fiche d'une
  annonce dans l'admin (nom du plan, puis fichier PDF ou image, 20 Mo au plus,
  rangement Supabase `plans`). Colonne `annonces.plans` = `[{libelle, url}]`.
  Sur la fiche (les 12 pages de `programmes/` et `annonce.html`), `app.js`
  (`afficherPlans`) ajoute le bloc « Télécharger un plan » avant le
  simulateur, seulement s'il y a des plans. Le visiteur donne nom, prénom,
  e-mail, téléphone et coche son accord ; la demande est rangée dans
  `messages` (« Téléchargement du plan « … » »), l'alerte Web3Forms part, puis
  le fichier se télécharge (`?download=` sur l'adresse Supabase). Le bloc ne
  s'imprime pas (`.plans-dl` dans les règles d'impression).
- **Plafonds** : onglet « Plafonds » de l'admin. Table `plafonds` (zone `A`,
  `B1`, `B2_C` ; personnes 1 à 6, et 7 = « par personne en plus »), remplie
  au départ avec les montants 2026 de `site.js`. `app.js` (`lirePlafonds`) la
  lit dès que la colonne `plans` existe (donc aucune requête, aucune erreur
  avant le correctif) et la passe à `window.homeliaPlafonds` (`site.js`) : le
  simulateur prend ces montants et les tableaux `table.plafonds` (Le BRS,
  Éligibilité) sont corrigés sur place là où un montant diffère. Le tableau
  écrit dans la page reste la base pour Google : quand les nouveaux montants
  votés arrivent, les mettre aussi dans `site.js`, `guide-du-brs.html`,
  `eligibilite.html` et `plafonds-2026.py`.
- **Zone de chaque programme** : même onglet (ou champ « Zone » de la fiche
  d'une annonce). B2 et C lisent la même grille `B2_C`.
- `window.homeliaChoix(select)` (`site.js`) : transforme en liste maison
  `.choix` un `<select>` ajouté après le chargement de la page.
- Tests sans écrire dans la base : faux compte responsable et colonnes
  simulées, écritures bloquées (scripts de test hors dépôt, voir le rapport
  de l'étape).

## cloudflare.mjs

Prépare le site pour Cloudflare Pages dans `dist/` (non versionné). C'est la
commande de build du projet Cloudflare : `node outils/cloudflare.mjs`, dossier
de sortie `dist`. Les redirections et les en-têtes restent à tenir dans
`vercel.json` seulement, le script les traduit. Il garde les adresses en
« .html », que Cloudflare raccourcirait sinon.

## photos-mobile.mjs

Indique dans les pages la petite version (960 px, `assets/img/m/`) de chaque
photo de programme, pour les téléphones. À relancer après l'ajout ou le
changement d'une photo, puis `versionner.mjs`. Le relancer ne change rien.

## conversion-2026-12.mjs

Demandes plus faciles à envoyer (24/12/2026). Chaque fiche programme, et le
modèle `annonce.html`, portent le formulaire « Être rappelé » (prénom,
téléphone, moment préféré). Le programme part avec la demande : il est écrit
dans `data-programme` et `data-nom` du formulaire. Les liens vers la page
Contact gardent le programme regardé, et le message y est facultatif.

À relancer après l'ajout d'une fiche dans `programmes/` (elle doit déjà être
dans la liste de `contact.html`) :

    node outils/conversion-2026-12.mjs
    node outils/textes-modifiables.mjs
    node outils/versionner.mjs
