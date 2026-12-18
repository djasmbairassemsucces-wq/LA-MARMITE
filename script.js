// ===== À MODIFIER : numéro WhatsApp qui reçoit les réservations (indicatif 235 + numéro, sans le +) =====
var NUMERO_WHATSAPP = "23500000000";

var $ = function (id) { return document.getElementById(id); };
var body = document.body, racine = document.documentElement;
var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var film = $("film"), musique = $("musique"), son = $("son"), hero = $("haut"), pret = false;

// ----- Connexion et écran : on choisit des fichiers adaptés au téléphone -----
var cx = navigator.connection || {};
var tresLente = !!cx.saveData || /^(slow-2g|2g)$/.test(cx.effectiveType || "");   // poster fixe, pas de vidéo
var petit = Math.min(screen.width, screen.height) < 700 || /^(slow-2g|2g|3g)$/.test(cx.effectiveType || "");
var heroVisible = true;

// ----- Vidéo d'accueil : légère sur téléphone, mise en pause dès qu'elle n'est plus à l'écran -----
if (!calme && !tresLente) {
  film.src = petit ? "video/hero-m.mp4" : "video/hero.mp4";
  var p0 = film.play(); if (p0 && p0.catch) p0.catch(function () {});
}
function majHero() {
  var joue = heroVisible && !document.hidden && !calme && !tresLente && film.src;
  if (joue) { var p = film.play(); if (p && p.catch) p.catch(function () {}); } else film.pause();
}
if ("IntersectionObserver" in window) {
  new IntersectionObserver(function (es) {
    heroVisible = es[0].isIntersecting;
    hero.classList.toggle("hors", !heroVisible);
    majHero();
  }).observe(hero);
  var rub = document.querySelector(".ruban");
  new IntersectionObserver(function (es) { rub.classList.toggle("hors", !es[0].isIntersecting); }).observe(rub);
}

// ----- Musique : téléchargée en entier en mémoire, une fois la vidéo d'accueil chargée -----
// Lecture depuis la mémoire = plus aucun blocage dû au réseau.
var URL_MUSIQUE = "audio/musique.m4a", musiquePrete = false, musiqueDemandee = false, veutMusique = false, debloque = false;
function silence() {                       // 0,1 s de silence, pour « débloquer » la lecture pendant le clic
  var n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  var t = function (o, s) { for (var i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  t(36, "data"); v.setUint32(40, n, true); for (var i = 0; i < n; i++) b[44 + i] = 128;
  var s = ""; for (var j = 0; j < b.length; j++) s += String.fromCharCode(b[j]);
  return "data:audio/wav;base64," + btoa(s);
}
function chargerMusique() {
  if (musiqueDemandee) return;
  musiqueDemandee = true;
  var fin = function (src) {
    musique.src = src; musiquePrete = true;
    if (veutMusique) lancer();
  };
  if (!window.fetch || !window.URL || location.protocol === "file:") { fin(URL_MUSIQUE); return; }
  fetch(URL_MUSIQUE).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
    .then(function (b) { fin(URL.createObjectURL(b)); })
    .catch(function () { fin(URL_MUSIQUE); });
}
// on attend que la vidéo d'accueil soit chargée (ou 6 s) pour ne pas se disputer le réseau
var lancee = false;
function programmerMusique() { if (!lancee) { lancee = true; chargerMusique(); } }
film.addEventListener("progress", function () {
  try { if (film.duration && film.buffered.length && film.buffered.end(film.buffered.length - 1) >= film.duration - 0.5) programmerMusique(); } catch (e) {}
});
film.addEventListener("error", programmerMusique);
setTimeout(programmerMusique, tresLente || calme ? 0 : 6000);

function majSon() {
  var on = !musique.paused;
  son.classList.toggle("coupe", !on);
  son.setAttribute("aria-pressed", on);
  son.setAttribute("aria-label", on ? "Couper la musique" : "Activer la musique");
}
function lancer() {
  musique.volume = 0;
  var p = musique.play();
  var monter = function () {
    var v = 0, t = setInterval(function () { v = Math.min(v + 0.04, 0.85); musique.volume = v; if (v >= 0.85) clearInterval(t); }, 80);
    majSon();
  };
  if (p && p.then) p.then(monter).catch(majSon); else monter();
}
function jouerMusique() {
  veutMusique = true;
  if (musiquePrete) { lancer(); return; }
  if (!debloque) { debloque = true; musique.src = silence(); musique.volume = 0; var p = musique.play(); if (p && p.catch) p.catch(function () {}); }
  chargerMusique(); lancee = true; majSon();
}
son.onclick = function () {
  if (musique.paused) jouerMusique(); else { veutMusique = false; musique.pause(); majSon(); }
};
document.addEventListener("visibilitychange", function () {
  if (document.hidden) { enMusique = !musique.paused; musique.pause(); }
  else if (enMusique) { musique.play().catch(function () {}); }
  majSon(); majHero(); majAmb();
});
var enMusique = false;

// ----- Ouverture : le rideau se lève au clic (ce clic autorise aussi le son) -----
function entrer(avecSon) {
  if (pret) return;
  pret = true;
  body.classList.remove("charge"); body.classList.add("pret");
  majHero();
  if (avecSon) jouerMusique();
  majSon();
}
$("entrerSon").onclick = function () { entrer(true); };
$("entrerMuet").onclick = function () { entrer(false); };
if (calme) entrer(false);
majSon();

// ----- Apparitions au défilement (opacité et déplacement seulement : fluide) -----
var obs = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
  es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); } });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }) : null;
