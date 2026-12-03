/**
 * city-bg.js — Arrière-plan animé plein écran du mode « ville » (Canvas 2D).
 *
 * Création originale : collage punk / pop art / roman graphique japonais.
 * Palette stricte : rouge #E60012 / #D90011, noir #0A0A0A, blanc #FFFFFF
 * (seules des variations d'opacité sont utilisées).
 *
 * Couches (du fond vers l'avant) :
 *   1. Fond rouge : aplats diagonaux 2 tons, lames noires, trames de demi-teinte.
 *   2. Ville : plan de rues cohérent (avenue + une transversale, trottoirs, passages
 *      piétons sur les 4 branches du carrefour), îlots de bâtiments typés (centre
 *      commercial, grand magasin, supérette, boutiques, parking, bureaux, logements,
 *      gare), pylônes + câbles caténaires, viaduc avec rails et rame de métro animée.
 *   3. Graphismes : éclaboussures d'encre, bandes diagonales, lignes de vitesse,
 *      étoiles acérées à 4/5 branches (animées).
 *   4. Avant-plan : petites particules (étoiles, éclats) à forte parallaxe.
 *   + La lune, dessinée en dernier, en coordonnées écran exactes.
 *
 * Les couches statiques sont pré-rendues hors écran (OffscreenCanvas si
 * disponible) à chaque redimensionnement ; chaque frame ne fait que les
 * composer avec une transformation caméra + dessiner les éléments animés.
 *
 * API :
 *   const bg = createCityBackground({ mount, moon: { x, y, r } });
 *   bg.start(); bg.stop(); bg.setMoon({ x, y, r }); bg.moonHit(cx, cy); bg.destroy();
 */

/* ------------------------------------------------------------------ */
/* Constantes                                                          */
/* ------------------------------------------------------------------ */

const RED = '#E60012';
const RED_DARK = '#D90011';
const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';

const SEED = 0x5ec7a11; // graine du décor : identique à chaque chargement
const DPR_MAX = 1.5; // plafond du devicePixelRatio
const BEAT = 0.45; // tempo de la « respiration » (secondes)
const TILT = -0.045; // horizon penché (~ -2,6°)
const TAU = Math.PI * 2;

// Caméra virtuelle de la rue (unités « monde » ~ mètres)
const CAM_H = 5; // hauteur de l'œil

// Rame de métro (sur le viaduc, côté gauche)
const TR_XS = -12; // flanc visible de la rame
const TR_XF = -15; // flanc opposé
const TR_FLOOR = 4.8; // posée sur le tablier du viaduc (dessus à 4,6)
const TR_ROOF = 7.9;
const CAR_LEN = 17;
const CAR_GAP = 0.9;
const CARS = 5;
const TR_SPEED = 34; // unités / s
const TR_SPAN = 900; // distance parcourue avant de boucler
const Z_CLIP = 2.5; // profondeur minimale dessinée

// Temps figé utilisé quand prefers-reduced-motion est actif
const STATIC_T = 1.1;

/* ------------------------------------------------------------------ */
/* Utilitaires purs                                                    */
/* ------------------------------------------------------------------ */

/** PRNG déterministe (mulberry32). */
function mulberry32(seed) {
  let a = seed | 0;
  return function rnd() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hachage entier → [0, 1) : aléa stable par fenêtre, indépendant de l'ordre de dessin. */
function hash01(a, b, c) {
  let h = (a ^ Math.imul(b + 1, 0x27d4eb2d) ^ Math.imul(c + 7, 0x165667b1)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Canvas hors écran : OffscreenCanvas si disponible, sinon <canvas>. */
function makeCanvas(w, h) {
  const cw = Math.max(1, Math.ceil(w));
  const ch = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      const c = new OffscreenCanvas(cw, ch);
      if (c.getContext('2d')) return c;
    } catch (e) {
      /* repli sur <canvas> */
    }
  }
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  return c;
}

/** Libère la mémoire d'un canvas hors écran. */
function releaseCanvas(c) {
  if (!c) return;
  try {
    c.width = 1;
    c.height = 1;
  } catch (e) {
    /* rien */
  }
}

/** Enveloppe de la pulsation : attaque brève puis décroissance (façon tempo jazz). */
function beatEnvelope(t) {
  const p = (t % BEAT) / BEAT;
  return p < 0.12 ? p / 0.12 : Math.exp(-(p - 0.12) * 5);
}

/** Polygone fermé à partir d'une liste plate [x0, y0, x1, y1, ...]. */
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
}

/** Lame effilée le long d'un segment : largeur w0 au départ, w1 à l'arrivée. */
function wedge(g, x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  g.beginPath();
  g.moveTo(x0 + nx * w0 * 0.5, y0 + ny * w0 * 0.5);
  g.lineTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  g.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  g.lineTo(x0 - nx * w0 * 0.5, y0 - ny * w0 * 0.5);
  g.closePath();
  g.fill();
}

/**
 * Trame de demi-teinte : grille en quinconce, rayon = maxR × radiusAt(x, y)
 * (radiusAt renvoie 0..1, ce qui permet les dégradés de taille de points).
 * Un seul fill() pour toute la trame.
 */
function halftone(g, x0, y0, x1, y1, step, maxR, radiusAt) {
  g.beginPath();
  let row = 0;
  for (let y = y0; y <= y1; y += step * 0.866, row++) {
    const off = row & 1 ? step * 0.5 : 0;
    for (let x = x0 + off; x <= x1; x += step) {
      const k = radiusAt(x, y);
      if (k <= 0.03) continue;
      const r = maxR * k;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
  }
  g.fill();
}

/**
 * Sprite d'étoile acérée irrégulière (4 ou 5 branches), contour net.
 * Rendu à la résolution device (dpr) ; renvoie { c, half }.
 */
function makeStarSprite(rnd, R, points, fill, stroke, lineW, dpr) {
  const pad = lineW * 3 + 2;
  const size = Math.ceil((R * 1.3 + pad) * 2 * dpr);
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, size / 2, size / 2);
  const a0 = rnd() * TAU;
  const slice = TAU / points;
  g.beginPath();
  for (let i = 0; i < points; i++) {
    const a = a0 + i * slice + (rnd() - 0.5) * slice * 0.35;
    const ro = R * (0.72 + rnd() * 0.58); // branches de longueurs inégales
    const ai = a0 + (i + 0.5) * slice + (rnd() - 0.5) * slice * 0.25;
    const ri = R * (0.15 + rnd() * 0.13); // creux étroits = pointes acérées
    if (i === 0) g.moveTo(Math.cos(a) * ro, Math.sin(a) * ro);
    else g.lineTo(Math.cos(a) * ro, Math.sin(a) * ro);
    g.lineTo(Math.cos(ai) * ri, Math.sin(ai) * ri);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.lineJoin = 'miter';
    g.miterLimit = 4;
    g.lineWidth = lineW;
    g.strokeStyle = stroke;
    g.stroke();
  }
  return { c, half: size / 2 };
}

/** Sprite d'éclat (petit polygone irrégulier anguleux). */
function makeShardSprite(rnd, R, fill, dpr) {
  const size = Math.ceil((R * 1.2 + 2) * 2 * dpr);
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, size / 2, size / 2);
  const n = 3 + (rnd() < 0.4 ? 1 : 0);
  const a0 = rnd() * TAU;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + (rnd() - 0.5) * 0.8;
    const r = R * (i === 0 ? 1.15 : 0.35 + rnd() * 0.45); // un sommet allongé
    if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  return { c, half: size / 2 };
}

/**
 * Éclaboussure d'encre générée : contour bruité lissé avec quelques pointes,
 * gouttelettes elliptiques orientées radialement et coulures effilées.
 */
function inkSplash(g, rnd, cx, cy, R, color) {
  g.fillStyle = color;
  // Corps principal
  const n = 22 + Math.floor(rnd() * 10);
  const xs = new Array(n);
  const ys = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (rnd() - 0.5) * 0.15;
    let r = R * (0.62 + rnd() * 0.38);
    if (rnd() < 0.22) r = R * (1.25 + rnd() * 0.9); // pointe projetée
    xs[i] = cx + Math.cos(a) * r;
    ys[i] = cy + Math.sin(a) * r;
  }
  g.beginPath();
  g.moveTo((xs[n - 1] + xs[0]) / 2, (ys[n - 1] + ys[0]) / 2);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    g.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[j]) / 2, (ys[i] + ys[j]) / 2);
  }
  g.closePath();
  g.fill();
  // Gouttelettes
  const drops = 7 + Math.floor(rnd() * 10);
  g.beginPath();
  for (let i = 0; i < drops; i++) {
    const a = rnd() * TAU;
    const d = R * (1.15 + rnd() * 1.6);
    const rr = R * (0.03 + rnd() * 0.1);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    g.moveTo(x + rr * 2, y);
    g.ellipse(x, y, rr * (1 + rnd() * 1.6), rr, a, 0, TAU);
  }
  g.fill();
  // Coulures effilées
  const drips = 3 + Math.floor(rnd() * 4);
  for (let i = 0; i < drips; i++) {
    const a = rnd() * TAU;
    const r0 = R * 0.7;
    const r1 = R * (1.6 + rnd() * 0.9);
    wedge(
      g,
      cx + Math.cos(a) * r0,
      cy + Math.sin(a) * r0,
      cx + Math.cos(a) * r1,
      cy + Math.sin(a) * r1,
      R * (0.08 + rnd() * 0.08),
      0
    );
  }
}

/* ------------------------------------------------------------------ */
/* Fabrique principale                                                 */
/* ------------------------------------------------------------------ */

