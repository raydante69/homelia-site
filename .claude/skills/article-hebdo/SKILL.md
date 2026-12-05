---
name: article-hebdo
description: Rédige et publie l'article de la semaine du site Homelia (page Actualités), pensé pour le référencement. À utiliser pour la tâche planifiée hebdomadaire, ou quand on demande « publie l'article de la semaine », « écris un article pour le site », « mets à jour un article ».
---

# L'article de la semaine

But : publier **un** article utile, exact et bien référencé sur
https://www.homelia-accession.fr, sans que personne ait à le relire avant.
Comme personne ne relit, la règle est simple : **dans le doute, on ne publie
pas** et on explique pourquoi. Un article faux sur un sujet juridique ou
financier coûte plus cher qu'une semaine sans article.

Lire d'abord `CLAUDE.md` à la racine du dépôt (décisions de fond et de forme).

## 1. Se mettre à jour

    git pull --ff-only origin main

Si le dépôt contient des modifications non enregistrées qui ne viennent pas de
cette tâche, s'arrêter et le signaler.

## 2. Choisir le sujet

Ouvrir `outils/articles/calendrier.md` et prendre **la première ligne dont le
statut est « à faire »** (sauf si la personne a donné un sujet). Vérifier dans
`outils/articles/articles.json` qu'aucun article ne traite déjà la même
question. Une ligne « refonte » demande de réécrire un article existant : même
adresse (slug), champ `ancien` retiré, champ `maj` à la date du jour.

Si la ligne porte une condition (« quand les plafonds 2027 sont publiés ») et
qu'elle n'est pas remplie, passer à la suivante sans changer son statut.

## 3. Se documenter avant d'écrire

Chercher sur le web des **sources officielles de l'année en cours** et les
lire en entier, pas seulement les extraits : service-public.fr, anil.org,
legifrance.gouv.fr, ecologie.gouv.fr, economie.gouv.fr, impots.gouv.fr,
foncier-solidaire.fr, insee.fr, notaires.fr, banque-france.fr.
Trois sources lues au minimum.

- **Chaque chiffre, chaque règle de l'article vient d'une de ces sources**, avec
  son année. Un chiffre introuvable ne s'écrit pas. Jamais de statistique
  inventée, de témoignage inventé, de « selon une étude » sans lien.
- Ne pas recopier les grilles de plafonds : renvoyer vers `/eligibilite.html`,
  qui est tenue à jour.
- Ce que dit déjà le site fait foi pour Homelia (voir `CLAUDE.md`, « Contenu
  métier ») : bail de 99 ans renouvelable ; 30 à 50 % sous le prix du marché ;
  TVA à 5,5 % ; la redevance dépend de l'OFS et du programme, jamais un chiffre
  général ; un logement en BRS est une résidence principale, on ne le loue
  pas ; crédit sur 25 ans au plus dans nos simulations.
- Les exemples chiffrés viennent d'un **vrai programme du site** (prix, surface,
  redevance lus dans la page `programmes/…` le jour même).
- Si une source officielle contredit une page du site : **ne pas publier**,
  ne rien corriger soi-même, et le signaler dans le compte rendu.

## 4. Écrire

Le texte va dans `outils/articles/<slug>.htm` : seulement le contenu de
l'article, en HTML simple : `<p>`, `<h2>`, `<h3>`, `<ul>`/`<ol>`/`<li>`,
`<strong>`, `<a>`, `<blockquote>`, et un seul `<div class="callout"><p>…</p></div>`.
Pas de `<h1>`, pas de style, pas d'image dans le texte.

**Longueur** : 900 à 1 400 mots.

**Construction**

1. Les deux premières phrases répondent à la question du titre, simplement.
   C'est ce que Google et les assistants reprennent.
2. Des intertitres `<h2>` qui sont les questions que les gens se posent
   vraiment (« Peut-on revendre quand on veut ? »), pas des étiquettes
   (« Aspects juridiques »).
3. Un exemple concret et chiffré tiré d'un programme Homelia.
4. Ce qui est moins favorable est dit clairement : c'est ce qui rend le reste
   crédible.
5. Un encart `callout` vers le simulateur ou le contact, placé là où le
   lecteur se demande « et moi ? ».
6. En dernier, `<h2>Sources</h2>` et la liste des pages officielles citées.

**Liens**

- Au moins trois liens vers le site (`/programmes.html`, `/eligibilite.html`,
  `/guide-du-brs.html`, `/accompagnement.html`, une page `territoires/…` ou
  `programmes/…`, un autre article), posés sur des mots qui disent où l'on va
  (jamais « cliquez ici »).