document.querySelectorAll(".rev").forEach(function (el) { if (obs) obs.observe(el); else el.classList.add("vu"); });
document.querySelectorAll(".galerie .tuile").forEach(function (el, i) { el.style.setProperty("--d", (i % 3) * 0.14 + "s"); });

// ----- Vidéo du cadre : téléchargée seulement à l'approche, lue seulement si visible -----
var vAmb = $("vAmb"), ambVisible = false;
function majAmb() {
  if (!vAmb.src) return;
  if (ambVisible && !document.hidden) { var p = vAmb.play(); if (p && p.catch) p.catch(function () {}); } else vAmb.pause();
}
if (vAmb && "IntersectionObserver" in window && !tresLente) {
  new IntersectionObserver(function (es) {
    if (es[0].isIntersecting && !vAmb.src) { vAmb.preload = "auto"; vAmb.src = vAmb.getAttribute("data-src"); }
  }, { rootMargin: "500px 0px" }).observe(vAmb);
  new IntersectionObserver(function (es) { ambVisible = es[0].isIntersecting; majAmb(); }, { threshold: 0.25 }).observe(vAmb);
}

// ----- Défilement : seulement la barre de progression et le fond du menu -----
var nav = $("nav"), progres = $("progres"), attente = false, fondMenu = null;
function defiler() {
  attente = false;
  var y = window.scrollY, max = racine.scrollHeight - window.innerHeight;
  progres.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
  var f = y > 40;
  if (f !== fondMenu) { nav.classList.toggle("fond", f); fondMenu = f; }
}
window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(defiler); } }, { passive: true });
window.addEventListener("resize", defiler);
defiler();

// ----- Menu mobile -----
var burger = $("burger"), mobile = $("mobile");
function menu(ouvert) {
  burger.classList.toggle("ouvert", ouvert); mobile.classList.toggle("ouvert", ouvert);
  body.classList.toggle("menu-ouvert", ouvert); burger.setAttribute("aria-expanded", ouvert);
}
burger.onclick = function () { menu(!mobile.classList.contains("ouvert")); };
mobile.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

// ----- Réservation par WhatsApp -----
var d = new Date();
$("date").min = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
$("form").addEventListener("submit", function (e) {
  e.preventDefault();
  var nom = $("nom").value.trim(), tel = $("tel").value.trim(), date = $("date").value, heure = $("heure").value;
  var err = $("erreur");
  if (!nom) { err.textContent = "Entrez votre nom."; return; }
  if (!tel) { err.textContent = "Entrez votre numéro de téléphone."; return; }
  if (!date) { err.textContent = "Choisissez la date."; return; }
  if (!heure) { err.textContent = "Choisissez l’heure."; return; }
  var p = date.split("-"), note = $("note").value.trim();
  var msg = "Bonjour La Marmite, je souhaite réserver une table.\n\nNom : " + nom + "\nTéléphone : " + tel +
    "\nDate : " + p[2] + "/" + p[1] + "/" + p[0] + "\nHeure : " + heure + "\nPersonnes : " + $("pers").value +
    "\nOccasion : " + $("occ").value + (note ? "\nPrécisions : " + note : "");
  err.textContent = "";
  var url = "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(msg);
  if (!window.open(url, "_blank")) location.href = url;
});
