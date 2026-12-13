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

  /* ---------------- reprise des annonces sur les pages publiques ---------------- */
  function diapo(a, premiere) {
    var specs = (a.specs || []).slice(0, 3).join(" · ");
    return '<article class="slide' + (premiere ? " on" : "") + '" role="tabpanel" aria-hidden="'
      + (premiere ? "false" : "true") + '" aria-label="' + echappe(a.nom + " à " + a.ville) + '">'
      + '<img src="' + echappe(image(a)) + '" alt="' + echappe(a.nom + " à " + a.ville + " (" + a.departement + ")") + '"'
      + (premiere ? "" : ' loading="lazy"') + ">"
      + '<span class="hero-tag">' + echappe(a.statut) + " · " + echappe(a.typologies || "") + "</span>"
      + '<div class="hero-ann"><div><h2>' + echappe(a.nom) + "</h2>"
      + '<div class="loc"><svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-7-10a7 7 0 1114 0c0 5.5-7 10-7 10z"/><circle cx="12" cy="11" r="2.5"/></svg>'
      + echappe(a.ville) + '<span class="loc-dep"> · ' + echappe(a.departement_nom || "") + "\u00A0(" + echappe(a.departement) + ")</span></div>"
      + '<p class="meta">' + echappe(specs) + "</p></div>"
      + '<div class="tarif"><b class="tabnum">' + echappe(a.prix || "Nous consulter") + "</b><span>"
      + echappe(a.prix_libelle || "") + "</span></div>"
      + '<a class="btn" href="' + lien(a) + "\">Voir l'annonce "
      + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M12 5l7 7-7 7"/></svg></a>'
      + "</div></article>";
  }

  async function reprendreAnnonces() {
    var rotator = $("#heroRotator"), liste = $("#liste");
    if (!rotator && !liste) return;   /* la promesse se résout quand même */
    var toutes = await annonces();
    if (!toutes || !toutes.length) return;

    if (rotator) {
      var avant = toutes.filter(function (a) { return a.mis_en_avant; });
      if (!avant.length) avant = toutes.slice(0, 5);
      $$(".slide", rotator).forEach(function (sl) { sl.remove(); });
      rotator.insertAdjacentHTML("afterbegin", avant.map(function (a, i) { return diapo(a, i === 0); }).join(""));
      if (window.homeliaInitRotator) window.homeliaInitRotator();
    }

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
        bloc.dataset.texte = [a.nom, a.ville, a.departement_nom, a.departement, a.accroche]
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
  var PAGE = location.pathname === "/" ? "/index.html" : location.pathname;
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
    var r = db.from("annonces").select("*").order("ordre").order("nom");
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

  function lien(a) { return a.page_statique || ("/annonce.html?a=" + encodeURIComponent(a.slug)); }

  function image(a) {
    return a.image_url || "/assets/img/communay-1.jpg";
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
    if (!r.error) alerter(m, infos || {});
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
    return '<a class="card" href="' + lien(a) + '">'
      + '<div class="card-tete"><span class="card-type" title="' + libelle + '">' + ICONES[genre]
      + '<span class="vh">' + libelle + "</span></span>"
      + '<div class="card-titre"><h3>' + echappe(a.nom) + '</h3><p class="loc">' + echappe(a.ville)
      + '<span class="loc-dep"> · ' + echappe(a.departement_nom || "") + " (" + echappe(a.departement) + ")</span></p></div></div>"
      + '<ul class="card-infos">' + puces + "</ul>"
      + '<div class="card-img"><span class="chip">' + echappe(a.statut || "") + "</span>" + coeur
      + '<img src="' + echappe(image(a)) + '" alt="' + echappe(a.nom + " à " + a.ville) + '" loading="lazy">'
      + '<span class="card-prix"><span><small>' + echappe(a.prix_libelle || "") + "</small><b>"
      + echappe(a.prix || "Nous consulter") + '</b></span><i aria-hidden="true">'
      + '<svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7"/></svg></i></span></div></a>';
  }

  return {
    actif: actif, db: db, init: init, auChangement: auChangement, destination: destination,
    pret: function () { return pret; }, enRecuperation: function () { return recuperation; },
    reseauKo: function () { return reseauKo; },
    utilisateur: utilisateur, profil: function () { return profil; }, estResponsable: estResponsable,
    annonces: annonces, annonce: annonce, reprendreAnnonces: reprendreAnnonces, activerFavoris: activerFavoris, lien: lien, image: image, carte: carte,
    mesFavoris: mesFavoris, estFavori: estFavori, basculerFavori: basculerFavori,
    envoyerMessage: envoyerMessage, mesMessages: mesMessages, tousLesMessages: tousLesMessages,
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
