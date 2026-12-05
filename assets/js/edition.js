/* ==========================================================================
   Homelia — « Modifier cette page »
   Chargé par app.js pour les seuls comptes « responsable ». Un bouton apparaît
   en bas de la page ; une fois le mode ouvert, on clique sur un texte, on le
   change sur place, puis on enregistre. Les textes modifiés sont rangés dans
   la table « textes » (supabase/correctif-04-textes.sql) et affichés aussitôt
   à tous les visiteurs par app.js. Seuls les textes portant un repère
   « data-e » sont modifiables (outils/textes-modifiables.mjs).
   ========================================================================== */
(function () {
  "use strict";

  var H = window.Homelia;
  if (!H || !H.textes || !H.db || window.HomeliaEdition) return;
  var T = H.textes, $ = H.$, $$ = H.$$;
  var zone = $("main");
  if (!zone) return;
  var cibles = $$("[data-e]", zone);
  /* une page qui n'a que le bandeau commun ne propose pas le mode */
  if (!cibles.some(function (el) { return el.getAttribute("data-e").charAt(0) === "t"; })) return;
  window.HomeliaEdition = true;

  var actif = false;
  var base = new Map();      /* texte de chaque repère au dernier enregistrement */
  var origine = new Map();   /* texte écrit dans la page, avant toute modification */
  var courant = null;        /* le texte en cours de modification */
  var plage = null;          /* la sélection gardée pendant la saisie d'un lien */
  var lienVise = null;

  /* ------------------------------------------------------------- habillage */
  var style = document.createElement("style");
  style.textContent = [
    ".ed-barre{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9500;display:flex;align-items:center;gap:8px;",
    "max-width:calc(100vw - 20px);padding:8px 8px 8px 18px;border-radius:14px;background:#16303C;color:#fff;",
    "box-shadow:0 14px 38px rgba(10,25,38,.34);font-size:14px;line-height:1.35}",
    ".ed-barre[data-etat=repos]{padding:0;background:none;box-shadow:none}",
    ".ed-barre p{margin:0 6px 0 0;min-width:0}",
    ".ed-barre [hidden]{display:none!important}",
    ".ed-b{appearance:none;border:0;border-radius:10px;padding:11px 15px;font:inherit;font-weight:600;line-height:1.1;cursor:pointer;",
    "white-space:nowrap;display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.13);color:#fff;transition:background .2s}",
    ".ed-b:hover{background:rgba(255,255,255,.22)}",
    ".ed-b.ed-or{background:#D9B27C;color:#13232B}.ed-b.ed-or:hover{background:#E6C79A}",
    ".ed-b[disabled]{opacity:.45;cursor:default}",
    ".ed-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}",
    ".ed-ouvrir{background:#16303C;padding:13px 18px;border-radius:12px;box-shadow:0 12px 30px rgba(10,25,38,.3)}",
    ".ed-ouvrir:hover{background:#1E3A48}",
    ".ed-avis{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9600;max-width:min(520px,calc(100vw - 24px));",
    "padding:12px 16px;border-radius:12px;background:#fff;color:#13232B;font-size:14px;line-height:1.45;",
    "box-shadow:0 12px 34px rgba(10,25,38,.26);border-left:4px solid #2C566E}",
    ".ed-avis.ed-souci{border-left-color:#B4472F}",
    ".ed-outils{position:absolute;z-index:9400;display:flex;align-items:center;gap:2px;padding:4px;border-radius:10px;",
    "background:#16303C;box-shadow:0 10px 26px rgba(10,25,38,.32);font-size:14px}",
    ".ed-outils button{appearance:none;border:0;background:none;color:#fff;min-width:36px;height:36px;padding:0 10px;border-radius:7px;",
    "font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}",
    ".ed-outils button:hover{background:rgba(255,255,255,.16)}",
    ".ed-outils i{font-style:italic}",
    ".ed-outils input{width:min(230px,52vw);height:36px;border:0;border-radius:7px;padding:0 10px;font:inherit;color:#13232B;background:#fff}",
    ".ed-outils [hidden]{display:none!important}",
    ".ed-saisie{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9550;width:min(560px,calc(100vw - 20px));",
    "padding:16px;border-radius:14px;background:#fff;color:#13232B;box-shadow:0 16px 44px rgba(10,25,38,.34);font-size:14px}",
    ".ed-saisie label{display:block;font-weight:600;margin-bottom:8px}",
    ".ed-saisie textarea{display:block;width:100%;min-height:76px;border:1.5px solid #C0D7E2;border-radius:10px;padding:10px 12px;",
    "font:inherit;font-size:16px;line-height:1.4;color:inherit;resize:vertical}",
    ".ed-saisie div{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}",
    ".ed-saisie .ed-b{background:#EEF3F5;color:#13232B}.ed-saisie .ed-b.ed-or{background:#D9B27C}",
    "html.ed-on body{padding-bottom:96px}",
    "html.ed-on main [data-e]{outline:1.5px dashed color-mix(in srgb,currentColor 40%,transparent);outline-offset:3px;",
    "border-radius:3px;cursor:text;-webkit-user-select:text;user-select:text}",
    "html.ed-on main [data-e]:hover{outline:1.5px solid #D9B27C}",
    "html.ed-on main [data-e].ed-modif{outline:2px solid #D9B27C}",
    "html.ed-on main [data-e][contenteditable],html.ed-on main [data-e].ed-ici{outline:2px solid #D9B27C;box-shadow:0 0 0 7px rgba(217,178,124,.24)}",
    /* tout le contenu se voit pendant la modification : réponses ouvertes, rien en attente d'apparition */
    "html.ed-on .q .panel{grid-template-rows:1fr!important}",
    "html.ed-on .reveal,html.ed-on .reveal.pre,html.ed-on .reveal.pre *,html.ed-on .anim{opacity:1!important;transform:none!important;animation:none!important}",
    "@media (max-width:560px){.ed-barre:not([data-etat=repos]){left:10px;right:10px;bottom:10px;transform:none;flex-wrap:wrap;justify-content:flex-end;padding:10px}",
    ".ed-barre p{flex:1 1 100%;margin:0 4px 4px}.ed-avis,.ed-saisie{bottom:auto;top:84px}}"
  ].join("");
  document.head.appendChild(style);

  function creer(balise, classe, html) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (html) el.innerHTML = html;
    return el;
  }
  var CRAYON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M14 8l3 3"/></svg>';

  var barre = creer("div", "ed-barre",
    '<button type="button" class="ed-b ed-ouvrir" data-ed="ouvrir">' + CRAYON + "Modifier cette page</button>"
    + '<p data-ed="texte" hidden></p>'
    + '<button type="button" class="ed-b ed-or" data-ed="enregistrer" hidden>Enregistrer</button>'
    + '<button type="button" class="ed-b" data-ed="abandonner" hidden>Abandonner</button>'
    + '<button type="button" class="ed-b" data-ed="continuer" hidden>Continuer</button>'
    + '<button type="button" class="ed-b" data-ed="quitter" hidden>Quitter</button>');
  barre.setAttribute("role", "region");
  barre.setAttribute("aria-label", "Modification de la page");
  barre.dataset.etat = "repos";
  var b = {};
  $$("[data-ed]", barre).forEach(function (el) { b[el.dataset.ed] = el; });

  var outils = creer("div", "ed-outils",
    '<button type="button" data-o="gras" title="Gras"><b>G</b></button>'
    + '<button type="button" data-o="italique" title="Italique"><i>I</i></button>'
    + '<button type="button" data-o="lien" title="Lien">Lien</button>'
    + '<button type="button" data-o="origine" title="Remettre le texte d\'origine">Texte d\'origine</button>'
    + '<input type="text" data-o="adresse" placeholder="https://… ou /page.html" aria-label="Adresse du lien" hidden>'
    + '<button type="button" data-o="ok" hidden>OK</button>'
    + '<button type="button" data-o="retirer" hidden>Retirer le lien</button>');
  outils.hidden = true;
  var o = {};
  $$("[data-o]", outils).forEach(function (el) { o[el.dataset.o] = el; });

  var saisie = creer("div", "ed-saisie",
    '<label for="ed-champ">Texte</label><textarea id="ed-champ" rows="2"></textarea>'
    + '<div><button type="button" class="ed-b" data-s="non">Annuler</button>'
    + '<button type="button" class="ed-b ed-or" data-s="oui">Valider</button></div>');
  saisie.hidden = true;
  var champ = $("textarea", saisie);

  var avis = creer("div", "ed-avis");
  avis.setAttribute("role", "status");
  avis.hidden = true;
  var minuterie = null;
  function dire(message, souci) {
    avis.textContent = message;
    avis.classList.toggle("ed-souci", Boolean(souci));
    avis.hidden = false;
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { avis.hidden = true; }, souci ? 9000 : 5000);
  }

  document.body.appendChild(barre);
  document.body.appendChild(outils);
  document.body.appendChild(saisie);
  document.body.appendChild(avis);

  /* ------------------------------------------------------------- la barre */
  function modifies() { return cibles.filter(function (el) { return el.classList.contains("ed-modif"); }); }

  function etat(nom) {
    var n = modifies().length;
    barre.dataset.etat = nom;
    b.ouvrir.hidden = nom !== "repos";
    b.texte.hidden = nom === "repos";
    b.enregistrer.hidden = !(nom === "edition" || nom === "confirmer");
    b.quitter.hidden = nom !== "edition";
    b.abandonner.hidden = b.continuer.hidden = nom !== "confirmer";
    b.enregistrer.disabled = !n;
    b.enregistrer.textContent = n ? "Enregistrer (" + n + ")" : "Enregistrer";
    b.texte.textContent = nom === "attente" ? "Ouverture…"
      : nom === "envoi" ? "Enregistrement…"
      : nom === "confirmer" ? (n > 1 ? n + " modifications ne sont pas enregistrées." : "Une modification n'est pas enregistrée.")
      : n ? (n > 1 ? n + " textes modifiés." : "1 texte modifié.")
      : "Cliquez sur un texte pour le modifier.";
  }

  function marquer(el) {
    el.classList.toggle("ed-modif", T.canon(el) !== base.get(el));
    if (barre.dataset.etat === "edition") etat("edition");
  }

  /* ------------------------------------------------------- ouvrir, fermer */
  async function entrer() {
    etat("attente");
    var r = await H.db.from("textes").select("cle").limit(1);
    if (r.error) {
      etat("repos");
      dire("Le mode « Modifier cette page » n'est pas encore activé : il reste un réglage à faire une fois dans Supabase "
        + "(fichier supabase/correctif-04-textes.sql).", true);
      return;
    }
    await T.relire();                       /* on part du dernier état enregistré */
    cibles = $$("[data-e]", zone);
    cibles.forEach(function (el) {
      var c = T.canon(el);
      base.set(el, c);
      origine.set(el, el.homeliaOrigine != null ? el.homeliaOrigine : c);
    });
    actif = true;
    document.documentElement.classList.add("ed-on");
    etat("edition");
  }

  function sortir() {
    fermer();
    actif = false;
    document.documentElement.classList.remove("ed-on");
    etat("repos");
  }

  function abandonner() {
    fermer();
    modifies().forEach(function (el) { el.innerHTML = base.get(el); el.classList.remove("ed-modif"); });
    avis.hidden = true;
    sortir();
  }

  function dansBouton(el) { return Boolean(el.closest("button")); }

  function ouvrir(el) {
    if (el === courant) return;
    fermer();
    courant = el;
    if (dansBouton(el)) {                   /* un texte dans un bouton se saisit à part */
      el.classList.add("ed-ici");
      champ.value = el.textContent.replace(/\s+/g, " ").trim();
      saisie.hidden = false;
      champ.focus();
      champ.select();
      return;
    }
    var lien = el.closest("a");
    if (lien) lien.setAttribute("draggable", "false");
    el.setAttribute("contenteditable", "true");
    el.setAttribute("spellcheck", "true");
    el.focus();
    montrerOutils();
  }

  function fermer() {
    var el = courant;
    if (!el) return;
    courant = null;
    plage = lienVise = null;
    outils.hidden = true;
    saisie.hidden = true;
    el.classList.remove("ed-ici");
    if (el.hasAttribute("contenteditable")) {
      el.removeAttribute("contenteditable");
      el.removeAttribute("spellcheck");
      var propre = T.canon(el);
      if (!propre) {
        el.innerHTML = base.get(el);
        dire("Un texte ne peut pas rester vide : l'ancien texte a été remis.", true);
      } else if (propre !== el.innerHTML) {
        el.innerHTML = propre;              /* le navigateur ajoute parfois des balises : on range */
      }
    }
    marquer(el);
    if (el.classList.contains("ed-modif") && tropLong(el)) {
      dire("Ce texte est nettement plus long que celui d'origine : regardez la page, sur téléphone aussi, avant d'enregistrer.", true);
    }
  }

  /* Un texte bien plus long que celui d'origine peut déranger la mise en page :
     on le signale, sans rien empêcher. */
  function longueur(html) { return String(html || "").replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, " ").length; }
  function tropLong(el) {
    var avant = longueur(texteOrigine(el)), apres = longueur(T.canon(el));
    return apres > Math.max(avant * 1.6, avant + 40);
  }

  /* --------------------------------------------------- la barre d'outils */
  function modeLien(oui) {
    ["gras", "italique", "lien", "origine"].forEach(function (k) { o[k].hidden = oui; });
    o.adresse.hidden = o.ok.hidden = !oui;
    o.retirer.hidden = !(oui && lienVise);
    if (!oui) boutonsUtiles();
    placerOutils();
  }

  /* Dans un titre ou un bouton, tout est déjà en gras : le bouton « G » n'y
     ferait rien d'utile. « Texte d'origine » ne s'affiche que s'il y a un
     écart avec ce texte. */
  function boutonsUtiles() {
    if (!courant || !o.adresse.hidden) return;
    o.gras.hidden = parseInt(window.getComputedStyle(courant).fontWeight, 10) >= 600;
    o.origine.hidden = texteOrigine(courant) === T.canon(courant);
  }

  function texteOrigine(el) {
    var l = T.lignes()[el.getAttribute("data-e")];
    return l && l.origine != null ? T.nettoyer(l.origine) : origine.get(el);
  }

  function montrerOutils() {
    if (!courant) return;
    outils.hidden = false;
    modeLien(false);
  }

  function placerOutils() {
    if (!courant || outils.hidden) return;
    var r = courant.getBoundingClientRect(), h = outils.offsetHeight, l = outils.offsetWidth;
    var haut = r.top - h - 12 < 100 ? r.bottom + 12 : r.top - h - 12;   /* dessous si l'en-tête gêne */
    var gauche = Math.min(Math.max(8, r.left), document.documentElement.clientWidth - l - 8);
    outils.style.top = Math.round(haut + window.scrollY) + "px";
    outils.style.left = Math.round(Math.max(8, gauche) + window.scrollX) + "px";
  }

  function selection() {
    var s = window.getSelection();
    if (!s || !s.rangeCount || !courant) return null;
    var r = s.getRangeAt(0);
    return courant.contains(r.commonAncestorContainer) ? r : null;
  }

  function commande(nom, valeur) {
    try { document.execCommand(nom, false, valeur == null ? null : valeur); } catch (e) { /* navigateur sans cette commande */ }
    if (courant) marquer(courant);
  }

  outils.addEventListener("mousedown", function (e) {
    if (e.target !== o.adresse) e.preventDefault();        /* le texte garde sa sélection */
  });

  outils.addEventListener("click", function (e) {
    var bouton = e.target.closest("button");
    if (!bouton || !courant) return;
    var quoi = bouton.dataset.o;
    if (quoi === "gras") commande("bold");
    else if (quoi === "italique") commande("italic");
    else if (quoi === "origine") {
      courant.innerHTML = texteOrigine(courant);
      marquer(courant);
      montrerOutils();
    } else if (quoi === "lien") {
      var r = selection();
      var depart = r ? (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode) : null;
      lienVise = depart ? depart.closest("a") : null;
      if (lienVise && !courant.contains(lienVise)) lienVise = null;
      if (!lienVise && (!r || r.collapsed)) { dire("Sélectionnez d'abord les mots à transformer en lien."); return; }
      plage = r ? r.cloneRange() : null;
      o.adresse.value = lienVise ? lienVise.getAttribute("href") || "" : "";
      modeLien(true);
      o.adresse.focus();
    } else if (quoi === "ok") poserLien();
    else if (quoi === "retirer") {
      if (lienVise) {
        while (lienVise.firstChild) lienVise.parentNode.insertBefore(lienVise.firstChild, lienVise);
        lienVise.remove();
      }
      finLien();
    }
  });

  o.adresse.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); poserLien(); }
    if (e.key === "Escape") { e.preventDefault(); finLien(); }
  });

  function poserLien() {
    var v = o.adresse.value.trim();
    if (/^[^\s@\/]+@[^\s@\/]+\.[a-z]{2,}$/i.test(v)) v = "mailto:" + v;
    else if (/^www\./i.test(v)) v = "https://" + v;
    var adresse = T.lien(v);
    if (!adresse) { dire("Cette adresse n'est pas reconnue. Exemples : https://www.service-public.fr ou /contact.html", true); return; }
    if (lienVise) lienVise.setAttribute("href", adresse);
    else if (plage) {
      courant.focus();
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(plage);
      commande("createLink", adresse);
    }
    finLien();
  }

  function finLien() {
    var el = courant;
    plage = lienVise = null;
    if (!el) return;
    el.focus();
    marquer(el);
    montrerOutils();
  }

  /* ------------------------------------------------- saisie hors de la page */
  saisie.addEventListener("click", function (e) {
    var bouton = e.target.closest("button");
    if (!bouton || !courant) return;
    if (bouton.dataset.s === "oui") {
      var v = champ.value.replace(/\s+/g, " ").trim();
      if (!v) { dire("Un texte ne peut pas rester vide.", true); return; }
      courant.textContent = v;
    }
    fermer();
  });
  champ.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $('[data-s="oui"]', saisie).click(); }
    if (e.key === "Escape") { e.preventDefault(); fermer(); }
  });

  /* ------------------------------------------------------------ la page */
  /* En mode modification, un clic sur un texte l'ouvre au lieu de suivre le
     lien ou de replier la question qui le contient. */
  document.addEventListener("click", function (e) {
    if (!actif) return;
    var el = e.target.closest ? e.target.closest("[data-e]") : null;
    if (!el || !zone.contains(el)) return;
    e.preventDefault();
    e.stopPropagation();
    ouvrir(el);
  }, true);

  document.addEventListener("mousedown", function (e) {
    if (!actif || !courant) return;
    var t = e.target;
    if (courant.contains(t) || outils.contains(t) || saisie.contains(t) || barre.contains(t)) return;
    var autre = t.closest ? t.closest("[data-e]") : null;
    if (autre && zone.contains(autre)) return;            /* le clic ouvrira cet autre texte */
    fermer();
  }, true);

  zone.addEventListener("keydown", function (e) {
    if (!courant || !courant.hasAttribute("contenteditable")) return;
    if (e.key === "Enter") { e.preventDefault(); commande("insertLineBreak"); }
    if (e.key === "Escape") { e.preventDefault(); fermer(); }
  });
  zone.addEventListener("paste", function (e) {             /* on colle du texte, pas une mise en forme */
    if (!courant || !courant.hasAttribute("contenteditable")) return;
    e.preventDefault();
    var t = (e.clipboardData || window.clipboardData).getData("text/plain");
    commande("insertText", t.replace(/\s*\n\s*/g, " "));
  });
  zone.addEventListener("drop", function (e) { if (actif) e.preventDefault(); });
  zone.addEventListener("input", function () {
    if (!courant) return;
    marquer(courant);
    boutonsUtiles();
    placerOutils();
  });
  window.addEventListener("resize", placerOutils);
  window.addEventListener("beforeunload", function (e) {
    if (actif && modifies().length) { e.preventDefault(); e.returnValue = ""; }
  });

  /* Espaces insécables, comme partout sur le site : « 199 000 € », « 7 % »,
     et avant « : ; ? ! ». */
  function typographier(el) {
    var marcheur = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, t;
    while ((n = marcheur.nextNode())) {
      t = n.nodeValue.replace(/ +([:;?!»%€])/g, " $1").replace(/« +/g, "« ")
        .replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ");
      if (t !== n.nodeValue) n.nodeValue = t;
    }
  }

  function messageErreur(err) {
    var m = (err && (err.code + " " + err.message)) || "";
    if (/42501|row-level security|permission denied/i.test(m)) return "Votre compte n'a pas le droit de modifier les textes du site.";
    if (/23514|check constraint/i.test(m)) return "Un des textes contient une mise en forme qui n'est pas acceptée. Remettez le texte d'origine puis recommencez.";
    if (/PGRST205|42P01|schema cache/i.test(m)) return "Le réglage Supabase du mode « Modifier cette page » n'est pas fait (fichier supabase/correctif-04-textes.sql).";
    return "L'enregistrement n'a pas abouti. Vos changements restent à l'écran : vérifiez la connexion et réessayez.";
  }

  async function enregistrer() {
    fermer();
    var lots = modifies().map(function (el) {
      typographier(el);
      var cle = el.getAttribute("data-e"), l = T.lignes()[cle];
      return { el: el, ligne: {
        page: cle.charAt(0) === "c" ? "*" : T.page, cle: cle, html: T.canon(el),
        origine: l && l.origine != null ? l.origine : origine.get(el)
      } };
    });
    if (!lots.length) { etat("edition"); return; }
    etat("envoi");
    var r = await H.db.from("textes").upsert(lots.map(function (x) { return x.ligne; }), { onConflict: "page,cle" });
    if (r.error) { etat("edition"); dire(messageErreur(r.error), true); return; }
    lots.forEach(function (x) {
      x.el.innerHTML = x.ligne.html;
      x.el.classList.remove("ed-modif");
      base.set(x.el, x.ligne.html);
      T.retenir(x.ligne.cle, x.ligne.html, x.ligne.origine);
    });
    etat("edition");
    dire(lots.length > 1 ? lots.length + " textes enregistrés. Ils sont visibles tout de suite sur le site."
      : "Texte enregistré. Il est visible tout de suite sur le site.");
  }

  barre.addEventListener("click", function (e) {
    var bouton = e.target.closest("button");
    if (!bouton) return;
    var quoi = bouton.dataset.ed;
    if (quoi === "ouvrir") entrer();
    else if (quoi === "enregistrer") enregistrer();
    else if (quoi === "quitter") { fermer(); if (modifies().length) etat("confirmer"); else sortir(); }
    else if (quoi === "continuer") etat("edition");
    else if (quoi === "abandonner") abandonner();
  });
})();