- Deux à cinq liens vers des sources officielles, dans le texte là où le
  chiffre est cité et dans « Sources ». Vérifier que chaque adresse répond.
  Jamais de lien vers un concurrent, un comparateur ou un site de presse à
  péage.

**Écrire comme une personne du métier, pas comme une machine**

- Phrases courtes, mots simples, on s'adresse au lecteur (« vous »).
- Du concret : un prix, une durée, une démarche, qui fait quoi. Pas de
  généralités sur « le marché immobilier d'aujourd'hui ».
- Interdit : les introductions qui annoncent le plan, les conclusions qui
  résument, les questions rhétoriques en série, les listes de trois adjectifs,
  « n'hésitez pas », « il est important de noter », « dans un monde où »,
  « véritable », « innovant », « incontournable », « en conclusion », les
  émojis, les mots en gras dans chaque phrase.
- Aucun tiret long (—) : le site n'en contient plus. Une virgule, deux-points ou deux phrases.
- Pas de promesse : ni « garanti », ni « sans risque », ni vocabulaire
  d'investissement (rendement, défiscalisation). Le BRS est une résidence
  principale.
- Espaces : écrire normalement (« 199 000 € », « Combien ? ») ; le script pose
  les espaces insécables.

## 5. La photo : une vraie photo, qui montre le sujet

- La chercher sur **unsplash.com** ou **pexels.com** uniquement. Jamais
  d'image générée par une IA, jamais d'image d'un autre site.
- Elle doit avoir un rapport direct avec l'article (des clés pour la revente,
  un rendez-vous pour le prêt, une façade neuve pour un programme…) et
  pouvoir se passer en France : pas de maison américaine, de panneau « For
  Sale », de dollars, de formulaire en anglais, de marque ou de logo visible,
  pas de visage en gros plan façon publicité.
- Ne pas reprendre une photo déjà listée dans `assets/img/CREDITS.md`.
- Relever l'adresse directe de l'image (`https://images.unsplash.com/photo-…`
  ou `https://images.pexels.com/photos/…`), le nom de l'auteur et la page de
  la photo, puis :

      node outils/photo-article.mjs "<adresse de l'image>" actu-<slug-court>.jpg "<auteur>" "<page de la photo>"

- **Regarder le fichier obtenu** (`assets/img/actu-….jpg`) avant de continuer.
  Si le recadrage coupe le sujet ou fait apparaître un texte ou une marque,
  choisir une autre photo.

## 6. Déclarer l'article

Ajouter une entrée dans `outils/articles/articles.json` :

    {
      "slug": "revente-logement-brs",
      "titre": "Revendre un logement en BRS : prix, délais, démarches",
      "chapeau": "Une phrase de 110 à 165 caractères qui donne la réponse et l'envie de lire : elle sert aussi de description dans Google.",
      "date": "2026-12-08",
      "requete": "revente BRS",
      "image": "actu-revente-brs.jpg",
      "alt": "Ce que montre la photo, en une phrase, différente du titre",
      "credit": "Prénom Nom / Unsplash"
    }

- `slug` : la requête visée en mots simples, sans accents ni mots vides.
- `titre` : 70 caractères au plus, la requête visée vers le début, sans
  formule racoleuse ni deux-points en cascade.
- `date` : la date du jour.

## 7. Fabriquer et contrôler

    node outils/articles.mjs --verifier
    node outils/articles.mjs

Le premier contrôle la qualité (longueur, sources officielles, liens, photo
créditée, tournures interdites) ; le second fabrique la page, met à jour la
liste des actualités, le plan du site et le sitemap. **Corriger l'article
jusqu'à ce que le contrôle passe. Ne jamais assouplir le contrôle, ni marquer
un nouvel article `ancien` pour le contourner.**

Puis relire la page comme un lecteur :

    node outils/serveur.mjs      → http://127.0.0.1:4173/actualites/<slug>.html

à 1 440 px et à 390 px de large (capture d'écran si un navigateur est
disponible) : rien ne déborde, la photo est bien cadrée, pas de mot seul en fin
de titre, les liens mènent au bon endroit.

## 8. Publier

Mettre à jour la ligne du calendrier (`publié le JJ/MM/AAAA`), puis :

    git add -A
    git commit   (message en français : le titre de l'article et la requête visée)
    git push origin main

Une minute plus tard, vérifier que la page répond en ligne. Ne jamais créer de
branche ni de demande de fusion pour un article : le site se met à jour à
chaque envoi sur `main`.

## 9. Rendre compte, en français simple

Titre et adresse de l'article ; requête visée ; les sources citées ; l'auteur
de la photo ; et **tout point que Homelia devrait vérifier** (un chiffre
récent, une règle qui vient de changer). Si rien n'a été publié, dire
pourquoi, en une phrase, et ce qu'il faudrait pour débloquer.
