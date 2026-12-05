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
