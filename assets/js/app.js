/* ==========================================================================
   Homelia — couche applicative : comptes, annonces, favoris, messages
   Nécessite supabase-js (chargé depuis le CDN) et supabase-config.js.
   Tout est optionnel : sans configuration, le site reste un site statique.
   ========================================================================== */
window.Homelia = (function () {
  "use strict";

  var cfg = window.HOMELIA_SUPABASE || {};

  /* Lien « mot de passe oublié » reçu par e-mail (06/12/2026) : Supabase peut
     ramener sur n'importe quelle page (souvent l'accueil). On envoie toujours
     le visiteur sur la page Connexion, où se trouve le formulaire du nouveau
     mot de passe, en gardant les jetons du lien. Un lien expiré ou déjà
     utilisé y affiche un message clair. */
  var lienMail = location.hash || "";
  var surConnexion = /\/connexion(\.html)?$/.test(location.pathname);
  var lienRecuperation = /type=recovery/.test(lienMail);
  var lienEchoue = /error_code=|error=/.test(lienMail);
  if ((lienRecuperation || lienEchoue) && !surConnexion) {
    location.replace("/connexion.html?" + (lienEchoue ? "lien=expire" : "reinit=1") + lienMail);
  }

  var actif = Boolean(cfg.url && cfg.anonKey && window.supabase);
  var db = actif ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
  var session = null, profil = null;
  var pret = false;        /* la session a-t-elle fini d'être chargée ? */
  var reseauKo = false;    /* la session n'a pas pu être vérifiée */
  var recuperation = lienRecuperation; /* arrivée par un lien de réinitialisation */
  var abonnes = [];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  function echappe(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function date(v) {
    try {
      return new Date(v).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return ""; }
  }

  /* ---------------- session ---------------- */
  function estResponsable() { return Boolean(profil && profil.role === "responsable"); }
  function utilisateur() { return session ? session.user : null; }

  function prevenir() {
    pret = true;
    abonnes.forEach(function (f) { try { f(session, profil); } catch (e) { console.error(e); } });
  }
  /* Les pages protégées s'abonnent ici. Le rappel n'est déclenché qu'une fois la
     session réellement chargée : sans cela, une page se croyait déconnectée le
     temps d'un aller-retour réseau et renvoyait vers la connexion en boucle. */
  function auChangement(f) {
    abonnes.push(f);
    if (pret) { try { f(session, profil); } catch (e) { console.error(e); } }
  }

  async function chargerProfil() {
    profil = null;
    if (!session) return;
    var r = await db.from("profils").select("*").eq("id", session.user.id).maybeSingle();
    if (r.data) { profil = r.data; return; }
    /* Compte créé avant la mise en place du déclencheur : on répare la fiche. */
    var creation = await db.from("profils")
      .insert({ id: session.user.id, nom: session.user.user_metadata ? session.user.user_metadata.nom : null })
      .select().maybeSingle();
    profil = creation.data || { id: session.user.id, role: "membre" };
  }

  /* ---------------- reprise des annonces sur les pages publiques ----------------
     La commune d'abord, le nom du programme dessous (demande du 23/12/2026). */
  function diapo(a, premiere) {
    var specs = (a.specs || []).slice(0, 3).join(" · ");
    return '<article class="slide' + (premiere ? " on" : "") + '" role="tabpanel" aria-hidden="'
      + (premiere ? "false" : "true") + '" aria-label="' + echappe(a.nom + " " + aVille(a.ville)) + '">'
      + '<img src="' + echappe(image(a)) + tailles(image(a), "(max-width:1060px) 92vw, 610px") + '" alt="' + echappe(a.nom + " " + aVille(a.ville) + " (" + a.departement + ")") + '"'
      + (premiere ? ' fetchpriority="high"' : ' loading="lazy"') + ' width="1500" height="950">'
      + '<span class="hero-tag">' + echappe(a.statut) + (a.typologies ? " · " + echappe(a.typologies) : "") + "</span>"
      + '<div class="hero-ann"><div><h2>' + echappe(a.ville) + "</h2>"
      + '<div class="loc">' + echappe(a.nom) + depart(a, "\u00A0") + "</div>"
      + '<p class="meta">' + echappe(specs) + "</p></div>"
      + '<div class="tarif"><b class="tabnum">' + echappe(a.prix || "Nous consulter") + "</b><span>"
      + echappe(a.prix_libelle || "") + "</span></div>"
      + '<a class="btn" href="' + echappe(lien(a)) + "\">Voir l'annonce "
      + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M12 5l7 7-7 7"/></svg></a>'
      + "</div></article>";
  }

  /* « · Rhône (69) », à la suite du nom du programme */
  function depart(a, esp) {
    if (!a.departement && !a.departement_nom) return "";
    return '<span class="loc-dep"> · ' + echappe(a.departement_nom || "") + (esp || " ")
      + (a.departement ? "(" + echappe(a.departement) + ")" : "") + "</span>";
  }

  /* Zone ABC d'un programme : celle réglée dans l'admin (colonne « zone »,
     supabase/correctif-05-programmes.sql), sinon celle de sa commune quand
     un de nos programmes y est déjà (zonage du 26 juin 2026). */
  var ZONES_COMMUNES = { "communay": "B1", "saint-julien": "C", "gleizé": "B1", "les chères": "B1",
    "bassens": "C", "bourg-saint-christophe": "B1", "frans": "B2", "savigneux": "C", "coublevie": "B1",
    "la chapelle-de-guinchay": "C", "drancy": "IDF", "thorigné-fouillard": "B1" };
  function zoneDe(a) {
    if (a && a.zone) return a.zone;
    return a ? (ZONES_COMMUNES[String(a.ville || "").trim().toLowerCase()] || null) : null;
  }

  var VERSIONS = {}, TAILLES = {};
  $$('img[src^="/assets/img/"][src*="?v="]').forEach(function (im) {
    var s = im.getAttribute("src");
    VERSIONS[s.split("?")[0]] = s;
    if (im.getAttribute("srcset")) TAILLES[s] = im.getAttribute("srcset");
  });
  /* petite version de la photo pour les téléphones (outils/photos-mobile.mjs) */
  function tailles(src, sizes) {
    return TAILLES[src] ? '" srcset="' + echappe(TAILLES[src]) + '" sizes="' + sizes : "";
  }

  /* chemin d'une image sans son empreinte (?v=…) ni le domaine */
  function chemin(src) {
    return String(src || "").replace(/^https?:\/\/[^/]+(?=\/assets\/)/, "").split("?")[0];
  }

  /* Les programmes créés depuis l'admin, absents des pages écrites à
     l'avance, sont ajoutés là où les programmes sont listés : menu
     « Programmes », carte des territoires, pages de territoire, carrousels,
     listes « Programme visé » et formulaire de contact. Chaque ajout porte
     data-base, pour être refait proprement à la réponse suivante. */
  function nouvellesParmi(toutes, liens) {
    return toutes.filter(function (a) { return liens.indexOf(lien(a)) === -1; });
  }
  function pluriel(n) { return n + " programme" + (n > 1 ? "s" : ""); }

  function completerMenu(toutes) {
    var menus = $$(".menu-prog");
    if (!menus.length && !$("#tiroir-prog") && !$("#carte-terr")) return;
    var liens = $$(".menu-prog a.mp-prog:not([data-base])").map(function (x) { return x.getAttribute("href"); });
    var neuves = nouvellesParmi(toutes, liens);
    var parDep = {};
    neuves.forEach(function (a) { (parDep[a.departement] = parDep[a.departement] || []).push(a); });

    menus.forEach(function (menu) {
      $$("[data-base]", menu).forEach(function (el) { el.remove(); });
      var total = $$("a.mp-prog", menu).length + neuves.length;
      Object.keys(parDep).forEach(function (dep) {
        var groupe = null;
        $$(".mp-groupe", menu).forEach(function (g) {
          var s = g.querySelector(".mp-dep span");
          if (s && s.textContent.trim().indexOf(dep + " ") === 0) groupe = g;
        });
        if (!groupe) {
          var cols = $$(".mp-col", menu);
          if (!cols.length) return;
          var col = cols.reduce(function (m, c) { return c.children.length < m.children.length ? c : m; }, cols[0]);
          groupe = document.createElement("div");
          groupe.className = "mp-groupe";
          groupe.dataset.base = "";
          groupe.innerHTML = '<a class="mp-dep" href="/programmes.html"><b>' + echappe(parDep[dep][0].departement_nom || "Département " + dep)
            + "</b><span>" + echappe(dep) + " · </span></a>";
          col.appendChild(groupe);
        }
        parDep[dep].forEach(function (a) {
          var l = document.createElement("a");
          l.className = "mp-prog";
          l.href = lien(a);
          l.dataset.base = a.slug;
          l.innerHTML = "<b>" + echappe(a.ville) + "</b><span>" + echappe(a.nom) + "</span>";
          groupe.appendChild(l);
        });
        var span = groupe.querySelector(".mp-dep span");
        if (span) span.textContent = dep + " · " + pluriel($$("a.mp-prog", groupe).length);
      });
      var tout = menu.querySelector(".mp-tout strong");
      if (tout && /\d+/.test(tout.textContent)) tout.textContent = tout.textContent.replace(/\d+/, total);
    });

    /* menu du téléphone et carte de France : nombre de programmes par département */
    var tiroir = $("#tiroir-prog > div");
    if (tiroir) {
      $$("[data-base]", tiroir).forEach(function (el) { el.remove(); });
      Object.keys(parDep).forEach(function (dep) {
        var nomDep = parDep[dep][0].departement_nom || "";
        var lienDep = $$("a", tiroir).filter(function (x) { return nomDep && x.firstChild && x.firstChild.nodeValue === nomDep; })[0];
        var span = lienDep && lienDep.querySelector("span");
        if (span) {
          if (span.dataset.n0 == null) span.dataset.n0 = parseInt(span.textContent, 10) || 0;
          span.textContent = pluriel(Number(span.dataset.n0) + parDep[dep].length);
        } else {
          var tout = tiroir.querySelector(".tiroir-tout");
          var n = document.createElement("a");
          n.href = "/programmes.html";
          n.dataset.base = "";
          n.innerHTML = echappe(nomDep || "Département " + dep) + "<span>" + pluriel(parDep[dep].length) + "</span>";
          tiroir.insertBefore(n, tout);
        }
      });
    }
    $$("#carte-terr .zone").forEach(function (z) {
      if (z.dataset.nb0 == null) z.dataset.nb0 = z.dataset.nb || "";
      var dep = Object.keys(parDep).filter(function (d) { return parDep[d][0].departement_nom === z.dataset.nom; })[0];
      var n = (parseInt(z.dataset.nb0, 10) || 0) + (dep ? parDep[dep].length : 0);
      z.dataset.nb = dep ? pluriel(n) : z.dataset.nb0;
      z.setAttribute("aria-label", z.dataset.nom + ", " + z.dataset.nb);
      var titre = z.querySelector("title");
      if (titre) {
        if (titre.dataset.t0 == null) titre.dataset.t0 = titre.textContent;
        titre.textContent = dep ? titre.dataset.t0.replace(/\d+ programmes?/, pluriel(n)) : titre.dataset.t0;
      }
    });
  }

  /* Nombres de programmes écrits dans les pages (data-nbprog = "tout" ou
     numéro du département) : un programme créé depuis l'admin y est compté.
     Un texte modifié depuis l'admin (table « textes ») n'est pas touché. */
  function completerNombres(toutes) {
    var neuves = toutes.filter(function (a) { return !a.page_statique; });
    $$("[data-nbprog]").forEach(function (el) {
      var cle = el.closest("[data-e]");
      if (cle && lignesTextes[cle.getAttribute("data-e")]) return;
      if (el.dataset.n0 == null) {
        var m = el.textContent.match(/\d+/);
        if (!m) return;
        el.dataset.n0 = m[0];
      }
      var code = el.dataset.nbprog;
      var plus = neuves.filter(function (a) { return code === "tout" || a.departement === code; }).length;
      var n = Number(el.dataset.n0) + plus;
      var t = el.firstChild && el.firstChild.nodeType === 3 && el.childNodes.length === 1 ? el.firstChild : null;
      if (!t) return;
      var neuf = t.nodeValue.replace(/\d+/, String(n)).replace(/programmes?\b/, n > 1 ? "programmes" : "programme");
      if (neuf !== t.nodeValue) t.nodeValue = neuf;
    });
  }

  /* pages de territoire : les cartes des programmes du département */
  function completerTerritoire(toutes) {
    var m = location.pathname.match(/\/territoires\/([a-z0-9-]+)/);
    if (!m) return;
    var dep = $('.mp-dep[href="/territoires/' + m[1] + '.html"] span');
    var code = dep ? dep.textContent.trim().split(" ")[0] : "";
    var grille = $("main .cards");
    if (!code || !grille) return;
    $$("[data-base]", grille).forEach(function (el) { el.remove(); });
    var liens = $$("a.card", grille).map(function (x) { return x.getAttribute("href"); });
    nouvellesParmi(toutes.filter(function (a) { return a.departement === code; }), liens).forEach(function (a) {
      grille.insertAdjacentHTML("beforeend", carte(a));
      grille.lastElementChild.dataset.base = a.slug;
    });
  }

  /* listes « Programme visé » (simulateur) et formulaire de contact */
  function completerListes(toutes) {
    var sim = $("#sim-prog");
    if (sim) {
      $$("option[data-base]", sim).forEach(function (o) { o.remove(); });
      var connus = $$("option", sim).map(function (o) { return o.value; });
      toutes.forEach(function (a) {
        var z = zoneDe(a), o = sim.querySelector('option[value="' + a.slug + '"]');
        /* zone changée dans l'admin : le calcul suit (sauf plafonds abaissés) */
        if (o && a.zone && o.dataset.zone !== a.zone && !o.hasAttribute("data-abaisse")) o.dataset.zone = a.zone;
        if (connus.indexOf(a.slug) > -1 || !z) return;
        o = document.createElement("option");
        o.value = a.slug;
        o.dataset.zone = z;
        o.dataset.commune = a.ville;
        o.dataset.base = "";
        o.textContent = a.ville + " (" + a.departement + ") · " + a.nom;
        /* à côté des programmes de la même commune, sinon du même département */
        var opts = $$("option", sim);
        var voisins = opts.filter(function (x) { return x.dataset.commune === a.ville; });
        if (!voisins.length) voisins = opts.filter(function (x) { return x.value && x.textContent.indexOf("(" + a.departement + ")") > -1; });
        var apres = voisins[voisins.length - 1];
        if (apres) apres.after(o); else sim.appendChild(o);
      });
      if (sim.homeliaRafraichir) sim.homeliaRafraichir();
      var rfr = $("#rfr");
      if (rfr) rfr.dispatchEvent(new Event("input"));
    }
    var contact = $("#programme");
    if (contact) {
      $$("option[data-base]", contact).forEach(function (o) { o.remove(); });
      var deja = $$("option", contact).map(function (o) { return o.dataset.slug; });
      toutes.forEach(function (a) {
        if (deja.indexOf(a.slug) > -1) return;
        var o = document.createElement("option");
        o.dataset.slug = a.slug;
        o.dataset.base = "";
        o.value = o.textContent = a.ville + " (" + a.departement + ") · " + a.nom;
        contact.appendChild(o);
      });
      if (contact.homeliaRafraichir) contact.homeliaRafraichir();
      var voulu = new URLSearchParams(location.search).get("programme");
      var choisi = voulu && contact.querySelector('option[data-base][data-slug="' + voulu.replace(/[^a-z0-9-]/gi, "") + '"]');
      if (choisi && contact.selectedIndex <= 0) {
        contact.value = choisi.value;
        var msg = $("#message");
        if (msg) msg.placeholder = "Je souhaite des informations sur " + choisi.value + ".";
      }
    }
  }

  /* Photos modifiées depuis l'admin : sur les fiches écrites à l'avance et
     sur leurs cartes, la photo de la base remplace celle de la page, dans
     le même cadre (rien ne bouge). */
  function poserPhoto(img, src) {
    if (!img || !src || chemin(img.getAttribute("src")) === chemin(src)) return;
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.src = src;
  }
  function appliquerPhotos(toutes) {
    var parLien = {};
    toutes.forEach(function (a) { if (a.page_statique) parLien[a.page_statique] = a; });
    $$("a.card").forEach(function (c) {
      var a = parLien[c.getAttribute("href")];
      if (a && a.image_url) poserPhoto(c.querySelector(".card-img img"), a.image_url);
    });
    var meta = $('meta[name="programme"]');
    var a = meta ? toutes.filter(function (x) { return x.slug === meta.content; })[0] : null;
    if (!a) return;
    var tete = $("main .chevauche img"), ancienne = tete ? chemin(tete.getAttribute("src")) : "";
    if (a.image_url) poserPhoto(tete, a.image_url);
    /* les autres photos de la fiche (à côté du texte, sous la situation) :
       la seconde photo si elle est réglée, sinon la photo principale là où
       la page la répétait */
    $$("main section:not(.chevauche) img").forEach(function (im) {
      if (im.closest(".cards,.carte,.rail,#lots") || /plan/.test(im.getAttribute("src") || "")) return;
      if (a.image2_url) poserPhoto(im, a.image2_url);
      else if (a.image_url && chemin(im.getAttribute("src")) === ancienne) poserPhoto(im, a.image_url);
    });
    /* plaquette : une même photo ne s'imprime qu'une fois */
    var vues = {};
    $$("main img").forEach(function (im) {
      im.classList.remove("deja-vue");
      if (im.closest(".cards,.carte")) return;
      var f = chemin(im.getAttribute("src"));
      if (vues[f]) im.classList.add("deja-vue"); else vues[f] = true;
    });
    /* zone réglée dans l'admin : le simulateur de la fiche la suit */
    var sim = $("#sim-form"), rfr = $("#rfr");
    if (sim && rfr && a.zone && a.zone !== sim.dataset.zone && !sim.hasAttribute("data-abaisse")) {
      sim.dataset.zone = a.zone;
      rfr.dispatchEvent(new Event("input"));
    }
  }

  /* ---------------- plans des logements à télécharger ----------------
     Plans déposés dans l'admin (colonne « plans » : [{libelle, url}], fichiers
     du rangement « plans »). Sur la fiche, le bloc n'apparaît que si le
     programme a au moins un plan : rien ne s'affiche avant le passage de
     supabase/correctif-05-programmes.sql. Le visiteur laisse nom, prénom,
     e-mail et téléphone ; la demande est rangée dans « messages » (onglet
     Demandes de l'admin), l'alerte e-mail part, puis le plan se télécharge.
     Le bloc ne s'imprime pas dans la plaquette (règle .plans-dl de site.css). */
  var MEMO_CONTACT = "homelia-contact-plan";
  function adresseTelechargement(p) {
    var url = String(p.url || "");
    /* rangement Supabase : « ?download= » fait enregistrer le fichier au lieu de l'ouvrir */
    if (/\/storage\/v1\/object\/public\//.test(url)) {
      var ext = (url.split("?")[0].match(/\.[a-z0-9]{2,4}$/i) || [""])[0];
      var nom = String(p.libelle || "plan").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
      return url + (url.indexOf("?") > -1 ? "&" : "?") + "download=" + encodeURIComponent("plan-" + (nom || "logement") + ext.toLowerCase());
    }
    return url;
  }
  function telecharger(p) {
    var l = document.createElement("a");
    l.href = adresseTelechargement(p);
    l.setAttribute("download", "");
    l.rel = "noopener";
    document.body.appendChild(l);
    l.click();
    l.remove();
  }
  function plansValides(form) {
    var ok = true;
    $$("[data-req]", form).forEach(function (f) {
      var bon = f.type === "checkbox" ? f.checked : f.value.trim().length > 1;
      if (bon && f.type === "email") bon = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value.trim());
      if (bon && f.type === "tel") bon = /^\+?\d{10,15}$/.test(f.value.replace(/[\s.\-()]/g, ""));
      f.closest(".fw").classList.toggle("bad", !bon);
      if (!bon) ok = false;
    });
    var premier = $(".bad [data-req]", form);
    if (premier) premier.focus();
    return ok;
  }
  function afficherPlans(a) {
    var ancien = $("#plans-logements");
    if (ancien) ancien.remove();
    var plans = (a && Array.isArray(a.plans) ? a.plans : []).filter(function (p) { return p && p.url && p.libelle; });
    if (!plans.length) return;
    var sim = $("#sim-form"), fin = $("main .final");
    var avant = (sim && sim.closest("section")) || $("#a-autres-bloc") || (fin && fin.closest("section"));
    if (!avant) return;
    var sec = document.createElement("section");
    sec.id = "plans-logements";
    sec.className = "plans-dl";
    var fleche = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>';
    sec.innerHTML = '<div class="wrap">'
      + '<div class="sec-tete"><div><p class="eyebrow">Plans des logements</p>'
      + '<h2 class="titre">Télécharger un plan</h2></div>'
      + '<p class="sec-intro">Choisissez un logement, laissez vos coordonnées&nbsp;: le plan se télécharge aussitôt.</p></div>'
      + '<ul class="plans-liste">' + plans.map(function (p, i) {
          var pdf = /\.pdf(\?|$)/i.test(p.url);
          return '<li><span class="plans-nom"><b>' + echappe(p.libelle) + "</b><small>" + (pdf ? "PDF" : "Image") + "</small></span>"
            + '<button class="btn btn-sm btn-ghost" type="button" data-plan="' + i + '" aria-controls="plans-form">Télécharger ' + fleche + "</button></li>";
        }).join("") + "</ul>"
      + '<form class="form plans-form" id="plans-form" novalidate hidden>'
      + '<p class="plans-choisi" id="plans-choisi"></p>'
      + '<div class="row"><div class="fw"><label for="pl-nom">Nom *</label><input id="pl-nom" name="nom" type="text" autocomplete="family-name" data-req><span class="err">Merci d\'indiquer votre nom.</span></div>'
      + '<div class="fw"><label for="pl-prenom">Prénom *</label><input id="pl-prenom" name="prenom" type="text" autocomplete="given-name" data-req><span class="err">Merci d\'indiquer votre prénom.</span></div></div>'
      + '<div class="row"><div class="fw"><label for="pl-email">Adresse e-mail *</label><input id="pl-email" name="email" type="email" autocomplete="email" data-req><span class="err">Merci d\'indiquer une adresse e-mail valide.</span></div>'
      + '<div class="fw"><label for="pl-tel">Téléphone *</label><input id="pl-tel" name="tel" type="tel" autocomplete="tel" data-req><span class="err">Merci d\'indiquer un numéro de téléphone valide.</span></div></div>'
      + '<div class="fw"><label class="check"><input id="pl-rgpd" type="checkbox" data-req><span>J\'accepte que mes coordonnées servent à m\'envoyer ce plan et à me recontacter au sujet de ce programme, conformément à la <a href="/confidentialite.html">politique de confidentialité</a>. *</span></label>'
      + '<span class="err">Merci d\'accepter l\'utilisation de vos coordonnées.</span></div>'
      + '<div class="plans-actions"><button class="btn" type="submit">Télécharger le plan ' + fleche + '</button>'
      + '<button class="btn btn-ghost" type="button" data-fermer>Annuler</button></div>'
      + '<div class="form-ok" id="plans-ok" role="status"></div>'
      + "</form></div>";
    avant.parentNode.insertBefore(sec, avant);

    var form = $("#plans-form", sec), ok = $("#plans-ok", sec), choisi = null;
    try {
      var memo = JSON.parse(sessionStorage.getItem(MEMO_CONTACT) || "null");
      if (memo) ["nom", "prenom", "email", "tel"].forEach(function (k) { if (memo[k]) form.elements[k].value = memo[k]; });
    } catch (e) { /* stockage indisponible */ }
    $$("[data-plan]", sec).forEach(function (b) {
      b.addEventListener("click", function () {
        choisi = plans[Number(b.dataset.plan)];
        $$("[data-plan]", sec).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        $("#plans-choisi", sec).innerHTML = "Plan «&nbsp;<b>" + echappe(choisi.libelle) + "</b>&nbsp;», <b>" + echappe(a.ville) + "</b> · " + echappe(a.nom);
        ok.classList.remove("show");
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
        var vide = $$("input:not([type=checkbox])", form).filter(function (f) { return !f.value.trim(); })[0];
        (vide || $("button[type=submit]", form)).focus({ preventScroll: true });
      });
    });
    $("[data-fermer]", sec).addEventListener("click", function () {
      form.hidden = true;
      $$("[data-plan]", sec).forEach(function (x) { x.removeAttribute("aria-pressed"); });
    });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!choisi || !plansValides(form)) return;
      var nom = form.elements.nom.value.trim(), prenom = form.elements.prenom.value.trim(),
          email = form.elements.email.value.trim(), tel = form.elements.tel.value.trim(),
          bouton = $("button[type=submit]", form), plan = choisi;
      var programme = a.ville + (a.departement ? " (" + a.departement + ")" : "") + " · " + a.nom;
      bouton.disabled = true;
      var r;
      try {
        r = await envoyerMessage({
          nom: prenom + " " + nom, email: email, telephone: tel, annonce: a.id || null,
          contenu: "Téléchargement du plan « " + plan.libelle + " ».\nProgramme : " + programme + "."
        }, { type: "Téléchargement de plan", programme: programme + ", plan « " + plan.libelle + " »" });
      } catch (err) { r = { error: err }; }
      bouton.disabled = false;
      if (!r || r.error) {
        ok.classList.add("show", "ko");
        ok.textContent = "Le téléchargement n'a pas pu démarrer. Réessayez dans un instant, ou appelez-nous au 04\u00A065\u00A084\u00A087\u00A011.";
        return;
      }
      try { sessionStorage.setItem(MEMO_CONTACT, JSON.stringify({ nom: nom, prenom: prenom, email: email, tel: tel })); } catch (err) { /* idem */ }
      telecharger(plan);
      ok.classList.remove("ko");
      ok.innerHTML = "Merci " + echappe(prenom) + ", le plan «&nbsp;" + echappe(plan.libelle) + "&nbsp;» se télécharge. "
        + 'S\'il ne s\'ouvre pas, <a href="' + echappe(adresseTelechargement(plan)) + '" download rel="noopener">cliquez ici</a>.';
      ok.classList.add("show");
    });
  }

  /* ---------------- plafonds de ressources réglés dans l'admin ----------------
     Table « plafonds » (correctif 05). Elle n'est demandée qu'une fois la
     colonne « plans » présente dans les annonces (même correctif) : avant,
     aucune requête, donc aucune erreur, et site.js garde ses montants. */
  async function lirePlafonds() {
    var r;
    try { r = await db.from("plafonds").select("zone,personnes,montant"); } catch (e) { return null; }
    if (!r || r.error || !r.data || !r.data.length) return null;
    var g = { A: [], B1: [], B2_C: [] };
    r.data.forEach(function (l) {
      if (g[l.zone] && l.personnes >= 1 && l.personnes <= 7) g[l.zone][l.personnes - 1] = Number(l.montant);
    });
    window.HOMELIA_PLAFONDS = g;
    if (window.homeliaPlafonds) window.homeliaPlafonds(g);
    return g;
  }

  /* Dernier état connu, gardé dans le navigateur : à la visite suivante, le
     menu et les photos sont complétés tout de suite, sans attendre le réseau. */
  var MEMO_ANN = "homelia-annonces";
  var CHAMPS_MEMO = ["id", "slug", "nom", "ville", "departement", "departement_nom", "statut", "typologies",
    "prix", "prix_libelle", "logements", "accroche", "specs", "image_url", "image2_url", "page_statique",
    "prix_num", "zone", "mis_en_avant", "ordre"];
  function memoriserAnnonces(toutes) {
    try {
      localStorage.setItem(MEMO_ANN, JSON.stringify(toutes.map(function (a) {
        var l = {}; CHAMPS_MEMO.forEach(function (k) { if (a[k] != null) l[k] = a[k]; }); return l;
      })));
    } catch (e) { /* navigation privée : on s'en passe */ }
  }
  function completerPages(toutes) {
    try { completerMenu(toutes); } catch (e) { /* une page sans menu */ }
    try { completerTerritoire(toutes); } catch (e) { /* idem */ }
    try { completerNombres(toutes); } catch (e) { /* idem */ }
    try { appliquerPhotos(toutes); } catch (e) { /* idem */ }
  }
  function completerDepuisMemo() {
    try {
      var memo = JSON.parse(localStorage.getItem(MEMO_ANN) || "null");
      if (Array.isArray(memo) && memo.length) completerPages(memo);
    } catch (e) { /* mémoire illisible : on attend la base */ }
  }

  /* carrousel « Nos programmes » de l'accueil : réglé depuis l'admin
     (case « Dans la bande Nos programmes ») une fois la colonne « carrousel »
     créée ; avant, seuls les programmes nouveaux s'ajoutent à la bande. */
  function reprendreRail(rail, toutes) {
    var regle = toutes.some(function (a) { return "carrousel" in a; });
    $$("[data-base]", rail).forEach(function (el) { el.remove(); });
    if (regle) {
      var choix = toutes.filter(function (a) { return a.carrousel; });
      if (!choix.length) return;
      rail.innerHTML = choix.map(function (a) { return carte(a); }).join("");
    } else {
      var liens = $$("a.card", rail).map(function (x) { return x.getAttribute("href"); });
      nouvellesParmi(toutes.filter(function (a) { return !a.page_statique; }), liens).forEach(function (a) {
        rail.insertAdjacentHTML("beforeend", carte(a));
        rail.lastElementChild.dataset.base = a.slug;
      });
    }
    if (window.homeliaRail) window.homeliaRail();
  }

  async function reprendreAnnonces() {
    var rotator = $("#heroRotator"), liste = $("#liste"), rail = $("#rail");
    var toutes = await annonces();
    if (!toutes || !toutes.length) return;
    memoriserAnnonces(toutes);
    completerPages(toutes);
    try { completerListes(toutes); } catch (e) { /* page sans liste */ }
    if ("plans" in toutes[0]) {
      lirePlafonds();
      /* fiche écrite à l'avance : ses plans à télécharger */
      var meta = $('meta[name="programme"]');
      var fiche = meta ? toutes.filter(function (x) { return x.slug === meta.content; })[0] : null;
      if (fiche) try { afficherPlans(fiche); } catch (e) { /* bloc facultatif */ }
    }

    if (rotator) {
      var avant = toutes.filter(function (a) { return a.mis_en_avant; });
      if (!avant.length) avant = toutes.slice(0, 5);
      $$(".slide", rotator).forEach(function (sl) { sl.remove(); });
      rotator.insertAdjacentHTML("afterbegin", avant.map(function (a, i) { return diapo(a, i === 0); }).join(""));
      if (window.homeliaInitRotator) window.homeliaInitRotator();
    }

    if (rail) reprendreRail(rail, toutes);

    if (liste) {
      var connus = $$("[data-slug]", liste).map(function (el) { return el.dataset.slug; });
      var nouvelles = toutes.filter(function (a) { return connus.indexOf(a.slug) === -1; });
      nouvelles.forEach(function (a) {
        var bloc = document.createElement("div");
        bloc.dataset.slug = a.slug;
        bloc.dataset.dep = a.departement;
        bloc.dataset.typo = typologies(a.typologies).join(" ");
        bloc.dataset.prix = a.prix_num || "";
        bloc.dataset.statut = (a.statut || "").toLowerCase();
        bloc.dataset.texte = [a.ville, a.nom, a.departement_nom, a.departement, a.accroche]
          .filter(Boolean).join(" ").toLowerCase();
        bloc.innerHTML = carte(a);
        liste.appendChild(bloc);
      });
      if (nouvelles.length && window.homeliaFiltrer) window.homeliaFiltrer();
    }
  }


  /* ---------------- favoris sur les pages publiques ---------------- */
  var COEUR = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.6-7-9.4A3.8 3.8 0 0112 8a3.8 3.8 0 017 2.6C19 15.4 12 20 12 20z"/></svg>';
  var parSlug = null;

  function slugDeLien(href) {
    if (!href) return null;
    var m = href.match(/\/programmes\/([a-z0-9-]+)\.html/);
    if (m) return m[1];
    m = href.match(/\/annonce\.html\?a=([a-z0-9-]+)/);
    return m ? m[1] : null;
  }

  async function activerFavoris() {
    if (!actif) return;
    if (!parSlug) {
      var toutes = await annonces();
      if (!toutes) return;
      parSlug = {};
      toutes.forEach(function (a) { parSlug[a.slug] = a; });
    }
    var mesIds = [];
    if (session) {
      var r = await db.from("favoris").select("annonce");
      mesIds = (r.data || []).map(function (f) { return f.annonce; });
    }

    /* un cœur sur chaque carte de programme */
    $$("a.card").forEach(function (carte) {
      var a = parSlug[slugDeLien(carte.getAttribute("href"))];
      var visuel = carte.querySelector(".card-img");
      if (!a || !visuel || visuel.querySelector(".fav")) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "fav";
      b.dataset.fav = a.id;
      b.innerHTML = COEUR;
      visuel.appendChild(b);
    });

    /* un bouton sur les fiches programme rédigées */
    var meta = $('meta[name="programme"]');
    var fiche = meta ? parSlug[meta.content] : null;
    var barre = $(".phead .hero-cta");
    if (fiche && barre && !barre.querySelector("[data-fav]")) {
      var gros = document.createElement("button");
      gros.type = "button";
      gros.className = "btn btn-line";
      gros.dataset.fav = fiche.id;
      gros.dataset.texte = "1";
      barre.appendChild(gros);
    }

    $$("[data-fav]").forEach(function (b) {
      var actifFav = mesIds.indexOf(b.dataset.fav) > -1;
      peindre(b, actifFav);
      if (b.dataset.lie) return;
      b.dataset.lie = "1";
      b.addEventListener("click", async function (e) {
        e.preventDefault();
        e.stopPropagation();
        var res = await basculerFavori(b.dataset.fav);
        if (res !== null) peindre(b, res);
      });
    });
  }

  function peindre(b, estFavori) {
    b.setAttribute("aria-pressed", String(estFavori));
    if (b.dataset.texte) {
      b.textContent = estFavori ? "Retirer de mes favoris" : "Ajouter à mes favoris";
    } else {
      b.setAttribute("aria-label", estFavori ? "Retirer des favoris" : "Ajouter aux favoris");
      b.title = estFavori ? "Retirer des favoris" : "Ajouter aux favoris";
    }
  }

  /* ---------------- textes modifiés depuis un compte admin ----------------
     Chaque texte modifiable d'une page porte un repère « data-e ». Un compte
     responsable peut le changer sur place (edition.js) : le nouveau texte est
     rangé dans la table « textes » et posé ici, pour tous les visiteurs. Le
     dernier état connu est gardé dans le navigateur : à la visite suivante il
     est posé tout de suite, sans attendre le réseau. Toutes les heures, les
     textes modifiés sont recopiés dans les pages elles-mêmes
     (outils/textes-modifiables.mjs --recopier). */
  var PAGE = location.pathname === "/" ? "/index.html" : location.pathname.replace(/\/$/, "").replace(/(\/[^\/.]+)$/, "$1.html");
  var MEMO = "homelia-textes:" + PAGE;
  var lignesTextes = {};   /* repère -> { html, origine } */
  var BALISES = { B: 1, STRONG: 1, I: 1, EM: 1, SUP: 1, SUB: 1, SMALL: 1, SPAN: 1, A: 1 };
  var JETEES = { SCRIPT: 1, STYLE: 1, SVG: 1, MATH: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, TEMPLATE: 1, NOSCRIPT: 1,
    TEXTAREA: 1, SELECT: 1, BUTTON: 1, TITLE: 1, HEAD: 1 };

  function texteSur(t) {
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\u00a0/g, "&nbsp;");
  }
  /* Un lien ne peut mener qu'à une adresse web, un courriel, un téléphone ou
     une page du site : jamais à un script. */
  function lienPermis(h) {
    h = String(h == null ? "" : h).trim().replace(/^(https?:\/\/|mailto:|tel:)/i, function (x) { return x.toLowerCase(); });
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/.test(h)) return "";
    return h.replace(/"/g, "%22").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/\s/g, "%20");
  }
  function lienSur(h) { return lienPermis(h).replace(/&/g, "&amp;"); }
  /* Réécrit un contenu sous une seule forme : du texte, gras, italique, lien,
     retour à la ligne. Tout le reste est retiré (les balises inconnues) ou
     jeté avec son contenu (script, style, image…). C'est aussi la seule forme
     que la base accepte. */
  function serie(noeud) {
    var out = "", i, n, tag, dedans, attrs, h, c;
    for (i = 0; i < noeud.childNodes.length; i++) {
      n = noeud.childNodes[i];
      if (n.nodeType === 3) { out += texteSur(n.nodeValue.replace(/[ \t\n\r\f]+/g, " ")); continue; }
      if (n.nodeType !== 1) continue;
      tag = n.tagName.toUpperCase();
      if (tag === "BR") { out += "<br>"; continue; }
      if (JETEES[tag]) continue;
      dedans = serie(n);
      if (tag === "DIV" || tag === "P" || tag === "LI") {       /* blocs ajoutés par le navigateur */
        if (dedans) out += (out && !/<br>$/.test(out) ? "<br>" : "") + dedans;
        continue;
      }
      if (!BALISES[tag] || !dedans.replace(/&nbsp;|\s|<br>/g, "")) { out += dedans; continue; }
      if (tag === "SPAN" && n.getAttribute("style") && !n.getAttribute("class")) { out += dedans; continue; }
      attrs = "";
      if (tag === "A") {
        h = lienSur(n.getAttribute("href"));
        if (!h) { out += dedans; continue; }
        attrs = ' href="' + h + '"';
        if (n.getAttribute("target") === "_blank" || /^https?:/.test(h)) attrs += ' target="_blank" rel="noopener"';
      }
      c = (n.getAttribute("class") || "").replace(/[^a-zA-Z0-9 _-]/g, "").replace(/ +/g, " ").trim();
      if (c) attrs += ' class="' + c + '"';
      out += "<" + tag.toLowerCase() + attrs + ">" + dedans + "</" + tag.toLowerCase() + ">";
    }
    return out;
  }
  function canon(noeud) {
    return serie(noeud).replace(/ {2,}/g, " ").replace(/^(?: |<br>)+|(?: |<br>)+$/g, "");
  }
  function nettoyer(html) {
    var t = document.createElement("template");
    t.innerHTML = String(html == null ? "" : html);
    return canon(t.content);
  }

  function poserTextes() {
    $$("[data-e]").forEach(function (el) {
      if (el.isContentEditable) return;
      var l = lignesTextes[el.getAttribute("data-e")];
      if (!l) {       /* la modification a été retirée : retour au texte de la page */
        if (el.homeliaOrigine != null && canon(el) !== el.homeliaOrigine) el.innerHTML = el.homeliaOrigine;
        return;
      }
      if (el.homeliaOrigine == null) el.homeliaOrigine = canon(el);
      var propre = nettoyer(l.html);
      if (propre && propre !== canon(el)) el.innerHTML = propre;
    });
  }

  function memoriserTextes() {
    try {
      if (Object.keys(lignesTextes).length) localStorage.setItem(MEMO, JSON.stringify(lignesTextes));
      else localStorage.removeItem(MEMO);
    } catch (e) { /* navigation privée : on s'en passe */ }
  }

  async function lireTextes(force) {
    if (!actif || !$("[data-e]")) return;
    /* tant que la table n'existe pas, on ne la redemande pas à chaque page */
    try { if (!force && sessionStorage.getItem("homelia-textes-absents")) return; } catch (e) { /* idem */ }
    var r;
    try { r = await db.from("textes").select("page,cle,html,origine").in("page", [PAGE, "*"]); }
    catch (e) { return; }
    if (r.error) {
      try { sessionStorage.setItem("homelia-textes-absents", "1"); } catch (e) { /* idem */ }
      return;
    }
    try { sessionStorage.removeItem("homelia-textes-absents"); } catch (e) { /* idem */ }
    lignesTextes = {};
    (r.data || []).forEach(function (l) { lignesTextes[l.cle] = { html: l.html, origine: l.origine }; });
    memoriserTextes();
    poserTextes();
  }

  function appliquerTextes() {
    if (!$("[data-e]")) return;
    try {
      var memo = JSON.parse(localStorage.getItem(MEMO) || "null");
      if (memo && typeof memo === "object") { lignesTextes = memo; poserTextes(); }
    } catch (e) { /* mémoire illisible : on attend la base */ }
    lireTextes(false);
  }

  /* L'outil de modification n'est chargé que pour un compte responsable. Son
     adresse est dans la page (<link rel="edition">), tenue à jour par
     versionner.mjs comme celle des autres fichiers. */
  function chargerEdition() {
    var l = $('link[rel="edition"]');
    if (!l || !estResponsable() || $("script[data-edition]")) return;
    var s = document.createElement("script");
    s.src = l.getAttribute("href");
    s.setAttribute("data-edition", "");
    document.head.appendChild(s);
  }

  async function init() {
    appliquerTextes();
    completerDepuisMemo();
    if (!actif) { majEntete(); prevenir(); return; }
    /* Si le réseau ne répond pas, on n'attend pas indéfiniment : la page doit
       s'afficher, quitte à considérer le visiteur comme déconnecté. */
    function limite(promesse, ms) {
      return Promise.race([promesse, new Promise(function (_, rejette) {
        setTimeout(function () { rejette(new Error("délai dépassé")); }, ms);
      })]);
    }
    try {
      var r = await limite(db.auth.getSession(), 8000);
      session = r.data.session;
      await limite(chargerProfil(), 8000);
    } catch (e) {
      console.error("Session indisponible :", e);
      session = null;
      reseauKo = true;
    }
    majEntete();
    prevenir();
    chargerEdition();
    reprendreAnnonces().then(activerFavoris);
    /* Rien n'est attendu DANS l'écoute : un appel à Supabase qui y serait
       attendu bloque les suivants (le « Enregistrer le nouveau mot de passe »
       ne répondait plus, 06/12/2026). Le travail part juste après. */
    db.auth.onAuthStateChange(function (evenement, s) {
      if (evenement === "PASSWORD_RECOVERY") recuperation = true;
      session = s;
      setTimeout(async function () {
        await chargerProfil();
        majEntete();
        prevenir();
        chargerEdition();
        activerFavoris();
      }, 0);
    });
  }

  /* ---------------- en-tête : bouton compte ---------------- */
  function majEntete() {
    /* Le bouton est présent dès l'affichage : on ne change que son libellé,
       sans le faire apparaître ni disparaître, pour que l'en-tête ne bouge pas. */
    $$("[data-compte]").forEach(function (el) {
      var libelle = el.querySelector("span") || el;
      if (!actif) { el.style.visibility = "hidden"; return; }
      el.style.visibility = "";
      if (session) {
        var nom = (profil && profil.nom) || session.user.email.split("@")[0];
        libelle.textContent = estResponsable() ? "Configuration" : "Mon espace";
        el.href = estResponsable() ? "/admin.html" : "/espace.html";
        el.title = nom;
      } else {
        libelle.textContent = "Connexion";
        el.href = "/connexion.html";
      }
    });
  }

  /* ---------------- annonces ---------------- */
  async function annonces(options) {
    options = options || {};
    if (!actif) return null;
    /* à ordre égal, par commune (la commune d'abord, 23/12/2026) */
    var r = db.from("annonces").select("*").order("ordre").order("ville").order("nom");
    if (options.misEnAvant) r = db.from("annonces").select("*").eq("mis_en_avant", true).order("ordre");
    if (!options.toutes) r = r.eq("publiee", true);
    var res = await r;
    if (res.error) { console.warn("Annonces indisponibles :", res.error.message); return null; }
    return res.data;
  }

  async function annonce(slug) {
    if (!actif) return null;
    var r = await db.from("annonces").select("*").eq("slug", slug).maybeSingle();
    return r.data;
  }

  /* « T2 à T5 » ou « T3 · T4 » -> ['T2','T3','T4','T5'] */
  function typologies(t) {
    var niveaux = (t || "").match(/T\d/g) || [];
    var nums = niveaux.map(function (x) { return Number(x.slice(1)); });
    if (!nums.length) return [];
    if (/\u00e0/.test(t) && nums.length >= 2) {
      var out = [];
      for (var i = Math.min.apply(null, nums); i <= Math.max.apply(null, nums); i++) out.push("T" + i);
      return out;
    }
    return nums.sort().map(function (n) { return "T" + n; });
  }

  /* adresse d'une fiche : la page écrite à l'avance (chemin du site
     seulement), sinon la fiche générique */
  function lien(a) {
    var p = String(a.page_statique || "");
    return /^\/(?!\/)[^\s"'<>]*$/.test(p) ? p : "/annonce.html?a=" + encodeURIComponent(a.slug);
  }

  /* « aux Chères », « au Bourg », « à La Chapelle », « à Communay » */
  function aVille(v) {
    v = String(v == null ? "" : v).trim();
    var m = v.match(/^(Les|Le)\s+(.+)$/);
    return m ? (m[1] === "Les" ? "aux " : "au ") + m[2] : "à " + v;
  }

  /* La base donne « /assets/img/x.jpg », la page « /assets/img/x.jpg?v=… » :
     on reprend l'adresse de la page, sinon la même photo se charge deux fois. */
  function image(a) {
    var src = a.image_url || "/assets/img/communay-1.jpg";
    return VERSIONS[chemin(src)] || src;
  }

  /* ---------------- favoris ---------------- */
  async function mesFavoris() {
    if (!actif || !session) return [];
    var r = await db.from("favoris").select("annonce, cree_le, annonces(*)").order("cree_le", { ascending: false });
    return (r.data || []).map(function (f) { return f.annonces; }).filter(Boolean);
  }

  async function estFavori(id) {
    if (!actif || !session) return false;
    var r = await db.from("favoris").select("annonce").eq("annonce", id).maybeSingle();
    return Boolean(r.data);
  }

  async function basculerFavori(id) {
    if (!session) { window.location.href = "/connexion.html?retour=" + encodeURIComponent(location.pathname + location.search); return null; }
    var deja = await estFavori(id);
    if (deja) { await db.from("favoris").delete().eq("annonce", id); return false; }
    await db.from("favoris").insert({ utilisateur: session.user.id, annonce: id });
    return true;
  }

  /* ---------------- messages ---------------- */
  async function envoyerMessage(m, infos) {
    if (!actif) return { error: { message: "Messagerie non configurée" } };
    m.utilisateur = session ? session.user.id : null;
    var r = await db.from("messages").insert(m);
    if (!r.error) {
      alerter(m, infos || {});
      /* mesure d'audience : le type et le programme, jamais la personne */
      if (window.homeliaSuivre) window.homeliaSuivre("generate_lead", {
        type_demande: (infos && infos.type) || "Message", programme: (infos && infos.programme) || ""
      });
    }
    return r;
  }

  /* Alerte e-mail à chaque demande. Facultatif : tant que HOMELIA_ALERTE.cle
     est vide (supabase-config.js), rien n'est envoyé. Avec une clé, le service
     Web3Forms transmet un court message à l'adresse qui a créé la clé : qui
     rappeler, à quel numéro, pour quel programme. Le texte libre et les revenus
     restent dans l'espace admin. */
  function alerter(m, infos) {
    var a = window.HOMELIA_ALERTE || {};
    if (!a.cle || !window.fetch) return;
    var corps = {
      access_key: a.cle,
      subject: (infos.type || "Nouvelle demande") + " sur le site : " + m.nom,
      from_name: "Site Homelia",
      "Demande": infos.type || "Message",
      "Nom": m.nom,
      "Téléphone": m.telephone || "non indiqué",
      "E-mail": m.email || "non indiqué",
      "Programme": infos.programme || "non précisé"
    };
    if (infos.moment) corps["Moment préféré"] = infos.moment;
    corps["À traiter dans l'espace admin"] = window.location.origin + "/admin.html";
    try {
      window.fetch("https://api.web3forms.com/submit", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(corps)
      }).catch(function () { /* l'alerte ne doit jamais gêner la demande */ });
    } catch (e) { /* idem */ }
  }

  async function mesMessages() {
    if (!actif || !session) return [];
    var r = await db.from("messages").select("*, annonces(nom, ville)").order("cree_le", { ascending: false });
    return r.data || [];
  }

  async function tousLesMessages() {
    if (!actif || !estResponsable()) return [];
    var r = await db.from("messages").select("*, annonces(nom, ville)").order("cree_le", { ascending: false });
    return r.data || [];
  }

  /* Une destination de retour ne peut être qu'un chemin interne. */
  function destination(defaut) {
    var r = new URLSearchParams(window.location.search).get("retour");
    if (r && /^\/[^/\\]/.test(r)) return r;
    return defaut;
  }

  /* ---------------- authentification ---------------- */
  async function connexion(email, mdp) { return await db.auth.signInWithPassword({ email: email, password: mdp }); }
  async function inscription(email, mdp, nom, tel) {
    /* emailRedirectTo : le lien de confirmation ramène sur ce site, et non
       sur l'adresse réglée par défaut dans Supabase (06/12/2026). */
    return await db.auth.signUp({ email: email, password: mdp, options: {
      data: { nom: nom, telephone: tel },
      emailRedirectTo: location.origin + "/connexion.html"
    } });
  }
  async function motDePasseOublie(email) {
    return await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/connexion.html?reinit=1" });
  }
  async function deconnexion() { await db.auth.signOut(); window.location.replace("/index.html"); }
  async function majCompte(champs) { return await db.auth.updateUser(champs); }

  /* ---------------- carte d'annonce (réutilisée partout) ----------------
     Même disposition que les cartes des pages statiques : le type de bien et
     le nom en tête, les informations en pastilles, puis la photo avec la
     bulle de prix en bas à droite. */
  var ICONES = {
    maison: '<svg viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>',
    appartement: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="1.5"/>'
      + '<path d="M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M9 14.5h1.5M13.5 14.5H15M10.5 20.5V18h3v2.5"/></svg>'
  };
  function typeDeBien(a) {
    var t = [a.logements, a.typologies, a.accroche, a.nom].join(" ").toLowerCase();
    if (/appartement/.test(t)) return "appartement";
    if (/maison|pavillon|duplex|jumel/.test(t)) return "maison";
    return "appartement";
  }
  /* La typologie d'abord, puis le reste, sans répéter la typologie. */
  var VIDES = { "en": 1, "et": 1, "à": 1, "a": 1, "de": 1 };
  var TYPES = { "maison": 1, "maisons": 1, "appartement": 1, "appartements": 1 };
  function jetons(x) {
    var j = {};
    (String(x || "").toLowerCase().replace(/·/g, " ").match(/[\wéèêàâîôûç²]+/g) || [])
      .forEach(function (m) { if (!VIDES[m]) j[m] = 1; });
    return j;
  }
  function inclus(a, b) { for (var k in a) if (!b[k]) return false; return true; }
  function infos(typo, specs) {
    var jt = jetons(typo), garde = [];
    specs.forEach(function (sp) {
      var j = jetons(sp), estTypo = Object.keys(j).some(function (k) { return /^t\d$/.test(k); });
      if (!estTypo) { garde.push(sp); return; }
      if (inclus(j, jt)) return;                                   /* même information */
      if (inclus(jt, j)) {
        var reste = Object.keys(j).filter(function (k) { return !jt[k]; });
        if (reste.every(function (k) { return TYPES[k]; })) return; /* « Maisons T4 » : l'icône le dit */
        typo = sp; return;                                           /* « T4 duplex » précise « T4 » */
      }
      garde.push(sp);
    });
    return { typo: typo, reste: garde };
  }
  function carte(a, options) {
    options = options || {};
    var genre = typeDeBien(a), libelle = genre === "maison" ? "Maisons" : "Appartements";
    var i = infos(a.typologies || "", (a.specs || []).slice(0, 5));
    var puces = (i.typo ? '<li class="typo">' + echappe(i.typo) + "</li>" : "")
      + i.reste.slice(0, 4).map(function (s) { return "<li>" + echappe(s) + "</li>"; }).join("");
    var coeur = options.favori
      ? '<button class="fav" type="button" data-fav="' + a.id + '" aria-label="Ajouter aux favoris">'
        + '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.6-7-9.4A3.8 3.8 0 0112 8a3.8 3.8 0 017 2.6C19 15.4 12 20 12 20z"/></svg></button>'
      : "";
    return '<a class="card" href="' + echappe(lien(a)) + '">'
      + '<div class="card-tete"><span class="card-type" title="' + libelle + '">' + ICONES[genre]
      + '<span class="vh">' + libelle + "</span></span>"
      + '<div class="card-titre"><h3>' + echappe(a.ville) + '</h3><p class="loc">' + echappe(a.nom)
      + depart(a) + "</p></div></div>"
      + '<ul class="card-infos">' + puces + "</ul>"
      + '<div class="card-img"><span class="chip">' + echappe(a.statut || "") + "</span>" + coeur
      + '<img src="' + echappe(image(a)) + tailles(image(a), "(max-width:700px) 82vw, 380px") + '" alt="' + echappe(a.nom + " " + aVille(a.ville)) + '" loading="lazy">'
      + '<span class="card-prix"><span><small>' + echappe(a.prix_libelle || "") + "</small><b>"
      + echappe(a.prix || "Nous consulter") + '</b></span><i aria-hidden="true">'
      + '<svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7"/></svg></i></span></div></a>';
  }

  return {
    actif: actif, db: db, init: init, aVille: aVille, auChangement: auChangement, destination: destination,
    pret: function () { return pret; }, enRecuperation: function () { return recuperation; },
    reseauKo: function () { return reseauKo; },
    utilisateur: utilisateur, profil: function () { return profil; }, estResponsable: estResponsable,
    annonces: annonces, annonce: annonce, reprendreAnnonces: reprendreAnnonces, activerFavoris: activerFavoris, lien: lien, image: image, carte: carte,
    mesFavoris: mesFavoris, estFavori: estFavori, basculerFavori: basculerFavori,
    envoyerMessage: envoyerMessage, mesMessages: mesMessages, tousLesMessages: tousLesMessages,
    afficherPlans: afficherPlans, lirePlafonds: lirePlafonds,
    connexion: connexion, inscription: inscription, motDePasseOublie: motDePasseOublie,
    deconnexion: deconnexion, majCompte: majCompte,
    textes: {
      page: PAGE, canon: canon, nettoyer: nettoyer, lien: lienPermis,
      lignes: function () { return lignesTextes; },
      relire: function () { return lireTextes(true); },
      retenir: function (cle, html, origine) { lignesTextes[cle] = { html: html, origine: origine }; memoriserTextes(); }
    },
    echappe: echappe, date: date, $: $, $$: $$
  };
})();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", function () { window.Homelia.init(); });
} else {
  window.Homelia.init();
}
