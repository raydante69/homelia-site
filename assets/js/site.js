/* ==========================================================================
   Homelia — interactions du site
   ========================================================================== */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---- navigation : condensation, progression, parallaxe ---- */
  var nav = $("#nav"), progress = $("#progress");
  function onScroll() {
    /* menu ouvert : la page est figée, l'en-tête garde son état */
    if (document.documentElement.classList.contains("menu-ouvert")) return;
    if (nav) nav.classList.toggle("stuck", window.scrollY > 24);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();


  /* ---- annonces du hero : défilement automatique ---- */
  /* Les annonces sont remplacées par app.js dès que la base a répondu, ce qui
     relance ce carrousel. Chaque relance porte un numéro : les écouteurs posés
     sur document et window par les générations précédentes se taisent, sinon
     ils pilotaient des diapositives détachées et le hero restait figé. */
  var timer = null, generation = 0;
  window.homeliaInitRotator = function () {
    var rotator = $("#heroRotator");
    if (!rotator) return;
    clearTimeout(timer);
    var moi = ++generation;
    var perime = function () { return moi !== generation; };
    var slides = $$(".slide", rotator), dots = $("#hDots"),
        idx = 0, paused = reduce, DELAY = 3000;
    /* la barre de progression et le zoom lent de l'image durent exactement le
       temps d'affichage d'une annonce : la barre arrive au bout quand on change */
    rotator.style.setProperty("--defile", DELAY + "ms");
    dots.style.setProperty("--defile", DELAY + "ms");
    dots.innerHTML = "";
    slides.forEach(function (sl, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Annonce " + (i + 1) + " sur " + slides.length);
      b.setAttribute("aria-current", i === 0 ? "true" : "false");
      b.innerHTML = "<i></i>";
      b.addEventListener("click", function () { go(i); relancer(); });
      dots.appendChild(b);
    });
    var bullets = $$("button", dots);

    /* Une photo cachée n'est chargée qu'une annonce à l'avance (classe
       « pret », voir site.css) : l'accueil n'attend plus toutes les photos. */
    function preparer(n) {
      var sl = slides[(n + slides.length) % slides.length];
      if (sl && !sl.classList.contains("pret")) { sl.classList.add("pret"); void sl.offsetWidth; }
    }
    if (document.readyState === "complete") preparer(1);
    else window.addEventListener("load", function () { preparer(1); });

    function go(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (sl) { if (sl.classList.contains("on")) sl.classList.add("pret"); });
      preparer(idx); preparer(idx + 1);
      slides.forEach(function (sl, n) {
        sl.classList.toggle("on", n === idx);
        sl.setAttribute("aria-hidden", n === idx ? "false" : "true");
      });
      bullets.forEach(function (b, n) {
        b.setAttribute("aria-current", n === idx ? "true" : "false");
      });
    }

    /* La barre repart de zéro exactement au moment où le minuteur est armé :
       les deux partagent la même horloge, elle ne peut plus dériver. */
    function barre() {
      bullets.forEach(function (b) {
        var bar = b.firstChild;
        bar.style.animation = "none";
        void bar.offsetWidth;
        bar.style.animation = "";
      });
    }
    function restart() {
      clearTimeout(timer);
      if (perime() || paused) return;
      barre();
      timer = setTimeout(function () { go(idx + 1); restart(); }, DELAY);
    }
    function setPaused(v) {
      paused = v;
      dots.classList.toggle("paused", v);
      var b = $("#hPause");
      b.setAttribute("aria-label", v ? "Reprendre le défilement" : "Mettre en pause le défilement");
      b.innerHTML = v
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>'
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
      restart();
    }
    /* Cliquer sur une flèche relance le remplissage de la barre : sans cela
       le focus pris par le bouton la laissait figée sur place. */
    function relancer() {
      if (!paused) dots.classList.remove("paused");
      restart();
    }
    $("#hNext").addEventListener("click", function () { go(idx + 1); relancer(); });
    $("#hPrev").addEventListener("click", function () { go(idx - 1); relancer(); });
    $("#hPause").addEventListener("click", function () { setPaused(!paused); });
    /* Le survol ne met plus le carrousel en pause : le pointeur reste souvent
       posé sur le hero, et le défilement semblait alors bloqué. Seuls le bouton
       pause et le focus clavier l'arrêtent. */
    /* Même égard au clavier qu'à la souris : le défilement s'arrête tant que le
       focus est dans le carrousel, sinon le contenu bouge sous les doigts. */
    function zone(e) { return rotator.contains(e.target) || dots.contains(e.target); }
    document.addEventListener("focusin", function (e) {
      if (perime() || !zone(e)) return;
      /* Au clavier seulement : à la souris, le clic vaut action délibérée et
         le défilement doit reprendre aussitôt. */
      try { if (!e.target.matches(":focus-visible")) return; } catch (err) { /* navigateur ancien */ }
      clearTimeout(timer); dots.classList.add("paused");
    });
    document.addEventListener("focusout", function (e) {
      if (perime() || !zone(e) || paused) return;
      dots.classList.remove("paused"); restart();
    });
    document.addEventListener("keydown", function (e) {
      if (perime() || !zone(e)) return;
      if (e.key === "ArrowLeft") { go(idx - 1); restart(); }
      if (e.key === "ArrowRight") { go(idx + 1); restart(); }
    });
    document.addEventListener("visibilitychange", function () {
      if (perime()) return;
      if (document.hidden) clearTimeout(timer); else restart();
    });
    /* Glisser la photo, à la souris ou au doigt, passe à l'annonce suivante ou
       précédente. Le geste vertical reste au défilement de la page
       (touch-action: pan-y dans la feuille de style). */
    var gx = null, gFin = 0;
    rotator.addEventListener("pointerdown", function (e) {
      if (perime() || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.target.closest("button")) return;
      gx = e.clientX;
    });
    window.addEventListener("pointerup", function (e) {
      if (perime() || gx === null) return;
      var dx = e.clientX - gx;
      gx = null;
      if (Math.abs(dx) < 40) return;
      gFin = Date.now();
      go(idx + (dx < 0 ? 1 : -1));
      relancer();
    });
    window.addEventListener("pointercancel", function () { gx = null; });
    rotator.addEventListener("dragstart", function (e) { if (!perime()) e.preventDefault(); });
    /* le clic qui termine un glissement n'ouvre pas l'annonce */
    rotator.addEventListener("click", function (e) {
      if (!perime() && Date.now() - gFin < 400) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    go(0);
    if (reduce) setPaused(true); else restart();
  };
  window.homeliaInitRotator();

  /* ---- menu mobile ----
     Le panneau couvre l'écran sous la barre et défile seul. Tant qu'il est
     ouvert, la page est figée à sa position (body en position fixe) et
     l'en-tête est fixé en haut de l'écran.
     Un simple overflow:hidden ne suffit pas : sur iPhone le doigt fait
     encore glisser la page, et l'en-tête « collant » perd son point
     d'accroche et remonte hors de l'écran. */
  var burger = $("#burger"), drawer = $("#drawer"), defileMenu = 0;
  if (burger && drawer) {
    var ouvrirMenu = function (oui) {
      var racine = document.documentElement;
      if (oui === racine.classList.contains("menu-ouvert")) return;
      burger.setAttribute("aria-expanded", String(oui));
      burger.setAttribute("aria-label", oui ? "Fermer le menu" : "Ouvrir le menu");
      if (oui) {
        defileMenu = window.scrollY;
        racine.style.setProperty("--haut-tiroir", (nav ? Math.round(nav.getBoundingClientRect().height) : 72) + "px");
        document.body.style.top = -defileMenu + "px";
        racine.classList.add("menu-ouvert");
        drawer.classList.add("open");
        drawer.scrollTop = 0;
      } else {
        drawer.classList.remove("open");
        racine.classList.remove("menu-ouvert");
        document.body.style.top = "";
        window.scrollTo({ top: defileMenu, behavior: "instant" });
      }
    };
    burger.addEventListener("click", function () {
      ouvrirMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a")) ouvrirMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) { ouvrirMenu(false); burger.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1100 && drawer.classList.contains("open")) ouvrirMenu(false);
    });
    /* « Programmes » se déplie sur place, fermé à l'ouverture du menu */
    $$(".tiroir-ouvrir", drawer).forEach(function (b) {
      var sous = document.getElementById(b.getAttribute("aria-controls"));
      if (!sous) return;
      /* les pages territoire appartiennent aussi à « Programmes » */
      if (/^\/territoires\//.test(location.pathname)) b.classList.add("on");
      b.addEventListener("click", function () {
        var oui = b.getAttribute("aria-expanded") !== "true";
        b.setAttribute("aria-expanded", String(oui));
        sous.classList.toggle("open", oui);
      });
    });
  }

  /* ---- apparitions au scroll (contenu visible si le JS ne tourne pas) ---- */
  var reveals = $$(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    reveals.forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) el.classList.add("pre");
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.remove("pre");
        e.target.classList.add("in");
        io.unobserve(e.target);
        if (e.target.querySelector(".track")) growBars(e.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(function () { reveals.forEach(function (el) { el.classList.remove("pre"); }); }, 4000);
  } else {
    growBars(document);
  }

  function growBars(scope) {
    $$(".track i", scope).forEach(function (i, n) {
      setTimeout(function () { i.style.width = i.dataset.w + "%"; }, reduce ? 0 : 90 * n);
    });
  }

  /* ---- carrousel de programmes ---- */
  var rail = $("#rail");
  if (rail) {
    var dots = $("#dots"), prev = $("#prev"), next = $("#next"),
        /* relues à chaque fois : app.js peut refaire les cartes depuis la base */
        cards = function () { return $$(".card", rail); };
    /* pas d'une carte à la suivante, écart compris, mesuré plutôt que supposé */
    var step = function () { var c = cards(); return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : rail.clientWidth; };
    var bout = function () { return rail.scrollWidth - rail.clientWidth; };
    /* Un point par position que le rail peut réellement atteindre : avec trois
       cartes visibles sur sept, cinq positions et non sept. Recalculé quand la
       fenêtre change de largeur, puisque le nombre de cartes visibles change. */
    var poser = function () {
      if (!dots) return 0;
      var n = bout() <= 8 ? 1 : Math.ceil((bout() - 8) / step()) + 1;
      n = Math.min(n, cards().length);
      if (dots.children.length !== n) {
        dots.innerHTML = "";
        for (var k = 0; k < n; k++) dots.insertAdjacentHTML("beforeend", "<i></i>");
      }
      return n;
    };
    var sync = function () {
      var n = poser();
      var i = rail.scrollLeft >= bout() - 8 ? n - 1 : Math.round(rail.scrollLeft / step());
      if (dots) $$("i", dots).forEach(function (d, k) { d.classList.toggle("on", k === i); });
      if (prev) prev.disabled = rail.scrollLeft < 8;
      if (next) next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
    };
    /* Un clic avance d'une carte ; un appui maintenu fait défiler en continu
       jusqu'au relâchement. */
    var course = null, maintenu = false;
    function stopper() {
      if (!course) return;
      clearInterval(course);
      course = null;
      /* le rail retrouve son magnétisme et se recale sur la carte la plus proche */
      rail.classList.remove("libre");
      /* appui trop bref pour avoir bougé : c'est un clic, on laisse faire */
      if (maintenu) rail.scrollTo({ left: Math.round(rail.scrollLeft / step()) * step(), behavior: "smooth" });
    }
    function lancer(sens) {
      var debut = Date.now();
      maintenu = false;
      stopper();
      course = setInterval(function () {
        if (Date.now() - debut < 240) return;   /* en deçà, c'est un clic : on ne bouge pas */
        if (!maintenu) {
          maintenu = true;
          /* sans cela le magnétisme (scroll-snap) ramène le rail à chaque image */
          rail.classList.add("libre");
        }
        rail.scrollLeft += sens * 10;
      }, 16);
    }
    function flecher(bouton, sens) {
      if (!bouton) return;
      bouton.addEventListener("click", function () {
        if (maintenu) { maintenu = false; return; }   /* le maintien a déjà fait défiler */
        rail.scrollBy({ left: sens * step(), behavior: "smooth" });
      });
      bouton.addEventListener("pointerdown", function () { lancer(sens); });
      bouton.addEventListener("pointerleave", stopper);
    }
    flecher(prev, -1);
    flecher(next, 1);
    /* Le relâchement compte où qu'il ait lieu : le bouton peut se désactiver
       en cours de course quand on atteint le bout du rail. */
    window.addEventListener("pointerup", stopper);
    window.addEventListener("pointercancel", stopper);
    window.addEventListener("blur", stopper);
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    window.homeliaRail = sync;   /* rappelé par app.js après avoir refait les cartes */
    sync();

    /* Glisser le rail à la souris. Au doigt, le navigateur fait déjà défiler
       le rail : on ne s'en mêle pas.
       À la souris, le navigateur prenait l'appui sur une carte pour un
       « glisser-déposer » du lien ou de la photo : le rail ne bougeait pas, et
       comme le relâchement n'était jamais signalé, il suivait ensuite la souris
       sans qu'on appuie. On refuse donc ce glisser-déposer, et le glissement
       s'arrête dès que le bouton n'est plus enfoncé, où que soit la souris. */
    var glisse = false, bouge = false, x0 = 0, l0 = 0, finGlisse = 0, recalage = null;
    function suivre(e) {
      if (!glisse) return;
      if (e.buttons === 0) { lacher(); return; }
      var dx = e.clientX - x0;
      if (!bouge) {
        if (Math.abs(dx) < 6) return;   /* en deçà, c'est un clic qui tremble */
        bouge = true;
        clearTimeout(recalage);
        rail.classList.add("drag");
      }
      e.preventDefault();
      rail.scrollLeft = l0 - dx;
    }
    function lacher() {
      if (!glisse) return;
      glisse = false;
      window.removeEventListener("pointermove", suivre);
      if (!bouge) return;
      finGlisse = Date.now();
      /* on se recale en douceur sur la carte la plus proche, puis le rail
         retrouve son magnétisme */
      var cible = Math.min(Math.round(rail.scrollLeft / step()) * step(), bout());
      rail.scrollTo({ left: cible, behavior: reduce ? "auto" : "smooth" });
      recalage = setTimeout(function () { rail.classList.remove("drag"); }, reduce ? 0 : 450);
    }
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      glisse = true; bouge = false; x0 = e.clientX; l0 = rail.scrollLeft;
      window.addEventListener("pointermove", suivre);
    });
    window.addEventListener("pointerup", lacher);
    window.addEventListener("pointercancel", lacher);
    window.addEventListener("blur", lacher);
    rail.addEventListener("dragstart", function (e) { e.preventDefault(); });
    /* le clic qui termine un glissement n'ouvre pas la fiche */
    rail.addEventListener("click", function (e) {
      if (Date.now() - finGlisse < 400) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---- simulateur d'éligibilité (plafonds BRS) ---- */
  /* Plafonds 2026 de revenu fiscal de référence (N-2) pour les opérations
     PSLA et BRS, hors Île-de-France (fichier « Plafonds SIEG 2026 » transmis
     par Homelia). En zones A et B1, ce sont les plafonds intermédiaires.
     Index 0 à 5 : foyer de 1 à 6 personnes ; index 6 : par personne en plus.
     Ces montants servent tant que la table « plafonds » (modifiable dans
     l'admin, supabase/correctif-05-programmes.sql) n'existe pas. */
  var plafonds = {
    A:  [38844, 58057, 76105, 90863, 108107, 121650, 13557],
    B1: [38844, 53579, 64431, 77783, 91503, 103122, 11506],
    B2: [33771, 45100, 54235, 65476, 77023, 86805, 9683],
    C:  [33771, 45100, 54235, 65476, 77023, 86805, 9683]
  };
  /* Plafonds réglés dans l'admin (lus par app.js) : le simulateur les prend,
     et les tableaux « plafonds » des pages (Le BRS, Éligibilité) sont mis à
     jour sur place, seulement là où un montant diffère de celui de la page. */
  function plafondsDeLaBase(g) {
    if (!g || typeof g !== "object") return;
    var valide = function (l) { return Array.isArray(l) && l.length >= 6 && l.slice(0, 6).every(function (n) { return n > 0; }); };
    if (valide(g.A)) plafonds.A = g.A.slice(0, 7);
    if (valide(g.B1)) plafonds.B1 = g.B1.slice(0, 7);
    if (valide(g.B2_C)) { plafonds.B2 = g.B2_C.slice(0, 7); plafonds.C = g.B2_C.slice(0, 7); }
    var cols = [plafonds.A, plafonds.B1, plafonds.B2];
    $$("table.plafonds").forEach(function (t) {
      $$("tbody tr", t).forEach(function (tr, i) {
        $$("td.num", tr).forEach(function (td, j) {
          var n = cols[j] && cols[j][i], fort = td.querySelector("strong") || td;
          if (!n || Number(fort.textContent.replace(/\D/g, "")) === n) return;
          fort.innerHTML = (i === 6 ? "+&nbsp;" : "") + Math.round(n).toLocaleString("fr-FR").replace(/[\u202F\u00A0 ]/g, "&nbsp;")
            + '<span class="eur">&nbsp;€</span>';
        });
      });
    });
    var curseur = $("#rfr");
    if (curseur && $("#sim-form")) curseur.dispatchEvent(new Event("input"));
  }
  window.homeliaPlafonds = plafondsDeLaBase;
  if (window.HOMELIA_PLAFONDS) plafondsDeLaBase(window.HOMELIA_PLAFONDS);

  var sim = $("#sim-form");
  if (sim) {
    var foyer = 3;
    var seg = $("#seg"), rfr = $("#rfr"), verdict = $("#verdict"), big = $("#vBig"),
        choix = $("#sim-prog"), note = $("#sim-note"), jauge = $(".gauge", sim),
        cta = $("#vCta"), choisi = false, dernier = null,
        saisie = $("#rfr-saisie"), aff = $("#rfrVal"), tape = null;
    var chiffres = function (n) { return Math.round(n).toLocaleString("fr-FR").replace(/\u202F|\u00A0| /g, "\u00A0"); };
    var euro = function (n) { return Math.round(n).toLocaleString("fr-FR").replace(/\u202F|\u00A0| /g, "\u00A0") + "\u00A0€"; };
    /* la zone vient de la fiche programme (data-zone) ou du programme choisi */
    function cible() {
      /* data-abaisse : programme à plafonds abaissés (Bassens : grille des zones
         B2 et C, à la demande de Homelia, quelle que soit la zone officielle) */
      if (choix) { var o = choix.options[choix.selectedIndex]; return { zone: o.dataset.zone, commune: o.dataset.commune, abaisse: o.hasAttribute("data-abaisse") }; }
      return { zone: sim.dataset.zone || "B1", commune: sim.dataset.commune || "", abaisse: sim.hasAttribute("data-abaisse") };
    }
    /* le bouton sous le résultat : il mène au formulaire de rappel et garde le
       calcul, qui sera joint à la demande (rien ne passe par l'adresse de la page) */
    function suite(libelle, etat, label, v, c) {
      if (!cta) return;
      var page = window.location.pathname.match(/programmes\/([a-z0-9-]+)/),
          slug = page ? page[1] : (choix ? choix.value : (sim.dataset.programme || ""));
      cta.textContent = libelle;
      cta.href = "/contact.html" + (slug ? "?programme=" + slug : "") + "#ecrire";
      dernier = { foyer: label, rfr: euro(v), resume: "foyer de " + label + ", revenu fiscal de référence "
        + euro(v) + ", " + c.commune + " (" + (c.zone === "IDF" ? "Île-de-France" : "zone " + c.zone) + ")\u00A0: " + etat + "." };
    }
    if (cta) cta.addEventListener("click", function () {
      try { window.sessionStorage.setItem("homelia-simulation", JSON.stringify(dernier)); } catch (err) { /* stockage indisponible */ }
    });
    function render(pulse) {
      var c = cible(), v = tape != null ? tape : Number(rfr.value), grille = plafonds[c.zone];
      if (aff) aff.textContent = euro(v);
      if (saisie && document.activeElement !== saisie) saisie.value = chiffres(v);
      var label = foyer === 6 ? "6 personnes et plus" : foyer + (foyer > 1 ? " personnes" : " personne");
      if (note) note.textContent = c.zone === "IDF"
        ? c.commune + " est en Île-de-France\u00A0: les plafonds franciliens diffèrent de ceux affichés ici, nous vous les communiquons."
        : c.abaisse ? "Plafonds 2026 des zones B2 et C, retenus pour ce programme."
        : "Plafonds 2026 de la zone " + c.zone + ", celle de " + c.commune + ".";
      /* Île-de-France : hors du champ des plafonds dont nous disposons */
      if (!grille) {
        verdict.classList.remove("no");
        if (jauge) jauge.hidden = true;
        $("#vState").lastChild.textContent = "À vérifier avec nous";
        big.textContent = "Plafonds franciliens";
        $("#vText").textContent = "Pour un programme en Île-de-France, nous vérifions votre éligibilité avec les plafonds propres à la région.";
        suite("Vérifier avec nous", "à vérifier avec les plafonds franciliens", label, v, c);
        return;
      }
      if (jauge) jauge.hidden = false;
      var p = grille[foyer - 1], ok = v <= p;
      $("#gCap").textContent = "Plafond " + euro(p);
      $("#gFill").style.width = Math.min(v / p * 100, 100) + "%";
      verdict.classList.toggle("no", !ok);
      $("#vState").lastChild.textContent = ok ? "Éligible" : "Au-dessus du plafond";
      big.textContent = ok ? euro(p - v) + " de marge" : euro(v - p) + " au-dessus";
      $("#vText").textContent = ok
        ? "Votre foyer de " + label + " reste sous le plafond " + (c.abaisse ? "retenu pour ce programme" : "de la zone " + c.zone) + "."
        : "Votre foyer de " + label + " dépasse le plafond " + (c.abaisse ? "retenu pour ce programme" : "de la zone " + c.zone) + ". D'autres programmes, dans une autre zone, peuvent rester accessibles.";
      suite(ok ? "Être rappelé avec ce résultat" : "En parler avec nous",
        ok ? "éligible, " + euro(p - v) + " de marge" : euro(v - p) + " au-dessus du plafond", label, v, c);
      if (pulse && !reduce) { big.classList.remove("pop"); void big.offsetWidth; big.classList.add("pop"); }
    }
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      $$("button", seg).forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      foyer = Number(b.dataset.p); render(true);
    });
    rfr.addEventListener("input", function () { tape = null; render(false); });
    /* le montant peut aussi se taper : le curseur suit, et le calcul prend la
       somme exacte (bornée au minimum et au maximum du curseur) */
    if (saisie) {
      var borne = function (n) { return Math.min(Math.max(n, Number(rfr.min) || 0), Number(rfr.max) || n); };
      saisie.addEventListener("input", function () {
        var brut = saisie.value, pos = saisie.selectionStart || 0,
            avantCurseur = brut.slice(0, pos).replace(/\D/g, "").length,
            n = Number(brut.replace(/\D/g, "").slice(0, 6));
        /* jamais plus que le maximum du curseur dans le champ */
        if (n > (Number(rfr.max) || n)) n = Number(rfr.max);
        /* les espaces des milliers se posent pendant la frappe, le curseur reste à sa place */
        saisie.value = brut.replace(/\D/g, "") ? chiffres(n) : "";
        var i = 0, vus = 0;
        while (i < saisie.value.length && vus < avantCurseur) { if (/\d/.test(saisie.value[i])) vus++; i++; }
        try { saisie.setSelectionRange(i, i); } catch (err) { /* champ non sélectionnable */ }
        /* sous le minimum (début de frappe) : on attend la suite, le calcul se fait à la sortie du champ */
        if (!saisie.value || n < (Number(rfr.min) || 0)) return;
        tape = borne(n); rfr.value = tape; render(false);
      });
      var valider = function () {
        var n = Number(saisie.value.replace(/\D/g, ""));
        tape = saisie.value.replace(/\D/g, "") ? borne(n) : (tape != null ? tape : Number(rfr.value));
        rfr.value = tape; saisie.value = chiffres(tape); render(false);
      };
      saisie.addEventListener("change", valider);
      saisie.addEventListener("blur", valider);
      saisie.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); valider(); saisie.blur(); } });
    }
    if (choix) choix.addEventListener("change", function () { choisi = true; render(true); });
    render(false);
  }

  /* ---- accordéons ---- */
  $$(".q button").forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") === "true";
      var group = b.closest(".faq") || document;
      $$(".q button", group).forEach(function (o) {
        o.setAttribute("aria-expanded", "false");
        o.nextElementSibling.classList.remove("open");
      });
      if (!open) { b.setAttribute("aria-expanded", "true"); b.nextElementSibling.classList.add("open"); }
    });
  });

  /* ---- filtres (programmes, lots) ---- */
  $$("[data-filter-group]").forEach(function (group) {
    var targets = $$("[data-tags]", document.querySelector(group.dataset.filterTarget));
    group.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      $$("button", group).forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      var f = b.dataset.f;
      targets.forEach(function (t) {
        var show = f === "*" || (" " + t.dataset.tags + " ").indexOf(" " + f + " ") > -1;
        t.hidden = !show;
      });
      var count = $(group.dataset.filterCount || "#nothing");
      if (count) count.textContent = targets.filter(function (t) { return !t.hidden; }).length;
    });
  });

  /* ---- contrôle des champs obligatoires d'un formulaire ---- */
  function champsValides(zone) {
    var valid = true;
    $$("[data-req]", zone).forEach(function (f) {
      var wrap = f.closest(".fw"), ok = f.type === "checkbox" ? f.checked : f.value.trim().length > 1;
      if (ok && f.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value);
      if (ok && f.type === "tel") ok = /^\+?\d{10,15}$/.test(f.value.replace(/[\s.\-()]/g, ""));
      wrap.classList.toggle("bad", !ok);
      if (!ok) valid = false;
    });
    if (!valid) $(".bad [data-req]", zone).focus();
    return valid;
  }

  /* ---- demande de rappel : trois champs, le téléphone obligatoire ---- */
  var rappel = $("#rappel-form");
  if (rappel) {
    var rSlug = null, rProg = "", rSim = null, rCtx = $("#rappel-contexte");
    try {
      rSlug = (new URLSearchParams(window.location.search).get("programme") || "").replace(/[^a-z0-9-]/gi, "") || null;
      var rOpt = rSlug ? $('#programme option[data-slug="' + rSlug + '"]') : null;
      if (rOpt) rProg = rOpt.value.replace(/\s[—·]\s/, ", "); else rSlug = null;
      rSim = JSON.parse(window.sessionStorage.getItem("homelia-simulation") || "null");
      if (!rSim || typeof rSim.resume !== "string") rSim = null;
    } catch (err) { rSim = null; }
    var rLignes = [];
    if (rProg) rLignes.push("Votre demande concerne\u00A0: " + rProg + ".");
    if (rSim) rLignes.push("Votre simulation sera jointe\u00A0: " + rSim.resume);
    if (rLignes.length && rCtx) { rCtx.textContent = rLignes.join(" "); rCtx.hidden = false; }

    rappel.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!champsValides(rappel)) return;
      /* sur une fiche programme, le formulaire porte lui-même le programme */
      if (rappel.dataset.programme) {
        rSlug = rappel.dataset.programme;
        rProg = (rappel.dataset.nom || "").replace(/\s[—·]\s/, ", ");
      }
      var prenom = rappel.elements.prenom.value.trim(), tel = rappel.elements.tel.value.trim(),
          moment = rappel.elements.moment.value, ok = $("#rappel-ok"), bouton = $("button[type=submit]", rappel);
      var contenu = ["Demande de rappel téléphonique.", "Moment préféré : " + moment + "."];
      if (rProg) contenu.push("Programme : " + rProg + ".");
      if (rSim) contenu.push("Simulation : " + rSim.resume);
      var fini = function (texte) { ok.textContent = texte; ok.classList.add("show"); bouton.disabled = false; };
      var H = window.Homelia;
      if (H && H.actif) {
        bouton.disabled = true;
        (async function () {
          try {
            var a = rSlug ? await H.annonce(rSlug) : null;
            var r = await H.envoyerMessage({
              nom: prenom, email: "", telephone: tel, annonce: a ? a.id : null,
              foyer: rSim && rSim.foyer ? String(rSim.foyer) : null, rfr: rSim && rSim.rfr ? String(rSim.rfr) : null,
              contenu: contenu.join("\n")
            }, { type: "Demande de rappel", programme: rProg, moment: moment });
            if (r.error) throw r.error;
          } catch (err) { fini("Envoi impossible pour le moment. Appelez-nous au 04 65 84 87 11."); return; }
          fini("Merci " + prenom + ", c'est noté. Nous vous rappelons au " + tel + ".");
          rappel.reset();
          try { window.sessionStorage.removeItem("homelia-simulation"); } catch (err) { /* stockage indisponible */ }
          if (rCtx) rCtx.hidden = true;
        })();
        return;
      }
      window.location.href = "mailto:contact@homelia-accession.fr"
        + "?subject=" + encodeURIComponent("Demande de rappel : " + prenom)
        + "&body=" + encodeURIComponent(["Prénom : " + prenom, "Téléphone : " + tel].concat(contenu.slice(1)).join("\n"));
      fini("Votre logiciel de messagerie s'ouvre avec votre demande. Si rien ne se passe, appelez-nous au 04 65 84 87 11.");
    });
  }

  /* ---- formulaire de contact ---- */
  var form = $("#contact-form");
  if (form) {
    /* pré-sélection du programme depuis l'URL : /contact.html?programme=communay */
    try {
      var slug = new URLSearchParams(window.location.search).get("programme");
      if (slug) {
        var opt = $('#programme option[data-slug="' + slug.replace(/[^a-z0-9-]/gi, "") + '"]');
        if (opt) {
          opt.selected = true;
          $("#message").placeholder = "Je souhaite des informations sur " + opt.value + ".";
        }
      }
    } catch (err) { /* URL non exploitable */ }
    /* reprise du simulateur : foyer et revenu déjà saisis */
    try {
      var cSim = JSON.parse(window.sessionStorage.getItem("homelia-simulation") || "null");
      if (cSim) {
        var cFoyer = form.elements.foyer, cRfr = form.elements.rfr;
        if (cFoyer && cSim.foyer) [].forEach.call(cFoyer.options, function (o, i) {
          if (o.textContent === cSim.foyer) { cFoyer.selectedIndex = i; cFoyer.dispatchEvent(new Event("change", { bubbles: true })); }
        });
        if (cRfr && cSim.rfr && !cRfr.value) cRfr.value = String(cSim.rfr);
      }
    } catch (err) { /* stockage indisponible */ }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!champsValides(form)) return;
      var get = function (n) { var el = form.elements[n]; return el ? el.value : ""; };

      /* Si la base est configurée, la demande est enregistrée et suivie dans l'espace du visiteur. */
      var H = window.Homelia;
      if (H && H.actif) {
        var opt = form.elements.programme ? form.elements.programme.selectedOptions[0] : null;
        var slug = opt ? opt.dataset.slug : null, envoi = $("button[type=submit]", form);
        /* un seul envoi, même si le visiteur appuie deux fois */
        if (envoi.disabled) return;
        envoi.disabled = true;
        (async function () {
          var r;
          try {
            var a = slug ? await H.annonce(slug) : null;
            r = await H.envoyerMessage({
              nom: get("nom"), email: get("email"), telephone: get("tel"),
              annonce: a ? a.id : null, foyer: get("foyer"), rfr: get("rfr"),
              contenu: get("message").trim() || "Demande d'informations" + (get("programme") ? " : " + get("programme") : "") + "."
            }, { type: "Message", programme: get("programme") });
          } catch (err) { r = { error: err }; }
          envoi.disabled = false;
          var ok = $("#form-ok");
          if (r.error) {
            ok.textContent = "Envoi impossible pour le moment. Écrivez-nous à contact@homelia-accession.fr.";
            ok.classList.add("show");
            return;
          }
          ok.innerHTML = H.utilisateur()
            ? "Demande envoyée. Vous la retrouvez, ainsi que notre réponse, dans <a href=\"/espace.html\">votre espace</a>."
            : "Demande envoyée. Nous vous répondons sous 24 h. <a href=\"/connexion.html\">Créez un compte</a> pour suivre vos échanges.";
          ok.classList.add("show");
          form.reset();
        })();
        return;
      }

      var body = [
        "Nom : " + get("nom"),
        "Email : " + get("email"),
        "Téléphone : " + get("tel"),
        "Programme : " + get("programme"),
        "Composition du foyer : " + get("foyer"),
        "Revenu fiscal de référence : " + get("rfr"),
        "", get("message")
      ].join("\n");
      window.location.href = "mailto:contact@homelia-accession.fr"
        + "?subject=" + encodeURIComponent("Demande de contact : " + (get("programme") || "site Homelia"))
        + "&body=" + encodeURIComponent(body);
      $("#form-ok").classList.add("show");
      form.reset();
    });
  }

  /* ---- cookies et mesure d'audience ----
     Les identifiants sont dans supabase-config.js (HOMELIA_MESURE). Tant
     qu'ils sont vides, aucun outil n'est chargé et le bandeau reste une
     simple information. Dès qu'un identifiant est posé, rien n'est chargé
     avant l'accord du visiteur, outil par outil ; refuser est aussi simple
     qu'accepter ; le choix est redemandé au bout de six mois et se change
     avec « Gérer les cookies » en pied de page.
     Jamais de nom, d'e-mail, de téléphone ni de revenu dans une mesure. */
  var MESURE = window.HOMELIA_MESURE || {};
  var GA = /^G-[A-Z0-9]+$/.test(MESURE.ga || "") ? MESURE.ga : "";
  var META = /^\d+$/.test(MESURE.meta || "") ? MESURE.meta : "";
  /* pages privées : jamais mesurées (liens de connexion, demandes des clients) */
  if (/\/(admin|connexion|espace)(\.html)?$/.test(window.location.pathname)) { GA = ""; META = ""; }
  var CLE_ACCORD = "homelia-consentement", accord = null, enAttente = [], charges = {};

  function lireAccord() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE_ACCORD) || "null");
      return c && Date.now() - c.le < 182 * 864e5 ? c : null;
    } catch (err) { return null; }
  }
  function scriptExterne(src) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }
  function chargerMesure() {
    if (GA && accord && accord.audience && !charges.ga) {
      charges.ga = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
      window.gtag("js", new Date());
      window.gtag("config", GA, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 395 * 86400, cookie_update: false });
      scriptExterne("https://www.googletagmanager.com/gtag/js?id=" + GA);
    }
    if (META && accord && accord.publicite && !charges.meta) {
      charges.meta = true;
      var f = window.fbq = function () { if (f.callMethod) f.callMethod.apply(f, arguments); else f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
      f("set", "autoConfig", false, META);   /* pas de collecte automatique des clics et des champs */
      f("init", META);
      f("track", "PageView");
      scriptExterne("https://connect.facebook.net/fr_FR/fbevents.js");
    }
    enAttente.splice(0).forEach(function (e) { envoyerMesure(e[0], e[1]); });
  }
  var META_NOMS = { generate_lead: "Lead", clic_telephone: "Contact" };
  function envoyerMesure(nom, infos) {
    if (charges.ga) window.gtag("event", nom, infos);
    if (charges.meta && META_NOMS[nom]) window.fbq("track", META_NOMS[nom], infos.programme ? { content_name: infos.programme } : {});
  }
  /* Un évènement survenu avant la réponse au bandeau part si le visiteur
     accepte ensuite sur la même page ; sinon il est perdu. */
  function suivre(nom, infos) {
    if (!GA && !META) return;
    infos = infos || {};
    if (accord) envoyerMesure(nom, infos); else if (enAttente.length < 20) enAttente.push([nom, infos]);
  }
  window.homeliaSuivre = suivre;

  function effacerTraceurs() {
    var domaine = window.location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_fbp|_fbc)/.test(n)) return;
      ["", "; domain=" + domaine, "; domain=." + domaine].forEach(function (d) {
        document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
      });
    });
  }
  function choisir(audience, publicite) {
    var avant = accord;
    accord = { audience: Boolean(GA && audience), publicite: Boolean(META && publicite), le: Date.now() };
    try { localStorage.setItem(CLE_ACCORD, JSON.stringify(accord)); } catch (err) { /* stockage indisponible */ }
    if (avant && ((avant.audience && !accord.audience) || (avant.publicite && !accord.publicite))) {
      effacerTraceurs(); window.location.reload(); return;
    }
    chargerMesure();
  }

  var cookie = $("#cookie");
  if (cookie && (GA || META)) {
    accord = lireAccord();
    var buts = [];
    if (GA) buts.push("mesurer l'audience du site (Google Analytics)");
    if (META) buts.push("mesurer nos publicités (Facebook et Instagram)");
    $("p", cookie).innerHTML = "Avec votre accord, nous utilisons des cookies pour " + buts.join(" et pour ")
      + '. <a href="/cookies.html">En savoir plus</a>';
    var actes = $(".acts", cookie), deux = GA && META;
    actes.insertAdjacentHTML("beforebegin", deux
      ? '<div class="cookie-choix" hidden><label><input type="checkbox" data-but="audience"> Mesure d\'audience</label>'
        + '<label><input type="checkbox" data-but="publicite"> Publicité</label></div>' : "");
    actes.innerHTML = '<button class="btn btn-sm" type="button" data-accord="non">Tout refuser</button>'
      + '<button class="btn btn-sm" type="button" data-accord="oui">Tout accepter</button>'
      + (deux ? '<button class="cookie-lien" type="button" data-accord="choisir">Choisir</button>' : "");
    var detail = $(".cookie-choix", cookie);
    cookie.addEventListener("click", function (e) {
      var b = e.target.closest("[data-accord]");
      if (!b) return;
      if (b.dataset.accord === "choisir") {
        if (detail.hidden) { detail.hidden = false; b.textContent = "Enregistrer mon choix"; return; }
        choisir($('[data-but="audience"]', detail).checked, $('[data-but="publicite"]', detail).checked);
      } else choisir(b.dataset.accord === "oui", b.dataset.accord === "oui");
      cookie.classList.remove("show");
    });
    if (accord) chargerMesure(); else setTimeout(function () { cookie.classList.add("show"); }, 900);
    $$(".legal-row").forEach(function (l) {
      l.insertAdjacentHTML("beforeend", '<span class="sep">·</span><button class="legal-cookies" type="button">Gérer les cookies</button>');
      $(".legal-cookies", l).addEventListener("click", function () {
        if (detail) {
          detail.hidden = false;
          $('[data-accord="choisir"]', cookie).textContent = "Enregistrer mon choix";
          $('[data-but="audience"]', detail).checked = Boolean(accord && accord.audience);
          $('[data-but="publicite"]', detail).checked = Boolean(accord && accord.publicite);
        }
        cookie.classList.add("show");
        $("button", cookie).focus();
      });
    });
    /* page Cookies : la description suit les outils réellement utilisés */
    $$("[data-sans-mesure]").forEach(function (el) { el.hidden = true; });
    $$("[data-avec-mesure]").forEach(function (el) {
      var v = el.dataset.avecMesure;
      el.hidden = (v === "ga" && !GA) || (v === "meta" && !META);
    });
  } else if (cookie) {
    var KEY = "homelia-cookies";
    var choice = null;
    try { choice = localStorage.getItem(KEY); } catch (err) { choice = null; }
    if (!choice) setTimeout(function () { cookie.classList.add("show"); }, 900);
    $$("button", cookie).forEach(function (b) {
      b.addEventListener("click", function () {
        try { localStorage.setItem(KEY, b.dataset.choice); } catch (err) { /* stockage indisponible */ }
        cookie.classList.remove("show");
      });
    });
  }

  /* ---- ce qui est compté, en plus des pages vues ----
     Les demandes envoyées (contact, rappel, plan) sont comptées par app.js
     (envoyerMessage), une fois enregistrées pour de bon. */
  function programmeDeLaPage() {
    var m = $('meta[name="programme"]'), a = new URLSearchParams(window.location.search).get("a");
    return m ? m.content : (/\/annonce(\.html)?$/.test(window.location.pathname) && a ? a.replace(/[^a-z0-9-]/gi, "") : "");
  }
  var progPage = programmeDeLaPage();
  if (progPage) suivre("voir_programme", { programme: progPage });
  document.addEventListener("click", function (e) {
    var l = e.target.closest && e.target.closest("a[href^='tel:'],a[href^='mailto:'],[data-imprimer]");
    if (!l) return;
    suivre(l.hasAttribute("data-imprimer") ? "telechargement_plaquette" : /^tel:/.test(l.getAttribute("href")) ? "clic_telephone" : "clic_email",
      progPage ? { programme: progPage } : {});
  });
  var formSim = $("#sim-form");
  if (formSim) {
    /* une fois par page, et seulement si le visiteur s'en sert (isTrusted) ;
       ni le revenu ni le résultat ne sont envoyés */
    var simCompte = false, simAttente = null;
    var simUtilise = function (e) {
      if (simCompte || !e.isTrusted) return;
      clearTimeout(simAttente);
      simAttente = setTimeout(function () {
        simCompte = true;
        var ch = $("#sim-prog");
        suivre("simulateur_utilise", { programme: progPage || (ch && ch.value) || "" });
      }, 1500);
    };
    formSim.addEventListener("input", simUtilise);
    formSim.addEventListener("click", function (e) { if (e.target.closest("#seg button")) simUtilise(e); });
  }


  /* ---- carte : chargée seulement à la demande du visiteur ---- */
  window.homeliaCarte = function (bloc) {
    var b = $("button", bloc);
    if (!b || bloc.dataset.lie) return;
    bloc.dataset.lie = "1";
    b.addEventListener("click", function () {
      var cadre = document.createElement("iframe");
      cadre.src = bloc.dataset.src;
      cadre.title = bloc.dataset.titre || "Carte";
      cadre.loading = "lazy";
      cadre.setAttribute("referrerpolicy", "no-referrer");
      bloc.innerHTML = "";
      bloc.appendChild(cadre);
    });
  };
  $$("[data-carte]").forEach(window.homeliaCarte);

  /* ---- œil sur les champs mot de passe : afficher / masquer (06/12/2026) ---- */
  var OEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var OEIL_BARRE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.1 6.1C3.6 7.8 2 12 2 12s3.6 7 10 7c1.9 0 3.5-.6 4.9-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  $$("input[type=password]").forEach(function (champ) {
    var boite = document.createElement("span");
    boite.className = "mdp";
    champ.parentNode.insertBefore(boite, champ);
    boite.appendChild(champ);
    var oeil = document.createElement("button");
    oeil.type = "button";
    oeil.className = "voir-mdp";
    oeil.setAttribute("aria-label", "Afficher le mot de passe");
    oeil.innerHTML = OEIL;
    oeil.addEventListener("click", function () {
      var cache = champ.type === "password";
      champ.type = cache ? "text" : "password";
      oeil.innerHTML = cache ? OEIL_BARRE : OEIL;
      oeil.setAttribute("aria-label", cache ? "Masquer le mot de passe" : "Afficher le mot de passe");
    });
    boite.appendChild(oeil);
  });

  /* ---- plaquette : mise en page d'impression du navigateur ---- */
  /* Les images en bas de fiche (plan de masse, carte) ne se chargent qu'au
     défilement : sans cela, la plaquette imprimait un cadre vide quand on
     cliquait sans avoir descendu la page (06/12/2026). On les charge toutes,
     on attend qu'elles soient prêtes (4 s au plus), puis on imprime. */
  function imagesPretes() {
    var attente = $$("main img").map(function (im) {
      if (im.loading === "lazy") im.loading = "eager";
      if (im.complete && im.naturalWidth) return Promise.resolve();
      return new Promise(function (ok) {
        im.addEventListener("load", ok, { once: true });
        im.addEventListener("error", ok, { once: true });
      });
    });
    return Promise.race([
      Promise.all(attente),
      new Promise(function (ok) { setTimeout(ok, 4000); })
    ]);
  }
  window.addEventListener("beforeprint", imagesPretes);
  $$("[data-imprimer]").forEach(function (b) {
    b.addEventListener("click", function () {
      b.disabled = true;
      imagesPretes().then(function () { b.disabled = false; window.print(); });
    });
  });
  /* Une même photo figure parfois deux fois dans une fiche (en tête, puis
     près du texte) : sur la plaquette, elle ne s'imprime qu'une fois. */
  if ($("[data-imprimer]")) {
    var photosVues = {};
    $$("main img").forEach(function (im) {
      if (im.closest(".cards,.carte")) return;
      var fichier = (im.getAttribute("src") || "").split("?")[0];
      if (!fichier) return;
      if (photosVues[fichier]) im.classList.add("deja-vue"); else photosVues[fichier] = true;
    });
  }

  /* ---- recherche et filtres de la liste des programmes ---- */
  var recherche = $("#recherche");
  if (recherche) {
    var liste = $("#liste"), compteur = $("#count"), raz = $("#f-raz");
    var sansAccent = function (v) {
      return (v || "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    };
    var vide = document.createElement("div");
    vide.className = "aucun";
    vide.hidden = true;
    vide.innerHTML = "<p><strong>Aucun programme ne correspond à cette recherche.</strong></p>"
      + "<p>Élargissez le budget ou le département, ou <a href=\"/contact.html\">dites-nous ce que vous cherchez</a>, "
      + "nous vous préviendrons au prochain lancement.</p>";
    liste.parentNode.insertBefore(vide, liste.nextSibling);

    function filtrer() {
      var q = sansAccent($("#f-texte").value.trim()),
          dep = $("#f-dep").value,
          typo = $("#f-typo").value,
          budget = Number($("#f-budget").value) || 0,
          visibles = 0;

      $$("[data-slug]", liste).forEach(function (bloc) {
        var ok = true;
        if (q && sansAccent(bloc.dataset.texte).indexOf(q) === -1) ok = false;
        if (ok && dep && bloc.dataset.dep !== dep) ok = false;
        if (ok && typo) {
          var vise = Number(typo.slice(1));
          var offerts = (bloc.dataset.typo || "").split(" ").filter(Boolean)
            .map(function (t) { return Number(t.slice(1)); });
          if (!offerts.some(function (n) { return n >= vise; })) ok = false;
        }
        if (ok && budget) {
          var prix = Number(bloc.dataset.prix);
          if (!prix || prix > budget) ok = false;
        }
        bloc.hidden = !ok;
        if (ok) visibles++;
      });

      compteur.textContent = visibles;
      $$("[data-pluriel]").forEach(function (el) { el.textContent = visibles > 1 ? "s" : ""; });
      vide.hidden = visibles > 0;
      raz.hidden = !(q || dep || typo || budget);
    }

    $$("#f-texte, #f-dep, #f-typo, #f-budget").forEach(function (el) {
      el.addEventListener("input", filtrer);
      el.addEventListener("change", filtrer);
    });
    raz.addEventListener("click", function () {
      $("#f-texte").value = "";
      $$("#f-dep, #f-typo, #f-budget").forEach(function (el) {
        el.value = "";
        el.dispatchEvent(new Event("change"));   /* remet aussi à jour les listes compactes */
      });
      filtrer();
    });
    window.homeliaFiltrer = filtrer;   /* rappelé après ajout d'annonces depuis la base */
    filtrer();
  }



  /* ---- carte des territoires : encart au survol ---- */
  var carteTerr = $("#carte-terr");
  if (carteTerr) {
    var info = $("#carte-info"),
        nom = $(".carte-info-nom", info),
        nb = $(".carte-info-nb", info),
        sortie = null;

    function montrer(zone) {
      clearTimeout(sortie);
      nom.textContent = zone.dataset.nom;
      nb.textContent = zone.dataset.nb + " · " + zone.dataset.region;
      info.classList.add("on");
    }
    function cacher() {
      sortie = setTimeout(function () { info.classList.remove("on"); }, 160);
    }
    $$(".zone", carteTerr).forEach(function (zone) {
      zone.addEventListener("mouseenter", function () { montrer(zone); });
      zone.addEventListener("mouseleave", cacher);
      zone.addEventListener("focus", function () { montrer(zone); });
      zone.addEventListener("blur", cacher);
      /* au doigt, le premier contact affiche la fiche sans ouvrir la page */
      zone.addEventListener("touchstart", function (e) {
        if (!info.classList.contains("on") || nom.textContent !== zone.dataset.nom) {
          e.preventDefault();
          montrer(zone);
        }
      }, { passive: false });
    });
  }

  /* ---- ancres avec décalage de l'en-tête ---- */
  $$('a[href^="#"]:not([href="#"])').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 70, behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ---- arrivée sur une page avec une ancre (/contact.html#ecrire) : le
     navigateur descend trop tôt, avant que la page ait sa taille définitive
     (listes, photos, transition entre pages) ; on redescend une fois prête */
  if (window.location.hash.length > 1) {
    var ancre = null;
    try { ancre = document.getElementById(decodeURIComponent(window.location.hash.slice(1))); } catch (err) { /* ancre illisible */ }
    if (ancre) {
      var descendre = function () { ancre.scrollIntoView({ block: "start", behavior: "instant" }); };
      requestAnimationFrame(descendre);
      window.addEventListener("load", function () { setTimeout(descendre, 60); });
    }
  }

  /* ---- année du pied de page ---- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---- encarts interactifs ----
     Quand une valeur change, le champ frémit une fois ; quand on fait un
     choix, le bouton rebondit. L'en-tête, le pied de page et le menu mobile
     ne sont pas concernés : tout est limité à <main>. */
  var rejouer = function (el, classe) {
    el.classList.remove(classe);
    void el.offsetWidth;
    el.classList.add(classe);
  };
  var CHAMPS = "main input:not([type=range]):not([type=checkbox]):not([type=radio]), main select, main textarea";
  document.addEventListener("change", function (e) {
    if (e.target.matches && e.target.matches(CHAMPS)) rejouer(e.target, "fremit");
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("main .seg button, main .filters button, main .tabs button, main .pastille");
    if (b) rejouer(b, "tapote");
  });
  document.addEventListener("animationend", function (e) {
    if (e.animationName === "fremit" || e.animationName === "tapote") e.target.classList.remove("fremit", "tapote");
  });
  /* curseurs : la piste se remplit jusqu'à la valeur choisie */
  var remplir = function (r) {
    var min = parseFloat(r.min) || 0, max = parseFloat(r.max) || 100;
    r.style.setProperty("--rempli", ((parseFloat(r.value) - min) / (max - min || 1) * 100).toFixed(2) + "%");
  };
  $$("main input[type=range]").forEach(function (r) {
    remplir(r);
    r.addEventListener("input", function () { remplir(r); });
    r.addEventListener("change", function () { remplir(r); });
  });

  /* ---- listes déroulantes compactes ----
     Sur téléphone, la liste native s'ouvre en grand, dans la police du
     système, et peut sortir de l'écran. Ces listes-ci restent sous le champ,
     dans l'écran. Depuis le 05/12/2026 toutes les listes du site passent par
     ici (filtres, simulateurs, formulaires, admin), sauf une liste marquée
     data-natif. Le <select> d'origine est conservé (masqué) : il garde la
     valeur et prévient les scripts existants par son événement « change ».
     Une valeur posée par un script (sel.value = …) ou une remise à zéro du
     formulaire met aussi le bouton à jour. */
  var listesOuvertes = [];
  function fermerListes(sauf) {
    listesOuvertes.forEach(function (f) { if (f !== sauf) f(); });
  }
  var protoSelect = window.HTMLSelectElement && HTMLSelectElement.prototype;
  function suivreValeur(sel, maj) {
    ["value", "selectedIndex"].forEach(function (p) {
      var d = protoSelect && Object.getOwnPropertyDescriptor(protoSelect, p);
      if (!d || !d.set) return;
      try {
        Object.defineProperty(sel, p, {
          configurable: true,
          get: function () { return d.get.call(this); },
          set: function (v) { d.set.call(this, v); maj(); }
        });
      } catch (err) { /* navigateur ancien : le bouton suit l'événement change */ }
    });
  }
  var telephone = window.matchMedia("(max-width: 640px)");
  /* window.homeliaChoix(sel) : même liste maison pour un <select> ajouté
     après le chargement (admin : zone de chaque programme). */
  var nChoix = 0;
  function faireChoix(sel, n) {
    if (sel.classList.contains("choix-natif")) return;
    if (n == null) n = "x" + (nChoix++);
    var boite = document.createElement("div"),
        bouton = document.createElement("button"),
        texte = document.createElement("span"),
        liste = document.createElement("ul");
    boite.className = "choix";
    sel.parentNode.insertBefore(boite, sel);
    boite.appendChild(sel);
    sel.classList.add("choix-natif");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");

    bouton.type = "button";
    bouton.className = "choix-bouton";
    bouton.id = (sel.id || "choix-" + n) + "-bouton";
    bouton.setAttribute("aria-haspopup", "listbox");
    bouton.setAttribute("aria-expanded", "false");
    texte.className = "choix-texte";
    bouton.appendChild(texte);
    var etiquette = sel.id && document.querySelector('label[for="' + sel.id + '"]');
    if (etiquette) {
      etiquette.id = etiquette.id || sel.id + "-etiquette";
      etiquette.htmlFor = bouton.id;
      bouton.setAttribute("aria-labelledby", etiquette.id + " " + bouton.id);
    }

    liste.className = "choix-liste";
    liste.id = bouton.id + "-liste";
    liste.setAttribute("role", "listbox");
    liste.hidden = true;
    bouton.setAttribute("aria-controls", liste.id);
    var options = [];
    /* Refaite aussi quand app.js ajoute des choix venus de la base
       (programmes créés depuis l'admin) : sel.homeliaRafraichir(). */
    function garnir() {
      liste.textContent = "";
      [].forEach.call(sel.options, function (o, i) {
        var li = document.createElement("li");
        li.setAttribute("role", "option");
        li.tabIndex = -1;
        li.dataset.i = i;
        li.textContent = o.textContent;
        liste.appendChild(li);
      });
      options = $$("li", liste);
    }
    garnir();
    boite.appendChild(bouton);
    boite.appendChild(liste);

    function majChoix() {
      var o = sel.options[sel.selectedIndex];
      /* data-court : forme courte affichée dans le bouton sur téléphone */
      texte.textContent = o ? (o.dataset.court && telephone.matches ? o.dataset.court : o.textContent) : "";
      options.forEach(function (li, i) { li.setAttribute("aria-selected", String(i === sel.selectedIndex)); });
    }
    function fermer(rendreFocus) {
      if (liste.hidden) return;
      liste.hidden = true;
      bouton.setAttribute("aria-expanded", "false");
      boite.classList.remove("ouverte");
      if (rendreFocus) bouton.focus();
    }
    function ouvrir() {
      fermerListes(fermer);
      liste.hidden = false;
      bouton.setAttribute("aria-expanded", "true");
      boite.classList.add("ouverte");
      /* la liste reste dans l'écran : décalée vers la gauche si elle dépasse
         à droite, puis la page défile pour la montrer en entier */
      liste.style.left = "";
      var marge = 12, r = liste.getBoundingClientRect(),
          dec = Math.min(r.right - (document.documentElement.clientWidth - marge), r.left - marge);
      if (dec > 0) liste.style.left = -dec + "px";
      var actif = options[sel.selectedIndex] || options[0];
      if (actif) {
        liste.scrollTop = Math.max(actif.offsetTop - liste.clientHeight / 2, 0);
        actif.focus({ preventScroll: true });
      }
      r = liste.getBoundingClientRect();
      var bas = r.bottom - (window.innerHeight - marge);
      if (bas > 0) window.scrollBy({ top: Math.min(bas, r.top - 90), behavior: "smooth" });
    }
    function choisir(i) {
      if (i !== sel.selectedIndex) {
        sel.selectedIndex = i;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
      fermer(true);
    }
    listesOuvertes.push(fermer);

    bouton.addEventListener("click", function () { if (liste.hidden) ouvrir(); else fermer(false); });
    bouton.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); ouvrir(); }
    });
    liste.addEventListener("click", function (e) {
      var li = e.target.closest("li");
      if (li) choisir(Number(li.dataset.i));
    });
    liste.addEventListener("keydown", function (e) {
      var i = options.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); options[Math.min(i + 1, options.length - 1)].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); options[Math.max(i - 1, 0)].focus(); }
      else if (e.key === "Home") { e.preventDefault(); options[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); options[options.length - 1].focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (i >= 0) choisir(i); }
      else if (e.key === "Escape") { e.preventDefault(); fermer(true); }
      else if (e.key === "Tab") fermer(false);
    });
    sel.addEventListener("change", majChoix);
    suivreValeur(sel, majChoix);
    if (sel.form) sel.form.addEventListener("reset", function () { setTimeout(majChoix, 0); });
    sel.homeliaRafraichir = function () { garnir(); majChoix(); };
    majChoix();
    if (telephone.addEventListener && [].some.call(sel.options, function (o) { return o.dataset.court; }))
      telephone.addEventListener("change", majChoix);
  }
  $$("main select:not([multiple]):not([data-natif])").forEach(function (sel, n) { faireChoix(sel, n); });
  window.homeliaChoix = function (sel) { faireChoix(sel); };
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".choix")) fermerListes(null);
  });

  /* ---- tableaux des pages Cookies et Confidentialité : sur téléphone, chaque
     ligne devient une petite fiche ; l'intitulé de la colonne est recopié
     devant chaque valeur (data-label, lu par site.css) ---- */
  $$(".prose .table-wrap table:not(.plafonds)").forEach(function (t) {
    var titres = $$("thead th", t).map(function (th) { return th.textContent.trim(); });
    $$("tbody tr", t).forEach(function (tr) {
      $$("td", tr).forEach(function (td, i) { if (titres[i] && !td.hasAttribute("data-label")) td.setAttribute("data-label", titres[i]); });
    });
  });

  /* ---- « Survolez » n'a pas de sens au doigt : sur un écran tactile, la
     consigne de la carte devient « Touchez ». Le changement ne se fait qu'à
     l'affichage (les pages et la base gardent « Survolez ») et il est défait
     pour un compte responsable, avant que le mode « Modifier cette page » ne
     relève les textes. ---- */
  if (window.matchMedia("(hover: none)").matches) {
    var consignes = $$(".carte-credit, .bandeau-carte .sec-intro"), changes = [];
    var editeur = function () { return document.querySelector("script[data-edition]") || document.documentElement.classList.contains("ed-on"); };
    var toucher = function () {
      if (editeur()) {
        changes.forEach(function (c) { if (c.n.nodeValue === c.apres) c.n.nodeValue = c.avant; });
        changes = []; return;
      }
      consignes.forEach(function (el) {
        if (el.isContentEditable) return;
        var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) {
          if (!/Survolez|survolez/.test(n.nodeValue)) continue;
          var avant = n.nodeValue, apres = avant.replace(/Survolez/g, "Touchez").replace(/survolez/g, "touchez");
          n.nodeValue = apres; changes.push({ n: n, avant: avant, apres: apres });
        }
      });
    };
    if (consignes.length) {
      toucher();
      /* app.js peut reposer un texte venu de la base : on repasse après lui */
      var veille = new MutationObserver(toucher);
      consignes.forEach(function (el) { veille.observe(el, { childList: true, characterData: true, subtree: true }); });
      new MutationObserver(toucher).observe(document.head, { childList: true });
      new MutationObserver(toucher).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }
  }

})();