export function createCityBackground({ mount, moon } = {}) {
  if (!mount) throw new Error('createCityBackground : « mount » est requis');

  // --- Canvas principal -------------------------------------------------
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  // Fond CSS rouge : même avant la 1re frame, jamais de blanc ni de noir.
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;z-index:0;' +
    // mobile : hauteur de la grande fenêtre → la barre d'adresse ne relance pas buildScene
    (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('height', '100lvh') ? 'bottom:auto;height:100lvh;' : '') +
    'pointer-events:none;display:block;background:' + RED + ';';
  mount.insertBefore(canvas, mount.firstChild);
  const ctx = canvas.getContext('2d');

  // --- État ---------------------------------------------------------------
  const moonState = { x: 78, y: 20, r: 60 };
  mergeMoon(moon);

  let W = 0; // taille CSS du viewport
  let H = 0;
  let DPR = 1;
  let S = 1; // min(W, H), unité de taille graphique
  let M = 0; // marge des calques (pour rotation / parallaxe)
  let PAR = 0; // amplitude de parallaxe au pointeur
  let LWd = 0; // taille CSS exacte des calques (pixels / dpr)
  let LHd = 0;
  let layers = null; // { bg, city, fx }
  let stars = [];
  let parts = [];
  let partSprites = [];
  let moonSprite = null;

  // Projection perspective de la rue (dans le repère penché)
  let VPX = 0; // point de fuite x
  let H0 = 0; // ligne d'horizon y
  let F = 1; // focale

  let running = false;
  let destroyed = false;
  let rafId = 0;
  let lastNow = 0;
  let time = 0;
  let needsResize = true;

  // Pointeur (cible et valeur lissée, dans [-1, 1])
  let tgtX = 0;
  let tgtY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let pointerOn = false;

  // Caméra de la frame courante
  let rot = 0;
  /* Plans de caméra (un par rubrique) : zoom, panoramique (fraction de l'écran, multiplié par la
     profondeur → vraie parallaxe entre les calques) et roulis. Le menu = plan neutre (lune exacte).
     Le zoom couvre toujours le panoramique et le roulis : jamais de bord visible. */
  const SHOTS = [
    { z: 1.08, x: 0.02, y: -0.02, r: -0.02 },
    { z: 1.06, x: -0.02, y: 0.01, r: 0.02 },
    { z: 1.1, x: 0.01, y: 0.02, r: -0.01 },
    { z: 1.06, x: 0.02, y: -0.02, r: 0.02 },
    { z: 1.08, x: -0.02, y: -0.01, r: -0.02 },
    { z: 1.06, x: 0.02, y: 0.01, r: 0.01 },
  ];
  /* ZONES : vraie position de caméra dans la ville (hauteur, décalage latéral, direction du regard
     via le point de fuite, horizon, focale, roulis) + autre pâté de maisons (graine). 0 = menu. */
  const ZONES = [
    { camH: 5, camX: 0, vpx: 0.58, h0: 0.56, f: 0.55, tilt: -0.045, seed: 0 },     // menu : la grande rue
    { camH: 1.4, camX: -7, vpx: 0.74, h0: 0.7, f: 0.42, tilt: 0.06, seed: 101 },    // profil : au ras du trottoir
    { camH: 36, camX: 5, vpx: 0.42, h0: 0.3, f: 0.62, tilt: -0.09, seed: 202 },     // projets : sur les toits
    { camH: 0.7, camX: 3, vpx: 0.36, h0: 0.84, f: 0.36, tilt: 0.11, seed: 303 },    // compétences : contre-plongée
    { camH: 11, camX: 9, vpx: 0.28, h0: 0.48, f: 0.72, tilt: -0.02, seed: 404 },    // parcours : le long du viaduc
    { camH: 7, camX: -4, vpx: 0.64, h0: 0.52, f: 0.5, tilt: -0.19, seed: 505 },     // contact : plan très penché
    { camH: 64, camX: 0, vpx: 0.5, h0: 0.14, f: 0.5, tilt: 0.03, seed: 606 },       // autre : vue plongeante
  ];
  let zone = ZONES[0];
  const NEUTRAL = { z: 1, x: 0, y: 0, r: 0 };
  const cam = { z: 1, x: 0, y: 0, r: 0 };
  let shot = NEUTRAL;
  // intro : la caméra part collée au ciel, en vrille, puis recule jusqu'au plan du menu
  const INTRO_FROM = { z: 2.7, x: -0.04, y: 0.42, r: 0.55 };
  let introT0 = -1, introMs = 3200;
  let swx = 0;
  let swy = 0;
  let cA = 1;
  let cB = 0;
  let cC = 0;
  let cD = 1;
  let cE = 0;
  let cF = 0;

  // prefers-reduced-motion
  const mql =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reduced = !!(mql && mql.matches);

  /* ---------------- Projection monde -> écran (repère penché) ---------- */

  function pX(X, Z) {
    return VPX + (F * (X - zone.camX)) / Z;
  }
  function pY(Y, Z) {
    return H0 + (F * (zone.camH - Y)) / Z;
  }

  /** Quadrilatère dans un plan vertical X = cste (flanc). Ajoute un sous-chemin. */
  function sideQuad(g, X, y0, y1, z0, z1) {
    g.moveTo(pX(X, z0), pY(y0, z0));
    g.lineTo(pX(X, z1), pY(y0, z1));
    g.lineTo(pX(X, z1), pY(y1, z1));
    g.lineTo(pX(X, z0), pY(y1, z0));
    g.closePath();
  }
  /** Quadrilatère dans un plan Z = cste (façade face caméra). */
  function frontQuad(g, Z, x0, x1, y0, y1) {
    g.moveTo(pX(x0, Z), pY(y0, Z));
    g.lineTo(pX(x1, Z), pY(y0, Z));
    g.lineTo(pX(x1, Z), pY(y1, Z));
    g.lineTo(pX(x0, Z), pY(y1, Z));
    g.closePath();
  }
  /** Quadrilatère horizontal Y = cste (sol, dessus de viaduc). */
  function flatQuad(g, Y, x0, x1, z0, z1) {
    g.moveTo(pX(x0, z0), pY(Y, z0));
    g.lineTo(pX(x1, z0), pY(Y, z0));
    g.lineTo(pX(x1, z1), pY(Y, z1));
    g.lineTo(pX(x0, z1), pY(Y, z1));
    g.closePath();
  }

  /* ---------------- Construction de la scène (à chaque resize) --------- */

  function newLayer() {
    const pw = Math.ceil((W + 2 * M) * DPR);
    const ph = Math.ceil((H + 2 * M) * DPR);
    LWd = pw / DPR;
    LHd = ph / DPR;
    const c = makeCanvas(pw, ph);
    const g = c.getContext('2d');
    // Coordonnées de dessin = coordonnées écran CSS (zone utile -M .. W+M)
    g.setTransform(DPR, 0, 0, DPR, M * DPR, M * DPR);
    return c;
  }

  function releaseLayers() {
    if (layers) {
      releaseCanvas(layers.bg);
      releaseCanvas(layers.city);
      releaseCanvas(layers.fx);
    }
    for (let i = 0; i < stars.length; i++) releaseCanvas(stars[i].sprite.c);
    for (let i = 0; i < partSprites.length; i++) releaseCanvas(partSprites[i].c);
    if (moonSprite) releaseCanvas(moonSprite.c);
    layers = null;
    stars = [];
    partSprites = [];
    parts = [];
    moonSprite = null;
  }

  function buildScene() {
    releaseLayers();
    S = Math.min(W, H);
    M = Math.ceil(Math.max(W, H) * 0.05 + 16);
    PAR = S * 0.03;
    VPX = W * zone.vpx;
    H0 = H * zone.h0;
    F = W * zone.f;

    layers = { bg: newLayer(), city: newLayer(), fx: newLayer() };
    drawBackgroundLayer(layers.bg.getContext('2d'), mulberry32(SEED + zone.seed));
    drawCityLayer(layers.city.getContext('2d'), mulberry32(SEED + 1 + zone.seed));
    drawFxLayer(layers.fx.getContext('2d'), mulberry32(SEED + 2 + zone.seed));
    buildStars(mulberry32(SEED + 3));
    buildParticles(mulberry32(SEED + 4));
    buildMoon();
  }

  /* ---- Couche 1 : fond rouge, aplats, lames noires, trames ------------- */

  function drawBackgroundLayer(g, rnd) {
    const x0 = -M;
    const y0 = -M;
    const x1 = W + M;
    const y1 = H + M;

    // Aplat de base
    g.fillStyle = RED;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);

    // Aplats rouge foncé découpés en diagonale
    g.fillStyle = RED_DARK;
    poly(g, [x0, y0, W * 0.38, y0, W * 0.06, H * 0.64, x0, H * 0.72]);
    g.fill();
    poly(g, [W * 0.6, y0, W * 0.84, y0, W * 0.52, H * 0.62, W * 0.36, H * 0.62]);
    g.fill();
    poly(g, [x1, H * 0.08, x1, y1, W * 0.66, y1, W * 0.7, H * 0.74]);
    g.fill();

    // Trame noire, points grossissant vers le coin haut-droit
    let st = Math.max(6, S * 0.013);
    g.save();
    poly(g, [W * 0.46, y0, x1, y0, x1, H * 0.52, W * 0.8, H * 0.6]);
    g.clip();
    g.fillStyle = BLACK;
    g.globalAlpha = 0.26;
    halftone(g, W * 0.44, y0, x1, H * 0.62, st, st * 0.5, (x, y) =>
      clamp01(((x - W * 0.46) / (W * 0.54 + M)) * 0.6 + (1 - (y - y0) / (H * 0.62 - y0)) * 0.6 - 0.15)
    );
    g.restore();

    // Trame blanche discrète à gauche (dégradé vers le haut)
    st = Math.max(7, S * 0.016);
    g.save();
    poly(g, [x0, H * 0.18, W * 0.44, y0, W * 0.5, y0, x0, H * 0.62]);
    g.clip();
    g.fillStyle = WHITE;
    g.globalAlpha = 0.16;
    halftone(g, x0, y0, W * 0.5, H * 0.62, st, st * 0.45, (x, y) =>
      clamp01(1 - (y - y0) / (H * 0.66) - x / (W * 0.9) + 0.35)
    );
    g.restore();

    // Petit amas de trame noire dense sous la lame principale
    st = Math.max(5, S * 0.009);
    g.save();
    poly(g, [W * 0.1, H * 0.36, W * 0.34, H * 0.28, W * 0.3, H * 0.4, W * 0.06, H * 0.5]);
    g.clip();
    g.fillStyle = BLACK;
    g.globalAlpha = 0.35;
    halftone(g, W * 0.04, H * 0.26, W * 0.36, H * 0.52, st, st * 0.5, (x) => clamp01((x - W * 0.06) / (W * 0.28)));
    g.restore();

    // Lames noires tranchantes
    g.fillStyle = BLACK;
    wedge(g, x0, H * 0.44, x1, H * 0.03, S * 0.034, 0);
    wedge(g, W * 0.31, y0, W * 0.05, H * 0.6, S * 0.014, 0);
    wedge(g, x1, H * 0.3, W * 0.54, H * 0.56, S * 0.024, 0);
    wedge(g, W * 0.9, y0, W * 0.98, H * 0.22, 0, S * 0.012);

    // Fine entaille blanche
    g.fillStyle = WHITE;
    g.globalAlpha = 0.8;
    wedge(g, W * 0.64, y0, W * 0.41, H * 0.56, S * 0.005, 0);
    g.globalAlpha = 1;

    // Quelques confettis géométriques (triangles noirs/blancs)
    for (let i = 0; i < 9; i++) {
      const cx = rnd() * W;
      const cy = rnd() * H * 0.5;
      const r = S * (0.008 + rnd() * 0.014);
      const a = rnd() * TAU;
      g.fillStyle = rnd() < 0.5 ? BLACK : WHITE;
      g.globalAlpha = 0.5 + rnd() * 0.4;
      poly(g, [
        cx + Math.cos(a) * r, cy + Math.sin(a) * r,
        cx + Math.cos(a + 2.3) * r * 0.6, cy + Math.sin(a + 2.3) * r * 0.6,
        cx + Math.cos(a + 4.0) * r * 0.8, cy + Math.sin(a + 4.0) * r * 0.8,
      ]);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /* ---- Couche 2 : la ville (repère penché, perspective) ---------------- */

  /* Plan des rues (unités monde ≈ mètres ; la caméra regarde vers +Z, X vers la droite) :
     - l'avenue file vers le point de fuite : chaussée X ∈ [AV_L, AV_R], trottoirs jusqu'aux
       alignements de façades BL_L / BL_R ; le viaduc du métro surplombe le trottoir gauche ;
     - une seule rue transversale (le long de X) : trottoir proche Z ∈ [ZC0, ZC1], chaussée
       [ZC1, ZC2], trottoir lointain [ZC2, ZC3]. Sa profondeur suit la caméra de la zone pour que
       le carrefour reste dans le champ (vues plongeantes comprises) ;
     - un passage piéton zébré sur chacune des 4 branches, juste avant le carrefour ;
     - îlots : une rangée d'immeubles sur rue (rez-de-chaussée commerciaux face au trottoir),
       une 2e rangée en cœur d'îlot ; les immeubles d'angle s'arrêtent à la rue transversale. */
  const AV_L = -10;
  const AV_R = 10;
  const BL_L = -18;
  const BL_R = 15.5;
  const BACK_GAP = 31; // retrait de la 2e rangée (au-delà de la plus profonde des 1res)
  const VD_Y0 = 4.0; // sous-face du tablier du viaduc
  const VD_Y1 = 4.6; // dessus du tablier (niveau des rails)
  let ZC0 = 26;
  let ZC1 = 30;
  let ZC2 = 38;
  let ZC3 = 42;

  /* Gabarits par type : longueur sur rue, hauteur, profondeur dans l'îlot (min, max). */
  const BT = {
    mall: { len: [26, 36], h: [9, 13], d: [22, 30] }, // centre commercial
    dept: { len: [16, 22], h: [22, 34], d: [18, 26] }, // grand magasin
    konbini: { len: [9, 12], h: [4.2, 5], d: [12, 16] }, // supérette
    shops: { len: [12, 20], h: [6.5, 10], d: [10, 14] }, // petites boutiques
    parking: { len: [16, 24], h: [11, 17], d: [20, 28] }, // parking à étages
    office: { len: [14, 20], h: [40, 82], d: [14, 20] }, // tour de bureaux
    resi: { len: [10, 16], h: [14, 32], d: [10, 16] }, // habitation
    station: { len: [30, 38], h: [7, 9], d: [16, 22] }, // gare (toit à deux pans)
  };
  const FRONT_TYPES = ['mall', 'dept', 'konbini', 'shops', 'parking', 'office', 'resi'];
  const BACK_TYPES = ['office', 'resi', 'parking'];

  function drawCityLayer(g, rnd) {
    g.save();
    // Horizon penché autour du point de fuite
    g.translate(VPX, H0);
    g.rotate(zone.tilt);
    g.translate(-VPX, -H0);

    // Profondeur du carrefour : juste au-delà du bas du cadre pour cette caméra
    const zVis = (F * Math.max(zone.camH, 0.1)) / Math.max(1, H + M - H0);
    ZC0 = Math.round(Math.min(110, Math.max(26, zVis * 1.2 + 10)));
    ZC1 = ZC0 + 4;
    ZC2 = ZC1 + 8;
    ZC3 = ZC2 + 4;

    /* Sol : aplat rouge foncé + trame noire grossissant vers le bas */
    g.fillStyle = RED_DARK;
    g.globalAlpha = 0.94;
    g.fillRect(-5 * W, H0, 11 * W, 6 * H);
    g.globalAlpha = 0.22;
    g.fillStyle = BLACK;
    const st = Math.max(6, S * 0.014);
    halftone(g, -M - W * 0.1, H0 + st, W + M + W * 0.1, H + M + H * 0.1, st, st * 0.55, (x, y) =>
      clamp01(Math.pow((y - H0) / (H + M - H0), 1.5))
    );
    g.globalAlpha = 1;

    drawStreets(g);

    /* Ligne d'horizon */
    g.strokeStyle = BLACK;
    g.lineWidth = Math.max(1.5, S * 0.003);
    g.beginPath();
    g.moveTo(-5 * W, H0);
    g.lineTo(6 * W, H0);
    g.stroke();

    /* Immeubles : plan d'îlots, peints du plus caché au plus proche */
    const boxes = paintOrder(planCity(rnd));
    for (let i = 0; i < boxes.length; i++) drawBuilding(g, boxes[i]);

    /* Pylônes électriques + câbles caténaires (trottoir droit, hors du carrefour) */
    const pyl = [20, 46, 95, 190]
      .map((z) => ({ X: 12.6, Z: z > ZC0 - 3 && z < ZC3 + 3 ? ZC3 + 5 : z }))
      .sort((a, b) => a.Z - b.Z);
    const PH = 32;
    for (let i = pyl.length - 1; i >= 0; i--) drawPylon(g, pyl[i].X, pyl[i].Z, PH);
    drawPylonCables(g, pyl, PH);

    /* Viaduc du métro (au-dessus du trottoir gauche) */
    drawViaduct(g);

    /* Grands câbles tendus à travers le ciel (en coordonnées écran) */
    g.strokeStyle = BLACK;
    g.lineWidth = Math.max(1, S * 0.0018);
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const ya = H * (0.06 + i * 0.045);
      const yb = H * (0.0 + i * 0.07) - M * 0.5;
      const sag = H * (0.07 + i * 0.015);
      g.moveTo(-M * 2, ya);
      g.quadraticCurveTo(W * 0.45, (ya + yb) / 2 + sag * 2, W + M * 2, yb);
    }
    g.stroke();

    g.restore();
  }

  /** Chaussées, trottoirs, bordures, marquages et passages piétons. */
  function drawStreets(g) {
    const ZN = 4;
    const ZF = 900;
    const XF = 400;
    // Trottoirs (rouge vif, un cran plus clair que les cœurs d'îlots) — union en un seul fill
    g.fillStyle = RED;
    g.globalAlpha = 0.75;
    g.beginPath();
    flatQuad(g, 0, BL_L, BL_R, ZN, ZF);
    flatQuad(g, 0, -XF, XF, ZC0, ZC3);
    g.fill();
    // Asphalte
    g.fillStyle = BLACK;
    g.globalAlpha = 0.42;
    g.beginPath();
    flatQuad(g, 0, AV_L, AV_R, ZN, ZF);
    flatQuad(g, 0, -XF, XF, ZC1, ZC2);
    g.fill();

    // Bordures de trottoir : arêtes blanches, interrompues par l'autre rue
    const cw = 0.22;
    g.fillStyle = WHITE;
    g.globalAlpha = 0.7;
    g.beginPath();
    flatQuad(g, 0, AV_L - cw, AV_L, ZN, ZC1);
    flatQuad(g, 0, AV_L - cw, AV_L, ZC2, ZF);
    flatQuad(g, 0, AV_R, AV_R + cw, ZN, ZC1);
    flatQuad(g, 0, AV_R, AV_R + cw, ZC2, ZF);
    flatQuad(g, 0, -XF, AV_L, ZC1 - cw, ZC1);
    flatQuad(g, 0, AV_R, XF, ZC1 - cw, ZC1);
    flatQuad(g, 0, -XF, AV_L, ZC2, ZC2 + cw);
    flatQuad(g, 0, AV_R, XF, ZC2, ZC2 + cw);
    g.fill();

    // Marquages de l'avenue : ils s'arrêtent aux lignes d'arrêt, avant les passages piétons
    const zA = ZC0 - 2;
    const zB = ZC3 + 2;
    g.globalAlpha = 0.85;
    g.beginPath();
    for (let s = -1; s <= 1; s += 2) {
      // double ligne axiale + lignes de rive
      flatQuad(g, 0, s * 0.15 - (s < 0 ? 0.2 : 0), s * 0.15 + (s > 0 ? 0.2 : 0), ZN, zA);
      flatQuad(g, 0, s * 0.15 - (s < 0 ? 0.2 : 0), s * 0.15 + (s > 0 ? 0.2 : 0), zB, ZF);
      flatQuad(g, 0, s * 9.4 - 0.08, s * 9.4 + 0.08, ZN, zA);
      flatQuad(g, 0, s * 9.4 - 0.08, s * 9.4 + 0.08, zB, ZF);
      // tirets de voie
      for (let z = ZN; z < zA; z += 6) flatQuad(g, 0, s * 5 - 0.08, s * 5 + 0.08, z, Math.min(z + 3, zA));
      for (let z = zB; z < 220; z += 6) flatQuad(g, 0, s * 5 - 0.08, s * 5 + 0.08, z, z + 3);
    }
    // lignes d'arrêt (circulation à gauche : on aborde le carrefour par la voie de gauche)
    flatQuad(g, 0, AV_L + 0.4, -0.5, ZC0 - 1.5, ZC0 - 0.9);
    flatQuad(g, 0, 0.5, AV_R - 0.4, ZC3 + 0.9, ZC3 + 1.5);
    // rue transversale : axe en tirets + lignes d'arrêt, hors passages piétons
    const zm = (ZC1 + ZC2) / 2;
    for (let x = BL_L - 1.2; x > -XF; x -= 6) flatQuad(g, 0, Math.max(x - 3, -XF), x, zm - 0.1, zm + 0.1);
    for (let x = BL_R + 1.2; x < XF; x += 6) flatQuad(g, 0, x, Math.min(x + 3, XF), zm - 0.1, zm + 0.1);
    flatQuad(g, 0, BL_L - 1.6, BL_L - 1.0, zm + 0.3, ZC2 - 0.4);
    flatQuad(g, 0, BL_R + 1.0, BL_R + 1.6, ZC1 + 0.4, zm - 0.3);
    g.fill();

    // Passages piétons : un par branche du carrefour, bandes parallèles à la circulation
    g.globalAlpha = 0.9;
    g.beginPath();
    for (let x = AV_L + 0.5; x + 0.55 <= AV_R - 0.4; x += 1.1) {
      flatQuad(g, 0, x, x + 0.55, ZC0 + 0.4, ZC1 - 0.4); // branche proche de l'avenue
      flatQuad(g, 0, x, x + 0.55, ZC2 + 0.4, ZC3 - 0.4); // branche lointaine
    }
    for (let z = ZC1 + 0.5; z + 0.5 <= ZC2 - 0.4; z += 1.0) {
      flatQuad(g, 0, BL_L + 0.6, AV_L - 0.6, z, z + 0.5); // branche gauche de la transversale
      flatQuad(g, 0, AV_R + 0.6, BL_R - 0.6, z, z + 0.5); // branche droite
    }
    g.fill();
    g.globalAlpha = 1;
  }

  /** Découpe des îlots en parcelles typées (mélange propre à la graine de la zone). */
  function planCity(rnd) {
    const boxes = [];
    const span = (a) => a[0] + rnd() * (a[1] - a[0]);
    // Skyline lointaine, de part et d'autre de l'avenue (jamais sur la chaussée)
    for (let i = 0; i < 26; i++) {
      const wd = 6 + rnd() * 12;
      const off = wd / 2 + rnd() * 85;
      const cx = rnd() < 0.5 ? BL_L - off : BL_R + off;
      const za = 320 + rnd() * 120;
      boxes.push({
        t: 'far',
        xa: cx - wd / 2,
        xb: cx + wd / 2,
        za,
        zb: za + 8 + rnd() * 10,
        h: 12 + rnd() * 62,
        seed: Math.floor(rnd() * 1e9),
      });
    }
    // Mélange de la zone : poids tirés de la graine
    const wF = FRONT_TYPES.map(() => 0.15 + rnd() * rnd() * 1.6);
    const wB = BACK_TYPES.map(() => 0.3 + rnd());
    const pick = (types, w) => {
      let s = 0;
      for (let i = 0; i < w.length; i++) s += w[i];
      let x = rnd() * s;
      for (let i = 0; i < w.length; i++) {
        x -= w[i];
        if (x <= 0) return types[i];
      }
      return types[types.length - 1];
    };
    // Parcelles d'angle « signature » : gare près du viaduc, centre commercial garanti
    const farL = rnd() < 0.8 ? 'station' : 'mall';
    const farR = rnd() < 0.55 ? 'mall' : 'dept';
    const nearR = farL !== 'mall' && farR !== 'mall' ? 'mall' : rnd() < 0.6 ? 'konbini' : null;
    const nearL = rnd() < 0.6 ? 'konbini' : 'shops';

    function addLot(side, back, t, za, zb) {
      const T = BT[t];
      const d = span(T.d);
      const inner = side < 0 ? BL_L - (back ? BACK_GAP : 0) : BL_R + (back ? BACK_GAP : 0);
      boxes.push({
        t,
        side,
        back,
        xa: side < 0 ? inner - d : inner,
        xb: side < 0 ? inner : inner + d,
        za,
        zb,
        h: span(T.h) * (za > 140 ? 0.88 : 1),
        seed: Math.floor(rnd() * 1e9),
      });
    }
    function row(side, back, z0, z1, firstT, lastT) {
      if (lastT) {
        const L = Math.min(span(BT[lastT].len), z1 - z0);
        if (L >= 6) {
          addLot(side, back, lastT, z1 - L, z1); // l'immeuble d'angle s'arrête à la transversale
          z1 -= L;
        }
      }
      let z = z0;
      let t = firstT;
      while (z1 - z >= 4) {
        if (!t) t = back ? pick(BACK_TYPES, wB) : pick(FRONT_TYPES, wF);
        let len = span(BT[t].len);
        if (z1 - z - len < 6) {
          len = z1 - z; // dernière parcelle : jusqu'au bout de l'îlot
          if (len < BT[t].len[0] * 0.6) t = back ? 'resi' : 'shops';
        }
        addLot(side, back, t, z, z + len);
        z += len;
        t = null;
        if (z1 - z > 12 && rnd() < 0.22) z += 1.2 + rnd() * 1.4; // ruelle
      }
    }
    const zNear = 7 + rnd() * 3;
    row(-1, false, zNear, ZC0, null, nearL);
    row(1, false, zNear + rnd() * 2, ZC0, null, nearR);
    row(-1, false, ZC3, 290, farL, null);
    row(1, false, ZC3, 290, farR, null);
    row(-1, true, zNear + 2, ZC0, null, null);
    row(1, true, zNear + 2, ZC0, null, null);
    row(-1, true, ZC3, 230, null, null);
    row(1, true, ZC3, 230, null, null);
    return boxes;
  }

  /** a peut-il être peint avant b (a ne masque jamais b) ? Emprises au sol disjointes. */
  function behind(a, b) {
    if (a.za >= b.zb) return true;
    if (b.za >= a.zb) return false;
    if (a.xb <= b.xa) return zone.camX >= b.xa; // a à gauche, caméra du côté de b
    if (b.xb <= a.xa) return zone.camX <= b.xb;
    return false;
  }

  /** Ordre du peintre : tri topologique (repli sur la profondeur en cas de cycle). */
  function paintOrder(list) {
    const n = list.length;
    const indeg = new Int32Array(n);
    const adj = [];
    for (let i = 0; i < n; i++) adj.push([]);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (behind(list[i], list[j])) {
          adj[i].push(j);
          indeg[j]++;
        } else if (behind(list[j], list[i])) {
          adj[j].push(i);
          indeg[i]++;
        }
      }
    }
    const done = new Uint8Array(n);
    const out = [];
    while (out.length < n) {
      let best = -1;
      for (let k = 0; k < n; k++) {
        if (!done[k] && indeg[k] === 0 && (best < 0 || list[k].za > list[best].za)) best = k;
      }
      if (best < 0) {
        for (let k = 0; k < n; k++) if (!done[k] && (best < 0 || list[k].za > list[best].za)) best = k;
      }
      done[best] = 1;
      out.push(list[best]);
      for (let k = 0; k < adj[best].length; k++) indeg[adj[best][k]]--;
    }
    return out;
  }

  /* --- Façades : repère local (u le long de la façade, v hauteur, o saillie vers la rue) --- */

  function sideFace(b) {
    const atB = b.xb <= zone.camX;
    return { side: true, X: atB ? b.xb : b.xa, dir: atB ? 1 : -1, Z: 0, a: b.za, len: b.zb - b.za };
  }
  function frontFace(b) {
    return { side: false, X: 0, dir: -1, Z: b.za, a: b.xa, len: b.xb - b.xa };
  }
  /** Rectangle dans le plan de la façade, décalé de o vers la rue. */
  function fq(g, fc, u0, u1, v0, v1, o) {
    if (fc.side) sideQuad(g, fc.X + fc.dir * o, v0, v1, fc.a + u0, fc.a + u1);
    else frontQuad(g, fc.Z - o, fc.a + u0, fc.a + u1, v0, v1);
  }
  /** Point (u, v, o) de la façade : moveTo ou lineTo. */
  function fpt(g, fc, u, v, o, move) {
    const X = fc.side ? fc.X + fc.dir * o : fc.a + u;
    const Z = fc.side ? fc.a + u : fc.Z - o;
    if (move) g.moveTo(pX(X, Z), pY(v, Z));
    else g.lineTo(pX(X, Z), pY(v, Z));
  }
  /** Pan incliné (auvent) : bord haut (vA, oA) → bord bas (vB, oB), entre u0 et u1. */
  function fslant(g, fc, u0, u1, vA, oA, vB, oB) {
    fpt(g, fc, u0, vA, oA, true);
    fpt(g, fc, u1, vA, oA, false);
    fpt(g, fc, u1, vB, oB, false);
    fpt(g, fc, u0, vB, oB, false);
    g.closePath();
  }
  /** Dalle horizontale à la hauteur v, de la façade jusqu'à la saillie o. */
  function fslab(g, fc, u0, u1, v, o) {
    fslant(g, fc, u0, u1, v, 0, v, o);
  }
  /** Lame perpendiculaire à la façade (enseigne drapeau, poteau…). */
  function fblade(g, fc, u, v0, v1, o0, o1) {
    fpt(g, fc, u, v0, o0, true);
    fpt(g, fc, u, v0, o1, false);
    fpt(g, fc, u, v1, o1, false);
    fpt(g, fc, u, v1, o0, false);
    g.closePath();
  }
  /** Remplit une liste plate [u0, u1, v0, v1, …] de rectangles de façade en un seul fill. */
  function rects(g, fc, list, color, alpha, o = 0) {
    if (!list.length) return;
    g.fillStyle = color;
    g.globalAlpha = alpha;
    g.beginPath();
    for (let i = 0; i < list.length; i += 4) fq(g, fc, list[i], list[i + 1], list[i + 2], list[i + 3], o);
    g.fill();
    g.globalAlpha = 1;
  }
  /** Trame de demi-teinte blanche découpée sur un rectangle de façade (bornée en nombre de points). */
  function faceHalftone(g, fc, u0, u1, v0, v1, alpha) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let k = 0; k < 4; k++) {
      const u = k === 1 || k === 2 ? u1 : u0;
      const v = k < 2 ? v0 : v1;
      const X = fc.side ? fc.X : fc.a + u;
      const Z = fc.side ? fc.a + u : fc.Z;
      const x = pX(X, Z);
      const y = pY(v, Z);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    x0 = Math.max(x0, -M - W * 0.3);
    x1 = Math.min(x1, W + M + W * 0.3);
    y0 = Math.max(y0, -M - H * 0.3);
    y1 = Math.min(y1, H + M + H * 0.3);
    if (x1 - x0 < 8 || y1 - y0 < 8) return;
    const step = Math.max(5, S * 0.011, Math.sqrt(((x1 - x0) * (y1 - y0)) / 2500));
    g.save();
    g.beginPath();
    fq(g, fc, u0, u1, v0, v1, 0);
    g.clip();
    g.fillStyle = WHITE;
    g.globalAlpha = alpha;
    const yy = y1 - y0;
    halftone(g, x0, y0, x1, y1, step, step * 0.34, (x, y) => 0.3 + 0.7 * ((y - y0) / yy));
    g.restore();
  }

  /** Corps d'un bâtiment : faces visibles en aplat noir. */
  function boxFaces(g, xa, xb, za, zb, y0, y1) {
    g.fillStyle = BLACK;
    g.beginPath();
    frontQuad(g, za, xa, xb, y0, y1);
    g.fill();
    if (xb <= zone.camX || xa >= zone.camX) {
      g.beginPath();
      sideQuad(g, xb <= zone.camX ? xb : xa, y0, y1, za, zb);
      g.fill();
    }
    if (zone.camH > y1) {
      g.beginPath();
      flatQuad(g, y1, xa, xb, za, zb);
      g.fill();
    }
  }

  /** Un bâtiment typé : silhouette noire, puis détails blancs et rouges par type. */
  function drawBuilding(g, b) {
    // Hors cadre (vues plongeantes, côtés lointains) : rien à dessiner
    if (pY(b.h + 15, b.za) > H + M + W * 0.3) return;
    const mx = W * 0.3 + Math.abs(pY(b.h, b.zb) - H0) * 0.25 + M;
    if (b.xb <= zone.camX && pX(b.xb, b.zb) < -mx) return;
    if (b.xa >= zone.camX && pX(b.xa, b.zb) > W + mx) return;
    if (b.t === 'far') {
      drawFarBuilding(g, b);
      return;
    }
    const r = mulberry32(b.seed);
    const P = { a: r(), b: r(), c: r() };
    const above = zone.camH > b.h;
    const fs = b.xb <= zone.camX || b.xa >= zone.camX ? sideFace(b) : null;
    const ff = frontFace(b);
    const street = fs || ff;
    const px = F / b.za; // pixels par mètre au nez du bâtiment
    // Équipements de toit : avant le corps quand on est plus bas que le toit (le corps cache leur pied)
    if (!above) roofItems(g, b, r, street, px);
    if (b.t === 'station') stationBody(g, b, fs);
    else boxFaces(g, b.xa, b.xb, b.za, b.zb, 0, b.h);
    if (above) roofItems(g, b, r, street, px);
    if (px < 0.35) return;
    // Façade sur l'avenue (1re rangée) et pignon avant (sur rue s'il borde la transversale)
    if (fs) paintFace(g, b, fs, px, 0, !b.back, P);
    paintFace(g, b, ff, px, 1, b.za === ZC3, P);

    // Arêtes fines et claires (définition « roman graphique »)
    if (b.za < 140) {
      g.strokeStyle = WHITE;
      g.globalAlpha = 0.35;
      g.lineWidth = 1;
      g.beginPath();
      if (fs) {
        g.moveTo(pX(fs.X, b.za), pY(0, b.za));
        g.lineTo(pX(fs.X, b.za), pY(b.h, b.za));
        if (above) g.lineTo(pX(fs.X, b.zb), pY(b.h, b.zb));
      }
      if (above) {
        g.moveTo(pX(b.xa, b.za), pY(b.h, b.za));
        g.lineTo(pX(b.xb, b.za), pY(b.h, b.za));
      }
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  function paintFace(g, b, fc, px, salt, gf, P) {
    switch (b.t) {
      case 'mall':
        paintMall(g, b, fc, px, salt, gf, P);
        break;
      case 'dept':
        paintDept(g, b, fc, px, salt, gf, P);
        break;
      case 'konbini':
        paintKonbini(g, b, fc, px, salt, gf);
        break;
      case 'shops':
        paintShops(g, b, fc, px, salt, gf);
        break;
      case 'parking':
        paintParking(g, b, fc, px, salt, gf);
        break;
      case 'office':
        paintOffice(g, b, fc, px, salt, gf);
        break;
      case 'station':
        paintStation(g, b, fc, px, P);
        break;
      default:
        paintResi(g, b, fc, px, salt, gf, P);
    }
  }

  /** Centre commercial : bandes vitrées, bandeau rouge, grande vitrine, auvent d'entrée. */
  function paintMall(g, b, fc, px, salt, gf, P) {
    const L = fc.len;
    const h = b.h;
    if (px >= 2) faceHalftone(g, fc, 0, L, 4.8, h - 0.3, 0.22);
    const white = [];
    const red = [];
    let k = P.a < 0.5 ? 0 : 1;
    for (let v = 5.3; v + 1.5 < h - 0.6; v += 2.8, k++) (k % 2 ? red : white).push(0.8, L - 0.8, v, v + 1.5);
    rects(g, fc, white, WHITE, 0.6);
    rects(g, fc, red, RED, 1);
    if (px >= 1.5) {
      const fins = [];
      for (let u = 0.8; u <= L - 0.8; u += 3.3) fins.push(u - 0.15, u + 0.15, 5.1, h - 0.6);
      rects(g, fc, fins, BLACK, 1);
    }
    rects(g, fc, [0, L, 3.9, 4.7], RED, 1); // bandeau
    if (!gf) return;
    rects(g, fc, [0.8, L - 0.8, 0.3, 3.6], WHITE, 0.88); // vitrine continue
    const c = L * (0.3 + P.c * 0.4);
    const mull = [];
    if (px >= 2) for (let u = 0.8; u <= L - 0.8; u += 2.2) mull.push(u - 0.08, u + 0.08, 0.3, 3.6);
    mull.push(c - 2.2, c + 2.2, 0.3, 2.7); // portes
    rects(g, fc, mull, BLACK, 1);
    rects(g, fc, [c - 0.75, c - 0.6, 0.3, 2.5, c + 0.6, c + 0.75, 0.3, 2.5], WHITE, 0.9);
    // auvent d'entrée : dalle, chant blanc, deux poteaux
    g.fillStyle = BLACK;
    g.beginPath();
    fslab(g, fc, c - 4.5, c + 4.5, 4.25, 3.2);
    fq(g, fc, c - 4.3, c - 4.0, 0, 3.85, 3.0);
    fq(g, fc, c + 4.0, c + 4.3, 0, 3.85, 3.0);
    g.fill();
    rects(g, fc, [c - 4.5, c + 4.5, 3.85, 4.25], WHITE, 0.95, 3.2);
  }

  /** Grand magasin : bandeaux d'étages, vitrines d'exposition, enseigne drapeau lumineuse. */
  function paintDept(g, b, fc, px, salt, gf, P) {
    const L = fc.len;
    const h = b.h;
    const bands = [];
    for (let v = 5.2; v + 2.8 < h - 3.2; v += 4.4) bands.push(0.8, L - 0.8, v + 1.2, v + 2.8);
    rects(g, fc, bands, WHITE, 0.5);
    if (px >= 1.5) {
      const piers = [];
      for (let u = 0.8; u < L - 0.5; u += 3.2) piers.push(u - 0.25, u + 0.25, 5.2, h - 3.2);
      rects(g, fc, piers, BLACK, 1);
    }
    rects(g, fc, [0, L, h - 3.0, h - 2.1], RED, 1);
    if (!gf) return;
    const disp = [];
    for (let u = 0.8; u + 3.2 <= L - 0.8; u += 4.0) disp.push(u, u + 3.2, 0.5, 3.6);
    rects(g, fc, disp, WHITE, 0.92);
    rects(g, fc, [0, L, 3.9, 4.5], RED, 1);
    const c = L * 0.5;
    g.fillStyle = RED;
    g.beginPath();
    fslant(g, fc, c - 3, c + 3, 4.6, 0, 3.9, 1.6);
    g.fill();
    // Enseigne verticale sans lettres : lame rouge, blocs blancs abstraits, filet néon
    if (px < 0.8) return;
    const ub = P.a < 0.5 ? 1.4 : L - 1.4;
    const s0 = 6;
    const s1 = Math.min(h - 3.5, 22);
    if (s1 - s0 < 4) return;
    g.fillStyle = BLACK;
    g.beginPath();
    fblade(g, fc, ub, s0 - 0.35, s1 + 0.35, 0.3, 2.3);
    g.fill();
    g.fillStyle = RED;
    g.beginPath();
    fblade(g, fc, ub, s0, s1, 0.55, 2.05);
    g.fill();
    g.fillStyle = WHITE;
    g.beginPath();
    let i = 0;
    for (let v = s0 + 0.4; v + 1.1 < s1; v += 1.7, i++) {
      if (hash01(b.seed, i, 5) < 0.55) fblade(g, fc, ub, v, v + 1.1, 0.85, 1.75);
      else {
        fpt(g, fc, ub, v, 1.3, true);
        fpt(g, fc, ub, v + 0.55, 1.85, false);
        fpt(g, fc, ub, v + 1.1, 1.3, false);
        fpt(g, fc, ub, v + 0.55, 0.75, false);
        g.closePath();
      }
    }
    g.fill();
    g.strokeStyle = WHITE;
    g.globalAlpha = 0.9;
    g.lineWidth = Math.max(0.8, Math.min(2, px * 0.06));
    g.beginPath();
    fblade(g, fc, ub, s0 - 0.15, s1 + 0.15, 0.42, 2.18);
    g.stroke();
    g.globalAlpha = 1;
  }

  /** Supérette : vitrine très éclairée, bandeau rouge, halo sur le trottoir, panneau sur poteau. */
  function paintKonbini(g, b, fc, px, salt, gf) {
    const L = fc.len;
    if (!gf) {
      rects(g, fc, [L * 0.2, L * 0.45, 1.2, 2.4, L * 0.6, L * 0.85, 1.2, 2.4], WHITE, 0.5);
      return;
    }
    g.fillStyle = WHITE;
    g.globalAlpha = 0.16;
    g.beginPath();
    fpt(g, fc, 0, 0.02, 0, true);
    fpt(g, fc, L, 0.02, 0, false);
    fpt(g, fc, L - 0.6, 0.02, 3.2, false);
    fpt(g, fc, 0.6, 0.02, 3.2, false);
    g.closePath();
    g.fill();
    rects(g, fc, [0.5, L - 0.5, 0.25, 2.9], WHITE, 0.97);
    const d = L * 0.68;
    const m = [d, d + 0.14, 0.25, 2.5, d + 1.8, d + 1.94, 0.25, 2.5, d, d + 1.94, 2.4, 2.52];
    if (px >= 2) for (let u = 2.0; u < L - 0.6; u += 1.8) if (u < d - 0.3 || u > d + 2.2) m.push(u - 0.06, u + 0.06, 0.25, 2.9);
    rects(g, fc, m, BLACK, 1);
    rects(g, fc, [0, L, 3.0, 3.95], RED, 1);
    rects(g, fc, [0, L, 3.18, 3.32], WHITE, 0.95);
    // panneau lumineux sur poteau, au coin
    const up = L - 0.4;
    g.fillStyle = BLACK;
    g.beginPath();
    fblade(g, fc, up, 0, 4.4, 1.5, 1.68);
    g.fill();
    g.fillStyle = WHITE;
    g.beginPath();
    fblade(g, fc, up, 3.3, 4.8, 0.9, 2.3);
    g.fill();
    g.fillStyle = RED;
    g.beginPath();
    fblade(g, fc, up, 3.85, 4.25, 0.9, 2.3);
    g.fill();
  }

  /** Une boutique : vitrine, store rayé incliné, lambrequin, petit néon vertical. */
  function shopUnit(g, fc, u0, u1, px, seed, i, hMax) {
    const k = hash01(seed, i, 3);
    rects(g, fc, [u0 + 0.35, u1 - 0.35, 0.35, 2.55], k < 0.25 ? RED : WHITE, k < 0.25 ? 0.95 : 0.8);
    const a0 = u0 + 0.15;
    const a1 = u1 - 0.15;
    const base = k < 0.5 ? WHITE : RED;
    g.fillStyle = base;
    g.beginPath();
    fslant(g, fc, a0, a1, 3.1, 0, 2.5, 1.5);
    g.fill();
    if (px >= 3) {
      g.fillStyle = base === WHITE ? RED : WHITE;
      g.beginPath();
      for (let u = a0 + 0.3; u < a1 - 0.1; u += 0.9) fslant(g, fc, u, Math.min(u + 0.45, a1), 3.1, 0, 2.5, 1.5);
      g.fill();
    }
    rects(g, fc, [a0, a1, 2.2, 2.5], BLACK, 1, 1.5);
    if (hash01(seed, i, 7) < 0.45 && hMax > 6 && px >= 1.5) {
      const top = Math.min(hMax - 0.4, 7);
      g.fillStyle = BLACK;
      g.beginPath();
      fblade(g, fc, u0 + 0.4, 3.4, top, 0.2, 1.1);
      g.fill();
      g.fillStyle = hash01(seed, i, 8) < 0.5 ? WHITE : RED;
      g.beginPath();
      fblade(g, fc, u0 + 0.4, 3.6, top - 0.2, 0.38, 0.92);
      g.fill();
    }
  }

  /** Rangée de petites boutiques : un store par boutique, logements à l'étage. */
  function paintShops(g, b, fc, px, salt, gf) {
    const L = fc.len;
    const n = Math.max(1, Math.round(L / 5.2));
    const w = L / n;
    const wins = [];
    const reds = [];
    let row = 0;
    for (let v = 3.9; v + 2 < b.h - 0.4; v += 2.9, row++) {
      for (let i = 0; i < n; i++) {
        const k = hash01(b.seed + salt, row, i);
        if (k < 0.75) (k < 0.2 ? reds : wins).push(i * w + w * 0.25, i * w + w * 0.75, v + 0.5, v + 1.8);
      }
    }
    rects(g, fc, wins, WHITE, 0.8);
    rects(g, fc, reds, RED, 1);
    if (!gf) return;
    for (let i = 0; i < n; i++) shopUnit(g, fc, i * w, (i + 1) * w, px, b.seed + salt * 31, i, b.h);
  }

  /** Parking à étages : dalles blanches, poteaux rouges, ouvertures noires, feux arrière. */
  function paintParking(g, b, fc, px, salt, gf) {
    const L = fc.len;
    const fh = 3.0;
    const slabs = [];
    const cols = [];
    const tails = [];
    let lvl = 0;
    for (let v = fh; v < b.h - 1.2; v += fh, lvl++) {
      slabs.push(0, L, v - 0.25, v + 0.45);
      if (px >= 2) {
        for (let u = 1.5; u < L - 1.5; u += 2.6) {
          if (hash01(b.seed + salt, lvl, Math.floor(u)) < 0.35) tails.push(u - 0.6, u - 0.35, v + 0.9, v + 1.15, u + 0.35, u + 0.6, v + 0.9, v + 1.15);
        }
      }
    }
    slabs.push(0, L, b.h - 0.9, b.h);
    for (let u = 3; u < L - 1; u += 6) cols.push(u - 0.2, u + 0.2, 0, b.h - 0.9);
    rects(g, fc, cols, RED, 0.9);
    rects(g, fc, slabs, WHITE, 0.78);
    rects(g, fc, tails, RED, 1);
    if (gf && px >= 1.5) {
      // entrée : barrière à bandes rouges et blanches
      const c = L * 0.25;
      rects(g, fc, [c, c + 3.2, 1.0, 1.18], WHITE, 0.95);
      rects(g, fc, [c + 0.4, c + 0.9, 1.0, 1.18, c + 1.4, c + 1.9, 1.0, 1.18, c + 2.4, c + 2.9, 1.0, 1.18], RED, 1);
    }
  }

  /** Tour de bureaux : mur-rideau en grille régulière, couronne rouge, hall vitré. */
  function paintOffice(g, b, fc, px, salt, gf) {
    const L = fc.len;
    const top = b.h - 2.4;
    const v0 = 4.2;
    if (px < 1.2) {
      const strips = [];
      for (let u = 1.2; u < L - 1.2; u += 2.4) strips.push(u, u + 0.9, v0, top);
      rects(g, fc, strips, WHITE, 0.22);
      return;
    }
    rects(g, fc, [0.6, L - 0.6, v0, top], WHITE, 0.13);
    const fh = 3.6;
    const cw = 2.2;
    const nc = Math.max(1, Math.floor((L - 1.2) / cw));
    const u0 = (L - nc * cw) / 2;
    const lit = [];
    const red = [];
    const mull = [];
    let row = 0;
    for (let v = v0; v + fh <= top + 0.01; v += fh, row++) {
      mull.push(0.6, L - 0.6, v + fh - 0.9, v + fh);
      for (let c = 0; c < nc; c++) {
        const k = hash01(b.seed + salt, row, c);
        if (k < 0.3) (k < 0.045 ? red : lit).push(u0 + c * cw + 0.25, u0 + (c + 1) * cw - 0.25, v + 0.35, v + fh - 1.05);
      }
    }
    if (px >= 2) for (let c = 0; c <= nc; c++) mull.push(u0 + c * cw - 0.12, u0 + c * cw + 0.12, v0, top);
    rects(g, fc, mull, BLACK, 1);
    rects(g, fc, lit, WHITE, 0.85);
    rects(g, fc, red, RED, 1);
    rects(g, fc, [0, L, b.h - 2.0, b.h - 1.5], RED, 1);
    if (!gf) return;
    rects(g, fc, [1, L - 1, 0.4, 3.2], WHITE, 0.7);
    if (px >= 2) {
      const m = [];
      for (let u = 1; u <= L - 1; u += 1.8) m.push(u - 0.07, u + 0.07, 0.4, 3.2);
      rects(g, fc, m, BLACK, 1);
    }
    g.fillStyle = BLACK;
    g.beginPath();
    fslab(g, fc, L * 0.3, L * 0.7, 3.6, 1.8);
    g.fill();
    rects(g, fc, [L * 0.3, L * 0.7, 3.4, 3.6], WHITE, 0.9, 1.8);
  }

  /** Immeuble d'habitation : petites fenêtres irrégulières, balcons filants, porche. */
  function paintResi(g, b, fc, px, salt, gf, P) {
    const L = fc.len;
    const fh = 3.0;
    const v0 = 3.4;
    const wins = [];
    const reds = [];
    let row = 0;
    for (let v = v0; v + fh <= b.h - 0.6; v += fh, row++) {
      const n = 2 + Math.floor(hash01(b.seed + salt, row, 99) * 3);
      for (let i = 0; i < n; i++) {
        const k = hash01(b.seed + salt, row, i);
        const w = 0.7 + hash01(b.seed, row + 50, i + salt) * 1.3;
        const c = ((i + 0.5) / n) * L + (k - 0.5);
        const ua = Math.max(0.4, c - w / 2);
        const ub = Math.min(L - 0.4, c + w / 2);
        if (ub - ua < 0.4 || k >= 0.5) continue;
        const hw = 1.0 + hash01(b.seed + 7, row, i) * 0.7;
        (k < 0.12 ? reds : wins).push(ua, ub, v + 0.5, v + 0.5 + hw);
      }
    }
    rects(g, fc, wins, WHITE, 0.85);
    rects(g, fc, reds, RED, 1);
    if (P.b < 0.75 && px >= 1.5) {
      const rail = [];
      const line = [];
      for (let v = v0; v + fh <= b.h - 0.6; v += fh) {
        rail.push(0.5, L - 0.5, v, v + 1.05);
        line.push(0.5, L - 0.5, v + 1.05, v + 1.17);
      }
      rects(g, fc, rail, BLACK, 1, 1.1);
      rects(g, fc, line, WHITE, 0.8, 1.1);
    }
    if (!gf) return;
    if (P.c < 0.45 && L >= 8) {
      shopUnit(g, fc, 0.5, L * 0.55, px, b.seed + salt, 0, 3.2);
      rects(g, fc, [L * 0.7, L * 0.7 + 1.5, 0.2, 2.4], WHITE, 0.75);
    } else {
      rects(g, fc, [L * 0.3, L * 0.3 + 1.6, 0.2, 2.4], WHITE, 0.75);
      g.fillStyle = BLACK;
      g.beginPath();
      fslab(g, fc, L * 0.3 - 0.6, L * 0.3 + 2.2, 2.8, 1.2);
      g.fill();
    }
  }

  /** Gare : pignon, toit à deux pans (faîtage le long de la rue), passerelle vers le viaduc. */
  function stationBody(g, b, fs) {
    const xr = (b.xa + b.xb) / 2;
    const yr = b.h + 4.5;
    g.fillStyle = BLACK;
    g.beginPath();
    g.moveTo(pX(b.xa, b.za), pY(0, b.za));
    g.lineTo(pX(b.xb, b.za), pY(0, b.za));
    g.lineTo(pX(b.xb, b.za), pY(b.h, b.za));
    g.lineTo(pX(xr, b.za), pY(yr, b.za));
    g.lineTo(pX(b.xa, b.za), pY(b.h, b.za));
    g.closePath();
    g.fill();
    if (fs) {
      g.beginPath();
      sideQuad(g, fs.X, 0, b.h, b.za, b.zb);
      g.fill();
    }
    const xi = b.side < 0 ? b.xb : b.xa; // égout côté rue
    const xo = b.side < 0 ? b.xa : b.xb;
    const slope = (xe) => {
      g.beginPath();
      g.moveTo(pX(xe, b.za), pY(b.h, b.za));
      g.lineTo(pX(xe, b.zb), pY(b.h, b.zb));
      g.lineTo(pX(xr, b.zb), pY(yr, b.zb));
      g.lineTo(pX(xr, b.za), pY(yr, b.za));
      g.closePath();
      g.fill();
    };
    slope(xo);
    slope(xi);
    // Versant côté rue tourné vers la caméra : joints de couverture blancs
    const nx = b.side < 0 ? 4.5 : -4.5;
    const ny = Math.abs(xi - xr);
    if (nx * (zone.camX - xi) + ny * (zone.camH - b.h) > 0 && F / b.za > 1.5) {
      g.strokeStyle = WHITE;
      g.globalAlpha = 0.3;
      g.lineWidth = 1;
      g.beginPath();
      for (let z = b.za + 1.5; z < b.zb - 0.5; z += 2.5) {
        g.moveTo(pX(xi, z), pY(b.h, z));
        g.lineTo(pX(xr, z), pY(yr, z));
      }
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  function paintStation(g, b, fc, px, P) {
    if (!fc.side) {
      // Pignon : horloge sans chiffres + bandeau de fenêtres hautes
      const cx = (b.xa + b.xb) / 2;
      const cy = b.h + 1.7;
      const rr = 1.2;
      rects(g, fc, [1.2, fc.len - 1.2, b.h - 2.6, b.h - 1.4], WHITE, 0.55);
      g.fillStyle = WHITE;
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const x = pX(cx + Math.cos(a) * rr, b.za);
        const y = pY(cy + Math.sin(a) * rr, b.za);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = BLACK;
      g.lineWidth = Math.max(1, px * 0.12);
      g.beginPath();
      g.moveTo(pX(cx, b.za), pY(cy, b.za));
      g.lineTo(pX(cx, b.za), pY(cy + rr * 0.8, b.za));
      g.moveTo(pX(cx, b.za), pY(cy, b.za));
      g.lineTo(pX(cx + rr * 0.55, b.za), pY(cy - rr * 0.3, b.za));
      g.stroke();
      return;
    }
    const L = fc.len;
    const c = L * (0.35 + P.c * 0.3);
    const hw = 4.5;
    rects(g, fc, [c - hw, c + hw, 0.3, b.h - 1.0], WHITE, 0.82); // hall vitré
    const m = [];
    if (px >= 1.5) {
      for (let u = c - hw; u <= c + hw + 0.01; u += 1.5) m.push(u - 0.07, u + 0.07, 0.3, b.h - 1.0);
      for (let v = 2.8; v < b.h - 1.2; v += 2.4) m.push(c - hw, c + hw, v - 0.07, v + 0.07);
    }
    rects(g, fc, m, BLACK, 1);
    const hi = [];
    for (let u = 1; u + 1.2 < L - 1; u += 2.4) if (u + 1.2 < c - hw - 0.3 || u > c + hw + 0.3) hi.push(u, u + 1.2, b.h - 3.0, b.h - 1.6);
    rects(g, fc, hi, WHITE, 0.5);
    // marquise le long de la façade
    g.fillStyle = BLACK;
    g.beginPath();
    fslab(g, fc, 1, L - 1, 3.4, 2.6);
    g.fill();
    rects(g, fc, [1, L - 1, 3.1, 3.4], WHITE, 0.9, 2.6);
    // passerelle vers le quai du viaduc (gare côté viaduc uniquement)
    if (b.side < 0 && b.xb <= zone.camX) {
      const z0 = b.za + c - 2;
      const z1 = b.za + c + 2;
      const xA = b.xb;
      const xB = -16;
      const y0 = VD_Y0;
      const y1 = 7.2;
      g.fillStyle = BLACK;
      g.beginPath();
      frontQuad(g, z0, xA, xB, y0, y1);
      g.fill();
      g.beginPath();
      sideQuad(g, xB, y0, y1, z0, z1);
      g.fill();
      g.beginPath();
      flatQuad(g, zone.camH > y1 ? y1 : y0, xA, xB, z0, z1);
      g.fill();
      g.fillStyle = WHITE;
      g.globalAlpha = 0.7;
      g.beginPath();
      frontQuad(g, z0, xA + 0.2, xB - 0.2, 5.4, 6.4);
      sideQuad(g, xB, 5.4, 6.4, z0 + 0.3, z1 - 0.3);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  /** Équipements de toit selon le type (cadre publicitaire, local technique, château d'eau…). */
  function roofItems(g, b, r, fc, px) {
    const t = b.t;
    const cx = (b.xa + b.xb) / 2;
    const zm = (b.za + b.zb) / 2;
    if (t === 'mall') {
      billboard(g, b, fc, r);
      if (r() < 0.7) boxFaces(g, cx - 3, cx + 2, zm, zm + 4, b.h, b.h + 2);
    } else if (t === 'office') {
      const tw = (b.xb - b.xa) * 0.5;
      const z0 = b.za + (b.zb - b.za) * 0.3;
      const z1 = z0 + (b.zb - b.za) * 0.4;
      boxFaces(g, cx - tw / 2, cx + tw / 2, z0, z1, b.h, b.h + 3.5);
      const ax = cx + tw * 0.25;
      const az = (z0 + z1) / 2;
      const ah = b.h + 3.5 + 6 + r() * 8;
      g.strokeStyle = BLACK;
      g.lineWidth = Math.max(0.8, (F * 0.25) / az);
      g.beginPath();
      g.moveTo(pX(ax, az), pY(b.h + 3.5, az));
      g.lineTo(pX(ax, az), pY(ah, az));
      g.stroke();
      g.fillStyle = RED;
      g.beginPath();
      frontQuad(g, az, ax - 0.4, ax + 0.4, ah - 1, ah + 0.2);
      g.fill();
    } else if (t === 'resi' || t === 'parking') {
      if (r() < 0.4) waterTower(g, b.xa + (b.xb - b.xa) * (0.25 + r() * 0.5), b.za + 1 + r() * 3, b.h);
      else if (t === 'resi') boxFaces(g, cx - 1.5, cx + 1.5, zm - 1.5, zm + 1.5, b.h, b.h + 2.6);
      if (t === 'parking') {
        // lampadaires du dernier niveau
        g.strokeStyle = BLACK;
        g.lineWidth = Math.max(0.8, (F * 0.15) / b.za);
        g.beginPath();
        for (let u = 4; u < fc.len - 2; u += 8) {
          fpt(g, fc, u, b.h, -1, true);
          fpt(g, fc, u, b.h + 4, -1, false);
        }
        g.stroke();
        g.fillStyle = WHITE;
        g.beginPath();
        for (let u = 4; u < fc.len - 2; u += 8) fq(g, fc, u - 0.4, u + 0.4, b.h + 3.7, b.h + 4.1, -1);
        g.fill();
      }
    } else if (t === 'dept') {
      boxFaces(g, cx - 4, cx + 4, b.za + 3, b.za + 9, b.h, b.h + 3);
    } else if (t === 'konbini' || t === 'shops') {
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const x = b.xa + 1 + r() * (b.xb - b.xa - 3);
        const z = b.za + 1 + r() * Math.max(0.5, b.zb - b.za - 3);
        boxFaces(g, x, x + 1.4, z, z + 1.2, b.h, b.h + 1.1);
      }
    }
  }

  /** Cadre publicitaire sur le toit, parallèle à la façade : aplat blanc ou rouge, formes abstraites. */
  function billboard(g, b, fc, r) {
    const L = fc.len;
    const bw = Math.min(L * 0.6, 9 + r() * 6);
    const bh = 4.5 + r() * 2.5;
    const u0 = (L - bw) * (0.15 + r() * 0.7);
    const u1 = u0 + bw;
    const o = -(1.5 + r());
    const v0 = b.h + 1.6;
    const v1 = v0 + bh;
    const red = r() < 0.5;
    const cu = u0 + bw * (0.25 + r() * 0.15);
    const tri = r() < 0.5;
    g.fillStyle = BLACK;
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const u = u0 + 0.6 + ((bw - 1.2) * i) / 2;
      fq(g, fc, u - 0.18, u + 0.18, b.h, v0, o);
    }
    fq(g, fc, u0 - 0.3, u1 + 0.3, v0 - 0.35, v1 + 0.35, o);
    g.fill();
    g.fillStyle = red ? RED : WHITE;
    g.beginPath();
    fq(g, fc, u0, u1, v0, v1, o);
    g.fill();
    // disque (couleur opposée) + triangle noir ou bandes obliques
    const rad = bh * 0.32;
    const cv = v0 + bh * 0.5;
    g.fillStyle = red ? WHITE : RED;
    g.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      fpt(g, fc, cu + Math.cos(a) * rad, cv + Math.sin(a) * rad, o, i === 0);
    }
    g.closePath();
    g.fill();
    g.fillStyle = BLACK;
    g.beginPath();
    if (tri) {
      fpt(g, fc, u0 + bw * 0.55, v0, o, true);
      fpt(g, fc, u1, v0, o, false);
      fpt(g, fc, u1, v1, o, false);
      g.closePath();
    } else {
      for (let i = 0; i < 3; i++) {
        const ua = u0 + bw * (0.55 + i * 0.13);
        fpt(g, fc, ua, v0, o, true);
        fpt(g, fc, ua + bw * 0.06, v0, o, false);
        fpt(g, fc, Math.min(u1, ua + bw * 0.06 + bh * 0.5), v1, o, false);
        fpt(g, fc, Math.min(u1, ua + bh * 0.5), v1, o, false);
        g.closePath();
      }
    }
    g.fill();
  }

  /** Château d'eau : pieds en treillis, cuve, toit pointu (plan face caméra). */
  function waterTower(g, cx, zz, y) {
    g.strokeStyle = BLACK;
    g.lineWidth = Math.max(0.8, (F * 0.18) / zz);
    g.beginPath();
    g.moveTo(pX(cx - 1.3, zz), pY(y, zz));
    g.lineTo(pX(cx - 1.0, zz), pY(y + 3, zz));
    g.moveTo(pX(cx + 1.3, zz), pY(y, zz));
    g.lineTo(pX(cx + 1.0, zz), pY(y + 3, zz));
    g.moveTo(pX(cx - 1.2, zz), pY(y + 0.4, zz));
    g.lineTo(pX(cx + 1.05, zz), pY(y + 2.8, zz));
    g.moveTo(pX(cx + 1.2, zz), pY(y + 0.4, zz));
    g.lineTo(pX(cx - 1.05, zz), pY(y + 2.8, zz));
    g.stroke();
    g.fillStyle = BLACK;
    g.beginPath();
    g.moveTo(pX(cx - 1.4, zz), pY(y + 3, zz));
    g.lineTo(pX(cx + 1.4, zz), pY(y + 3, zz));
    g.lineTo(pX(cx + 1.4, zz), pY(y + 5.6, zz));
    g.lineTo(pX(cx, zz), pY(y + 7, zz));
    g.lineTo(pX(cx - 1.4, zz), pY(y + 5.6, zz));
    g.closePath();
    g.fill();
    g.fillStyle = WHITE;
    g.globalAlpha = 0.6;
    g.beginPath();
    frontQuad(g, zz - 0.01, cx - 1.4, cx + 1.4, y + 4.1, y + 4.3);
    g.fill();
    g.globalAlpha = 1;
  }

  /** Immeuble lointain de la skyline : silhouette + fenêtres éparses. */
  function drawFarBuilding(g, b) {
    const r = mulberry32(b.seed);
    const sideX = b.xb <= zone.camX ? b.xb : b.xa >= zone.camX ? b.xa : null;
    boxFaces(g, b.xa, b.xb, b.za, b.zb, 0, b.h);
    // Équipements de toit anguleux (mât, réservoir à toit pointu)
    if (r() < 0.35) {
      const cx = b.xa + (b.xb - b.xa) * (0.25 + r() * 0.5);
      const zz = b.za + 0.5;
      const mh = 4 + r() * 6;
      g.strokeStyle = BLACK;
      g.lineWidth = Math.max(0.8, (F * 0.22) / zz);
      g.beginPath();
      g.moveTo(pX(cx, zz), pY(b.h, zz));
      g.lineTo(pX(cx, zz), pY(b.h + mh, zz));
      g.stroke();
      const tx = cx + (r() < 0.5 ? -2.5 : 1.2);
      g.beginPath();
      g.moveTo(pX(tx, zz), pY(b.h, zz));
      g.lineTo(pX(tx + 1.6, zz), pY(b.h, zz));
      g.lineTo(pX(tx + 1.6, zz), pY(b.h + 2, zz));
      g.lineTo(pX(tx + 0.8, zz), pY(b.h + 3, zz));
      g.lineTo(pX(tx, zz), pY(b.h + 2, zz));
      g.closePath();
      g.fill();
    }
    // Fenêtres (l'aléatoire est consommé identiquement quelle que soit la taille)
    const showSide = sideX !== null && (F * 1.3) / b.zb >= 1.2;
    const showFront = (F * 1.3) / b.za >= 1.2;
    const white = [];
    const red = [];
    for (let y = 2.5; y < b.h - 2; y += 3.2) {
      if (sideX !== null) {
        for (let z = b.za + 1; z < b.zb - 1.5; z += 2.6) {
          const v = r();
          if (showSide && v < 0.27) (v < 0.16 ? white : red).push(0, sideX, y, z);
        }
      }
      for (let x = b.xa + 1; x < b.xb - 1.5; x += 2.4) {
        const v = r();
        if (showFront && v < 0.27) (v < 0.16 ? white : red).push(1, x, y, 0);
      }
    }
    fillWindows(g, white, WHITE, b);
    fillWindows(g, red, RED, b);
  }

  function fillWindows(g, list, color, b) {
    if (!list.length) return;
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < list.length; i += 4) {
      const y = list[i + 2];
      if (list[i] === 0) sideQuad(g, list[i + 1], y, y + 1.4, list[i + 3], list[i + 3] + 1.3);
      else frontQuad(g, b.za - 0.01, list[i + 1], list[i + 1] + 1.2, y, y + 1.4);
    }
    g.fill();
  }

  /** Pylône en treillis (plan face caméra à la profondeur Z). */
  function drawPylon(g, X, Z, PH) {
    const lw = Math.max(0.7, Math.min(4, (F * 0.16) / Z));
    const top = PH * 0.9;
    const hw = (y) => 1.9 + (0.45 - 1.9) * (y / top); // demi-largeur à la hauteur y
    const line = (x0, y0, x1, y1) => {
      g.moveTo(pX(x0, Z), pY(y0, Z));
      g.lineTo(pX(x1, Z), pY(y1, Z));
    };
    g.strokeStyle = BLACK;
    g.lineWidth = lw;
    g.lineJoin = 'miter';
    g.beginPath();
    // Jambes + pointe
    line(X - 1.9, 0, X - 0.45, top);
    line(X + 1.9, 0, X + 0.45, top);
    line(X - 0.45, top, X, PH);
    line(X + 0.45, top, X, PH);
    // Treillis en croix
    const n = 10;
    for (let i = 0; i < n; i++) {
      const ya = (top * i) / n;
      const yb = (top * (i + 1)) / n;
      line(X - hw(ya), ya, X + hw(yb), yb);
      line(X + hw(ya), ya, X - hw(yb), yb);
      line(X - hw(ya), ya, X + hw(ya), ya);
    }
    // Bras porte-câbles avec contreventements
    const arms = [
      [PH * 0.62, 5.2],
      [PH * 0.8, 3.9],
    ];
    for (let i = 0; i < arms.length; i++) {
      const y = arms[i][0];
      const a = arms[i][1];
      line(X - a, y, X + a, y);
      line(X - a, y, X - hw(y - 2.2), y - 2.2);
      line(X + a, y, X + hw(y - 2.2), y - 2.2);
      // isolateurs pendants
      line(X - a, y, X - a, y - 1.1);
      line(X + a, y, X + a, y - 1.1);
    }
    g.stroke();
  }

  /** Câbles entre pylônes : courbes caténaires (quadratiques avec flèche). */
  function drawPylonCables(g, pyl, PH) {
    const tips = [
      [-5.2, PH * 0.62 - 1.1],
      [5.2, PH * 0.62 - 1.1],
      [-3.9, PH * 0.8 - 1.1],
      [3.9, PH * 0.8 - 1.1],
      [0, PH],
    ];
    g.strokeStyle = BLACK;
    g.lineWidth = Math.max(1, S * 0.0016);
    g.beginPath();
    for (let i = 0; i < pyl.length; i++) {
      const p0 = pyl[i];
      // le premier pylône est aussi relié à un point hors champ, vers le spectateur
      const p1 = i + 1 < pyl.length ? pyl[i + 1] : null;
      for (let k = 0; k < tips.length; k++) {
        const dx = tips[k][0];
        const y = tips[k][1];
        const ax = pX(p0.X + dx, p0.Z);
        const ay = pY(y, p0.Z);
        if (p1) catenary(g, ax, ay, pX(p1.X + dx, p1.Z), pY(y, p1.Z));
        if (i === 0) catenary(g, pX(p0.X + dx, 6), pY(y, 6), ax, ay);
      }
    }
    g.stroke();
  }

  function catenary(g, x0, y0, x1, y1) {
    const sag = Math.hypot(x1 - x0, y1 - y0) * 0.07;
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
  }

  /** Viaduc : longe l'avenue au-dessus du trottoir gauche ; tablier, piles, rails, caténaire. */
  function drawViaduct(g) {
    const zN = 6;
    const zF = 900;
    g.fillStyle = BLACK;
    // Piles sur le trottoir (du fond vers l'avant), aucune dans la chaussée de la transversale
    for (let z = 12 + 14 * 20; z >= 12; z -= 14) {
      if (z + 1.2 > ZC1 - 0.5 && z < ZC2 + 0.5) continue;
      g.beginPath();
      sideQuad(g, -13.0, 0, VD_Y0, z, z + 1.2);
      g.fill();
      g.beginPath();
      frontQuad(g, z, -14.4, -13.0, 0, VD_Y0);
      g.fill();
    }
    // Tablier : flanc + dessus (ou sous-face vue d'en bas)
    g.beginPath();
    sideQuad(g, -11.5, VD_Y0, VD_Y1, zN, zF);
    g.fill();
    g.beginPath();
    flatQuad(g, zone.camH < VD_Y0 ? VD_Y0 : VD_Y1, -16, -11.5, zN, zF);
    g.fill();
    // Poteaux de caténaire côté opposé (derrière la rame)
    g.strokeStyle = BLACK;
    g.beginPath();
    for (let z = 10; z < 320; z += 14) {
      g.moveTo(pX(-15.8, z), pY(VD_Y1, z));
      g.lineTo(pX(-15.8, z), pY(VD_Y1 + 5, z));
      g.moveTo(pX(-15.8, z), pY(VD_Y1 + 4.7, z));
      g.lineTo(pX(-13.3, z), pY(VD_Y1 + 4.7, z));
    }
    g.lineWidth = Math.max(1, S * 0.0015);
    g.stroke();
    // Fil de contact
    g.beginPath();
    flatQuad(g, VD_Y1 + 4.4, -13.45, -13.35, zN, zF);
    g.fill();
    if (zone.camH <= VD_Y1) return; // vu d'en dessous : rails et traverses cachés par le tablier
    // Rails blancs (fines bandes en perspective)
    g.fillStyle = WHITE;
    g.globalAlpha = 0.85;
    g.beginPath();
    flatQuad(g, VD_Y1 + 0.01, -14.6, -14.45, zN, zF);
    flatQuad(g, VD_Y1 + 0.01, -12.95, -12.8, zN, zF);
    g.fill();
    // Traverses (s'arrêtent quand elles deviennent trop serrées)
    g.globalAlpha = 0.5;
    g.beginPath();
    for (let z = zN; z < 400; z += 1.6) {
      if ((F * 1.6 * 2.6) / (z * z) < 2) break;
      flatQuad(g, VD_Y1 + 0.01, -15, -12.4, z, z + 0.25);
    }
    g.fill();
    g.globalAlpha = 1;
  }

  /* ---- Couche 3 : éclaboussures, bandes, lignes de vitesse ------------- */

  function drawFxLayer(g, rnd) {
    // Bande diagonale blanche translucide
    g.fillStyle = WHITE;
    g.globalAlpha = 0.1;
    wedge(g, -M, H * 0.8, W + M, H * 0.34, S * 0.06, S * 0.11);
    // Deux filets noirs parallèles
    g.fillStyle = BLACK;
    g.globalAlpha = 0.55;
    wedge(g, -M, H * 0.86, W + M, H * 0.4, S * 0.004, S * 0.006);
    wedge(g, -M, H * 0.885, W + M, H * 0.425, S * 0.002, S * 0.003);
    // Bande noire tranchante en haut à droite
    g.globalAlpha = 0.85;
    wedge(g, W * 0.55, -M, W + M, H * 0.42, S * 0.01, S * 0.03);
    g.globalAlpha = 1;

    // Lignes de vitesse (deux grappes)
    speedLines(g, rnd, W * 0.2, H * 0.34, -0.36, 26);
    speedLines(g, rnd, W * 0.84, H * 0.78, -0.36, 22);

    // Éclaboussures d'encre (surtout près des bords)
    inkSplash(g, rnd, W * 0.07, H * 0.14, S * 0.07, BLACK);
    inkSplash(g, rnd, W * 0.94, H * 0.1, S * 0.045, BLACK);
    inkSplash(g, rnd, W * 0.9, H * 0.9, S * 0.08, BLACK);
    inkSplash(g, rnd, W * 0.12, H * 0.88, S * 0.045, WHITE);
    inkSplash(g, rnd, W * 0.48, H * 0.05, S * 0.025, WHITE);
    inkSplash(g, rnd, W * 0.36, H * 0.95, S * 0.03, BLACK);
  }

  function speedLines(g, rnd, cx, cy, ang, count) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let i = 0; i < count; i++) {
      const off = (rnd() - 0.5) * S * 0.26; // décalage perpendiculaire
      const along = (rnd() - 0.5) * S * 0.2;
      const len = S * (0.08 + rnd() * 0.3);
      const x0 = cx - sa * off + ca * along;
      const y0 = cy + ca * off + sa * along;
      g.fillStyle = rnd() < 0.6 ? WHITE : BLACK;
      g.globalAlpha = 0.35 + rnd() * 0.35;
      wedge(g, x0, y0, x0 + ca * len, y0 + sa * len, S * (0.002 + rnd() * 0.005), 0);
    }
    g.globalAlpha = 1;
  }

  /* ---- Étoiles et particules (sprites pré-rendus) ---------------------- */

  function buildStars(rnd) {
    stars = [];
    for (let i = 0; i < 16; i++) {
      const fx = 0.04 + rnd() * 0.92;
      const fy = 0.04 + rnd() * 0.88;
      const R = S * (0.012 + rnd() * rnd() * 0.042);
      const points = rnd() < 0.55 ? 4 : 5;
      const isWhite = rnd() < 0.6;
      const lw = Math.max(1.5, R * 0.12);
      const sprite = makeStarSprite(rnd, R, points, isWhite ? WHITE : BLACK, isWhite ? BLACK : WHITE, lw, DPR);
      stars.push({
        fx,
        fy,
        sprite,
        a0: rnd() * TAU,
        spin: (rnd() - 0.5) * 0.6, // rad/s, sens aléatoire
        bob: S * 0.004 * (1 + rnd()),
        bobF: 0.5 + rnd() * 0.9,
        ph: rnd() * TAU,
        beat: rnd() < 0.4 ? 1 : 0, // certaines « battent » sur le tempo
      });
    }
  }

  function buildParticles(rnd) {
    const R = S * 0.012;
    partSprites = [
      makeStarSprite(rnd, R, 4, WHITE, null, 0, DPR),
      makeStarSprite(rnd, R, 4, BLACK, null, 0, DPR),
      makeShardSprite(rnd, R, WHITE, DPR),
      makeShardSprite(rnd, R, BLACK, DPR),
      makeStarSprite(rnd, R, 5, WHITE, BLACK, Math.max(1, R * 0.1), DPR),
      makeShardSprite(rnd, R * 0.7, WHITE, DPR),
    ];
    parts = [];
    for (let i = 0; i < 64; i++) {
      parts.push({
        x0: rnd(),
        y0: rnd(),
        vx: S * (0.01 + rnd() * 0.03), // dérive diagonale douce (px/s)
        vy: -S * (0.005 + rnd() * 0.02),
        s: 0.35 + rnd() * 0.65,
        spr: Math.floor(rnd() * partSprites.length),
        a0: rnd() * TAU,
        spin: (rnd() - 0.5) * 2.4,
        ph: rnd() * TAU,
      });
    }
  }

  /* ---- Lune (sprite pré-rendu à la taille demandée) -------------------- */

  function buildMoon() {
    if (moonSprite) releaseCanvas(moonSprite.c);
    const r = Math.max(4, moonState.r);
    const haloR = r * 1.75;
    const size = Math.ceil(haloR * 2 * DPR) + 4;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, size / 2, size / 2);
    // Halo léger
    const grad = g.createRadialGradient(0, 0, r * 0.9, 0, 0, haloR);
    grad.addColorStop(0, 'rgba(255,255,255,0.38)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, haloR, 0, TAU);
    g.fill();
    // Disque blanc pur
    g.fillStyle = WHITE;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    // Trame de points noirs discrète sur le bord bas-gauche
    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.clip();
    g.fillStyle = BLACK;
    g.globalAlpha = 0.85;
    const step = Math.max(2.6, r * 0.085);
    const dx = -0.62;
    const dy = 0.78;
    halftone(g, -r, -r, r, r, step, step * 0.42, (x, y) => {
      const k = ((x * dx + y * dy) / r - 0.4) / 0.6;
      return k <= 0 ? 0 : Math.pow(clamp01(k), 1.4);
    });
    g.restore();
    moonSprite = { c, half: size / 2 };
  }

  function mergeMoon(m) {
    if (!m) return false;
    let rChanged = false;
    if (Number.isFinite(m.x)) moonState.x = m.x;
    if (Number.isFinite(m.y)) moonState.y = m.y;
    if (Number.isFinite(m.r) && m.r !== moonState.r) {
      moonState.r = m.r;
      rChanged = true;
    }
    return rChanged;
  }

  /* ---------------- Rendu d'une frame ---------------------------------- */

  /** Matrice caméra pour une profondeur k (parallaxe) et une échelle s. */
  function setCam(k, s) {
    const ox = (-ptrX * PAR + swx) * k + cam.x * W * k;
    const oy = (-ptrY * PAR * 0.6 + swy) * k + cam.y * H * k;
    const z = 1 + (cam.z - 1) * (0.85 + 0.15 * Math.min(k, 1));   // le fond zoome un peu moins : profondeur
    const c = Math.cos(rot + cam.r) * s * z * DPR;
    const sn = Math.sin(rot + cam.r) * s * z * DPR;
    const cx = W * 0.5;
    const cy = H * 0.5;
    cA = c;
    cB = sn;
    cC = -sn;
    cD = c;
    cE = DPR * (cx + ox) - (c * cx - sn * cy);
    cF = DPR * (cy + oy) - (sn * cx + c * cy);
    ctx.setTransform(cA, cB, cC, cD, cE, cF);
  }

  /** Rame de métro : défilement cyclique, s'éloignant vers le point de fuite. */
  function drawTrain(t) {
    const zHead = Z_CLIP + 1 + ((t * TR_SPEED) % TR_SPAN);
    for (let k = 0; k < CARS; k++) {
      const zf = zHead - k * (CAR_LEN + CAR_GAP);
      if (zf < Z_CLIP + 0.5) break; // voitures suivantes encore plus proches : hors champ
      drawCar(zf - CAR_LEN, zf);
    }
  }

  function drawCar(zn, zf) {
    const z0 = zn < Z_CLIP ? Z_CLIP : zn;
    // Flanc
    ctx.fillStyle = BLACK;
    ctx.beginPath();
    sideQuad(ctx, TR_XS, TR_FLOOR, TR_ROOF, z0, zf);
    ctx.fill();
    // Liseré rouge
    ctx.fillStyle = RED;
    ctx.beginPath();
    sideQuad(ctx, TR_XS, TR_FLOOR + 0.45, TR_FLOOR + 0.7, z0, zf);
    ctx.fill();
    // Bandeau de fenêtres blanc + montants noirs
    const wz0 = z0 + 0.7;
    const wz1 = zf - 0.7;
    if (wz1 > wz0) {
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      sideQuad(ctx, TR_XS, TR_FLOOR + 1.5, TR_FLOOR + 2.45, wz0, wz1);
      ctx.fill();
      ctx.fillStyle = BLACK;
      ctx.beginPath();
      for (let z = zn + 3.1; z < wz1; z += 2.4) {
        if (z < z0) continue;
        if (pX(TR_XS, z + 0.35) - pX(TR_XS, z) < 0.6) break; // trop petit au loin
        sideQuad(ctx, TR_XS, TR_FLOOR + 1.5, TR_FLOOR + 2.45, z, z + 0.35);
      }
      ctx.fill();
    }
    // Face arrière (côté spectateur), au profil anguleux
    if (zn >= Z_CLIP) {
      ctx.fillStyle = BLACK;
      ctx.beginPath();
      ctx.moveTo(pX(TR_XF, zn), pY(TR_FLOOR, zn));
      ctx.lineTo(pX(TR_XS, zn), pY(TR_FLOOR, zn));
      ctx.lineTo(pX(TR_XS, zn), pY(TR_FLOOR + 2.5, zn));
      ctx.lineTo(pX(TR_XS - 0.7, zn), pY(TR_ROOF, zn));
      ctx.lineTo(pX(TR_XF, zn), pY(TR_ROOF, zn));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      frontQuad(ctx, zn, -14.5, -12.6, TR_FLOOR + 1.55, TR_FLOOR + 2.3);
      ctx.fill();
      ctx.fillStyle = RED;
      ctx.beginPath();
      frontQuad(ctx, zn, -14.7, -14.3, TR_FLOOR + 0.4, TR_FLOOR + 0.7);
      frontQuad(ctx, zn, -12.7, -12.3, TR_FLOOR + 0.4, TR_FLOOR + 0.7);
      ctx.fill();
    }
  }

  function drawStars(t, pulse) {
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const bx = st.fx * W + Math.sin(t * st.bobF + st.ph) * st.bob;
      const by = st.fy * H + Math.cos(t * st.bobF * 0.8 + st.ph) * st.bob;
      const X = cA * bx + cC * by + cE;
      const Y = cB * bx + cD * by + cF;
      const ang = rot + st.a0 + st.spin * t;
      const sc = 1 + 0.05 * pulse * st.beat;
      const co = Math.cos(ang) * sc;
      const si = Math.sin(ang) * sc;
      ctx.setTransform(co, si, -si, co, X, Y);
      ctx.drawImage(st.sprite.c, -st.sprite.half, -st.sprite.half);
    }
  }

  function drawParticles(t) {
    const m = S * 0.05;
    const spanX = W + 2 * m;
    const spanY = H + 2 * m;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      let x = (p.x0 * spanX + p.vx * t) % spanX;
      if (x < 0) x += spanX;
      let y = (p.y0 * spanY + p.vy * t) % spanY;
      if (y < 0) y += spanY;
      x = x - m + Math.sin(t * 0.9 + p.ph) * m * 0.15;
      y = y - m;
      const X = cA * x + cC * y + cE;
      const Y = cB * x + cD * y + cF;
      const ang = p.a0 + p.spin * t;
      const co = Math.cos(ang) * p.s;
      const si = Math.sin(ang) * p.s;
      const spr = partSprites[p.spr];
      ctx.setTransform(co, si, -si, co, X, Y);
      ctx.drawImage(spr.c, -spr.half, -spr.half);
    }
  }

  /* La lune est un point du monde très lointain : sa direction est déduite de sa place à l'écran
     dans la zone du menu, puis reprojetée avec la caméra de la zone courante (hauteur, décalage,
     point de fuite, horizon, focale, roulis) → elle change de place selon l'angle, comme le décor. */
  const MOON_Z = 700;
  function moonWorld() {
    const z0 = ZONES[0], vpx = W * z0.vpx, h0 = H * z0.h0, f = W * z0.f;
    const sx = (moonState.x / 100) * W - vpx, sy = (moonState.y / 100) * H - h0;
    const c = Math.cos(-z0.tilt), sn = Math.sin(-z0.tilt);     // annule le roulis de l'horizon du menu
    const ux = sx * c - sy * sn, uy = sx * sn + sy * c;
    return { X: z0.camX + (ux * MOON_Z) / f, Y: z0.camH - (uy * MOON_Z) / f };
  }
  function drawMoon(t, pulse) {
    if (!moonSprite) buildMoon();
    let mx = (moonState.x / 100) * W;
    let my = (moonState.y / 100) * H;
    let s = 1 + 0.012 * Math.sin(t * 1.7) + 0.005 * pulse; // pulsation douce
    const neutral = cam.z === 1 && !cam.x && !cam.y && !cam.r;
    if (zone !== ZONES[0]) {
      // autre zone : projection du point lointain avec la caméra de cette zone + roulis de son horizon
      const m = moonWorld();
      const px = F * (m.X - zone.camX) / MOON_Z, py = F * (zone.camH - m.Y) / MOON_Z;
      const c = Math.cos(zone.tilt), sn = Math.sin(zone.tilt);
      mx = VPX + px * c - py * sn; my = H0 + px * sn + py * c;
    }
    if (zone !== ZONES[0]) {                              // plan de rubrique : même repère que la ville
      setCam(0.45, 1);
      const X = (cA * mx + cC * my + cE) / DPR, Y = (cB * mx + cD * my + cF) / DPR;
      mx = X; my = Y; s *= 1 + (cam.z - 1) * 0.5;
    }
    const R = moonSprite.half / DPR;
    if (mx < -R || my < -R || mx > W + R || my > H + R) return;   // hors champ dans cet angle
    ctx.setTransform(s, 0, 0, s, mx * DPR, my * DPR);
    ctx.drawImage(moonSprite.c, -moonSprite.half, -moonSprite.half);
  }

  function render(t) {
    if (!layers) return;
    const anim = !reduced;
    // Balancement de caméra (roulis ±~1,7°, panoramique de quelques px)
    rot = anim ? 0.021 * Math.sin(t * 0.37) + 0.008 * Math.sin(t * 0.91 + 1.3) : 0;
    swx = anim ? W * 0.004 * Math.sin(t * 0.29 + 0.5) : 0;
    swy = anim ? H * 0.004 * Math.sin(t * 0.41 + 2.1) : 0;
    const pulse = anim ? beatEnvelope(t) : 0;
    // la caméra glisse lentement vers son plan (léger travelling après la coupe)
    const dk = anim ? 0.02 : 1;
    if (introT0 >= 0) {                                   // intro : trajectoire calculée (easeOutQuart)
      const p = Math.min(1, Math.max(0, (t - introT0) * 1000 / introMs)), e = 1 - Math.pow(1 - p, 4);
      cam.z = INTRO_FROM.z + (1 - INTRO_FROM.z) * e; cam.x = INTRO_FROM.x * (1 - e);
      cam.y = INTRO_FROM.y * (1 - e); cam.r = INTRO_FROM.r * (1 - e);
      if (p >= 1) { introT0 = -1; cam.z = 1; cam.x = 0; cam.y = 0; cam.r = 0; }
    } else {
      cam.z += (shot.z - cam.z) * dk; cam.x += (shot.x - cam.x) * dk; cam.y += (shot.y - cam.y) * dk; cam.r += (shot.r - cam.r) * dk;
      // se cale exactement sur le plan (sinon il n'est jamais tout à fait atteint)
      if (Math.abs(shot.z - cam.z) + Math.abs(shot.x - cam.x) + Math.abs(shot.y - cam.y) + Math.abs(shot.r - cam.r) < 1e-4) {
        cam.z = shot.z; cam.x = shot.x; cam.y = shot.y; cam.r = shot.r;
      }
    }

    ctx.globalAlpha = 1;
    // 1. Fond (profondeur 0,2) — respire sur le tempo. Opaque : pas de clearRect.
    setCam(0.2, 1 + 0.008 * pulse);
    ctx.drawImage(layers.bg, -M, -M, LWd, LHd);
    // 2. Ville (profondeur 0,45) + rame animée dans le même repère penché
    setCam(0.45, 1);
    ctx.drawImage(layers.city, -M, -M, LWd, LHd);
    ctx.translate(VPX, H0);
    ctx.rotate(zone.tilt);
    ctx.translate(-VPX, -H0);
    drawTrain(t);
    // 3. Graphismes (profondeur 0,75) — bandes qui respirent aussi
    setCam(0.75, 1 + 0.01 * pulse);
    ctx.drawImage(layers.fx, -M, -M, LWd, LHd);
    // Étoiles acérées (profondeur 1)
    setCam(1, 1);
    drawStars(t, pulse);
    // 4. Particules d'avant-plan (profondeur 1,6)
    setCam(1.6, 1);
    drawParticles(t);
    // Lune : coordonnées écran exactes, dessinée en dernier (jamais recouverte)
    drawMoon(t, pulse);
  }

  /* ---------------- Taille, boucle, événements -------------------------- */

  function applyResize() {
    needsResize = false;
    const rect = canvas.getBoundingClientRect();
    let w = Math.round(rect.width);
    let h = Math.round(rect.height);
    if (w < 2 || h < 2) {
      w = window.innerWidth || 1;
      h = window.innerHeight || 1;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
    if (layers && w === W && h === H && dpr === DPR) return false; // rien n'a changé
    W = w;
    H = h;
    DPR = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    buildScene();
    return true;
  }

  function currentT() {
    return reduced ? STATIC_T : time;
  }

  // Boucle d'animation (fonction unique, aucune allocation par frame)
  function frame(now) {
    rafId = 0;
    if (!running || reduced) return;
    let dt = lastNow ? (now - lastNow) / 1000 : 0;
    lastNow = now;
    if (dt > 0.05) dt = 0.05; // évite les sauts après un onglet en arrière-plan
    else if (dt < 0) dt = 0;
    time += dt;
    if (needsResize) applyResize(); // redimension + redessin dans la même frame
    const k = 1 - Math.exp(-dt * 4); // lissage du pointeur
    ptrX += (tgtX - ptrX) * k;
    ptrY += (tgtY - ptrY) * k;
    render(time);
    rafId = requestAnimationFrame(frame);
  }

  // Redessin isolé (mode mouvement réduit) groupé par rAF
  function staticFrame() {
    rafId = 0;
    if (!running) return;
    if (needsResize) applyResize();
    render(currentT());
  }

  function scheduleStatic() {
    if (!rafId) rafId = requestAnimationFrame(staticFrame);
  }

  function onResize() {
    needsResize = true;
    // En animation, la boucle traite le resize à la frame suivante.
    if (running && reduced) scheduleStatic();
  }

  function onPointerMove(e) {
    if (!W || !H) return;
    tgtX = (e.clientX / W) * 2 - 1;
    tgtY = (e.clientY / H) * 2 - 1;
  }

  function addPointer() {
    if (pointerOn) return;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    pointerOn = true;
  }
  function removePointer() {
    if (!pointerOn) return;
    window.removeEventListener('pointermove', onPointerMove);
    pointerOn = false;
  }

  function onMotionChange(e) {
    reduced = !!e.matches;
    if (!running) return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (reduced) {
      removePointer();
      ptrX = ptrY = tgtX = tgtY = 0;
      render(STATIC_T); // scène fixe immédiate
    } else {
      addPointer();
      lastNow = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(onResize);
    ro.observe(canvas);
  }
  window.addEventListener('resize', onResize, { passive: true });
  if (mql) {
    if (mql.addEventListener) mql.addEventListener('change', onMotionChange);
    else if (mql.addListener) mql.addListener(onMotionChange);
  }

  /* ---------------- API publique --------------------------------------- */

  function start() {
    if (destroyed || running) return;
    running = true;
    needsResize = true;
    applyResize();
    render(currentT()); // 1re frame synchrone : aucun écran vide
    lastNow = 0;
    if (!reduced) {
      addPointer();
      rafId = requestAnimationFrame(frame);
    }
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastNow = 0;
    removePointer();
  }

  function setMoon(m) {
    if (destroyed) return;
    const rChanged = mergeMoon(m);
    if (rChanged && layers) buildMoon();
    // En animation, la frame suivante applique le changement ; en mode fixe, on redessine.
    if (running && reduced && layers) render(STATIC_T);
  }

  function moonHit(clientX, clientY) {
    const w = W || window.innerWidth;
    const h = H || window.innerHeight;
    const dx = clientX - (moonState.x / 100) * w;
    const dy = clientY - (moonState.y / 100) * h;
    const r = moonState.r * 1.15; // marge de 15 %
    return dx * dx + dy * dy <= r * r;
  }

  function destroy() {
    if (destroyed) return;
    stop();
    destroyed = true;
    if (ro) ro.disconnect();
    ro = null;
    window.removeEventListener('resize', onResize);
    if (mql) {
      if (mql.removeEventListener) mql.removeEventListener('change', onMotionChange);
      else if (mql.removeListener) mql.removeListener(onMotionChange);
    }
    releaseLayers();
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas.width = 1;
    canvas.height = 1;
  }

  /** Plan de caméra : i = index de rubrique (0-5) ou null pour le menu. Coupe franche (à faire sous une transition),
      puis un petit travelling de quelques % vers le plan. */
  function playIntro(ms = 3200) {
    if (reduced) return;
    introMs = ms; introT0 = currentT(); shot = NEUTRAL;
    cam.z = INTRO_FROM.z; cam.x = INTRO_FROM.x; cam.y = INTRO_FROM.y; cam.r = INTRO_FROM.r;
  }
  function setShot(i) {
    if (i == null && introT0 >= 0) { shot = NEUTRAL; return; }   // intro passée : la caméra finit d'atterrir, sans coupe
    introT0 = -1;                                        // une rubrique ouverte (sous transition) termine l'intro
    const idx = i == null ? -1 : ((i % SHOTS.length) + SHOTS.length) % SHOTS.length;
    shot = idx < 0 ? NEUTRAL : SHOTS[idx];
    const nz = ZONES[idx + 1];
    if (nz !== zone) {                                   // autre zone : on redessine la ville (sous la transition)
      zone = nz;
      if (W && H) { buildScene(); if (running) render(currentT()); }
    }
    const pre = i == null ? 0 : 0.06;                   // part légèrement en retrait puis avance
    cam.z = shot.z - pre; cam.x = shot.x * (1 - pre); cam.y = shot.y * (1 - pre); cam.r = shot.r * (1 - pre * 2);
    if (running && reduced) scheduleStatic();
  }
  return { start, stop, setMoon, moonHit, destroy, setShot, playIntro };
}
