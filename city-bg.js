/**
 * city-bg.js — Arrière-plan animé plein écran du mode « ville » (Canvas 2D).
 *
 * Création originale : collage punk / pop art / roman graphique japonais.
 * Palette stricte : rouge #E60012 / #D90011, noir #0A0A0A, blanc #FFFFFF
 * (seules des variations d'opacité sont utilisées).
 *
 * Couches (du fond vers l'avant) :
 *   1. Fond rouge : aplats diagonaux 2 tons, lames noires, trames de demi-teinte.
 *   2. Ville : sol en perspective (passages piétons), immeubles noirs fenêtrés,
 *      pylônes + câbles caténaires, viaduc avec rails et rame de métro animée.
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
const TR_FLOOR = 2.8;
const TR_ROOF = 5.9;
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

  function drawCityLayer(g, rnd) {
    g.save();
    // Horizon penché autour du point de fuite
    g.translate(VPX, H0);
    g.rotate(zone.tilt);
    g.translate(-VPX, -H0);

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

    /* Marquages au sol : lignes de voies fuyantes */
    g.fillStyle = BLACK;
    g.beginPath();
    const lanes = [-9, -3.2, 3.2, 9];
    for (let i = 0; i < lanes.length; i++) flatQuad(g, 0, lanes[i] - 0.14, lanes[i] + 0.14, 4, 900);
    g.fill();

    /* Passage piéton droit */
    g.fillStyle = WHITE;
    g.globalAlpha = 0.9;
    g.beginPath();
    for (let X = -10.4; X < 10.4; X += 1.3) flatQuad(g, 0, X, X + 0.65, 13, 17.5);
    g.fill();

    /* Passage piéton diagonal (carrefour « en X ») */
    g.beginPath();
    const ux = 0.6;
    const uz = 0.8; // direction du passage
    const vx = -0.8;
    const vz = 0.6; // direction des bandes
    for (let i = 0; i < 14; i++) {
      const bx = -3 + ux * i * 1.3;
      const bz = 22 + uz * i * 1.3;
      const ax0 = bx - vx * 2.4;
      const az0 = bz - vz * 2.4;
      const ax1 = bx + vx * 2.4;
      const az1 = bz + vz * 2.4;
      g.moveTo(pX(ax0, az0), pY(0, az0));
      g.lineTo(pX(ax1, az1), pY(0, az1));
      g.lineTo(pX(ax1 + ux * 0.65, az1 + uz * 0.65), pY(0, az1 + uz * 0.65));
      g.lineTo(pX(ax0 + ux * 0.65, az0 + uz * 0.65), pY(0, az0 + uz * 0.65));
      g.closePath();
    }
    g.fill();
    g.globalAlpha = 1;

    /* Ligne d'horizon */
    g.strokeStyle = BLACK;
    g.lineWidth = Math.max(1.5, S * 0.003);
    g.beginPath();
    g.moveTo(-5 * W, H0);
    g.lineTo(6 * W, H0);
    g.stroke();

    /* Immeubles : skyline lointaine + deux rives de la rue */
    const boxes = [];
    // Skyline au fond
    for (let i = 0; i < 26; i++) {
      const cx = -95 + rnd() * 190;
      const wd = 6 + rnd() * 12;
      boxes.push({
        xa: cx - wd / 2,
        xb: cx + wd / 2,
        za: 320 + rnd() * 120,
        zb: 0,
        h: 12 + rnd() * 62,
      });
    }
    // Rives gauche (-1) et droite (+1)
    for (let side = -1; side <= 1; side += 2) {
      let z = 9 + rnd() * 4;
      while (z < 300) {
        const depth = 6 + rnd() * 14;
        const inner = side < 0 ? -(18 + rnd() * 5) : 15 + rnd() * 5;
        const outer = inner + side * (8 + rnd() * 20);
        boxes.push({
          xa: Math.min(inner, outer),
          xb: Math.max(inner, outer),
          za: z,
          zb: 0,
          h: (8 + rnd() * 40) * (z < 80 ? 1 : 0.85),
          depth,
        });
        z += depth + rnd() * 3.5;
      }
    }
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      b.zb = b.za + (b.depth || 8 + rnd() * 10);
      b.seed = Math.floor(rnd() * 1e9);
    }
    boxes.sort((a, b) => b.za - a.za); // du plus lointain au plus proche
    for (let i = 0; i < boxes.length; i++) drawBuilding(g, boxes[i]);

    /* Pylônes électriques + câbles caténaires (rive droite) */
    const pyl = [
      { X: 11, Z: 20 },
      { X: 11, Z: 46 },
      { X: 11, Z: 95 },
      { X: 11, Z: 190 },
    ];
    const PH = 32;
    for (let i = pyl.length - 1; i >= 0; i--) drawPylon(g, pyl[i].X, pyl[i].Z, PH);
    drawPylonCables(g, pyl, PH);

    /* Viaduc du métro (rive gauche) */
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

  /** Un immeuble : faces visibles noires + fenêtres blanches/rouges. */
  function drawBuilding(g, b) {
    const r = mulberry32(b.seed);
    const sideX = b.xb < 0 ? b.xb : b.xa > 0 ? b.xa : null; // flanc tourné vers la rue
    g.fillStyle = BLACK;
    // Faces remplies séparément (évite les trous de la règle nonzero)
    if (sideX !== null) {
      g.beginPath();
      sideQuad(g, sideX, 0, b.h, b.za, b.zb);
      g.fill();
    }
    g.beginPath();
    frontQuad(g, b.za, b.xa, b.xb, 0, b.h);
    g.fill();
    if (b.h < zone.camH) {
      g.beginPath();
      flatQuad(g, b.h, b.xa, b.xb, b.za, b.zb);
      g.fill();
    }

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

    // Arête verticale proche, fine et claire (définition « roman graphique »)
    if (sideX !== null && b.za < 120) {
      g.strokeStyle = WHITE;
      g.globalAlpha = 0.35;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(pX(sideX, b.za), pY(0, b.za));
      g.lineTo(pX(sideX, b.za), pY(b.h, b.za));
      g.stroke();
      g.globalAlpha = 1;
    }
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

  /** Viaduc : tablier, piles, rails blancs et poteaux de caténaire. */
  function drawViaduct(g) {
    const zN = 6;
    const zF = 900;
    g.fillStyle = BLACK;
    // Piles (du fond vers l'avant)
    for (let z = 12 + 14 * 20; z >= 12; z -= 14) {
      g.beginPath();
      sideQuad(g, -13.0, 0, 2.0, z, z + 1.2);
      g.fill();
      g.beginPath();
      frontQuad(g, z, -14.4, -13.0, 0, 2.0);
      g.fill();
    }
    // Tablier : flanc + dessus
    g.beginPath();
    sideQuad(g, -11.5, 2.0, 2.6, zN, zF);
    g.fill();
    g.beginPath();
    flatQuad(g, 2.6, -16, -11.5, zN, zF);
    g.fill();
    // Poteaux de caténaire côté opposé (derrière la rame)
    g.strokeStyle = BLACK;
    g.beginPath();
    for (let z = 10; z < 320; z += 14) {
      g.moveTo(pX(-15.8, z), pY(2.6, z));
      g.lineTo(pX(-15.8, z), pY(7.6, z));
      g.moveTo(pX(-15.8, z), pY(7.3, z));
      g.lineTo(pX(-13.3, z), pY(7.3, z));
    }
    g.lineWidth = Math.max(1, S * 0.0015);
    g.stroke();
    // Fil de contact
    g.beginPath();
    flatQuad(g, 7.0, -13.45, -13.35, zN, zF);
    g.fill();
    // Rails blancs (fines bandes en perspective)
    g.fillStyle = WHITE;
    g.globalAlpha = 0.85;
    g.beginPath();
    flatQuad(g, 2.61, -14.6, -14.45, zN, zF);
    flatQuad(g, 2.61, -12.95, -12.8, zN, zF);
    g.fill();
    // Traverses (s'arrêtent quand elles deviennent trop serrées)
    g.globalAlpha = 0.5;
    g.beginPath();
    for (let z = zN; z < 400; z += 1.6) {
      if ((F * 1.6 * 2.6) / (z * z) < 2) break;
      flatQuad(g, 2.61, -15, -12.4, z, z + 0.25);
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
    sideQuad(ctx, TR_XS, 3.25, 3.5, z0, zf);
    ctx.fill();
    // Bandeau de fenêtres blanc + montants noirs
    const wz0 = z0 + 0.7;
    const wz1 = zf - 0.7;
    if (wz1 > wz0) {
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      sideQuad(ctx, TR_XS, 4.3, 5.25, wz0, wz1);
      ctx.fill();
      ctx.fillStyle = BLACK;
      ctx.beginPath();
      for (let z = zn + 3.1; z < wz1; z += 2.4) {
        if (z < z0) continue;
        if (pX(TR_XS, z + 0.35) - pX(TR_XS, z) < 0.6) break; // trop petit au loin
        sideQuad(ctx, TR_XS, 4.3, 5.25, z, z + 0.35);
      }
      ctx.fill();
    }
    // Face arrière (côté spectateur), au profil anguleux
    if (zn >= Z_CLIP) {
      ctx.fillStyle = BLACK;
      ctx.beginPath();
      ctx.moveTo(pX(TR_XF, zn), pY(TR_FLOOR, zn));
      ctx.lineTo(pX(TR_XS, zn), pY(TR_FLOOR, zn));
      ctx.lineTo(pX(TR_XS, zn), pY(5.3, zn));
      ctx.lineTo(pX(TR_XS - 0.7, zn), pY(TR_ROOF, zn));
      ctx.lineTo(pX(TR_XF, zn), pY(TR_ROOF, zn));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      frontQuad(ctx, zn, -14.5, -12.6, 4.35, 5.1);
      ctx.fill();
      ctx.fillStyle = RED;
      ctx.beginPath();
      frontQuad(ctx, zn, -14.7, -14.3, 3.2, 3.5);
      frontQuad(ctx, zn, -12.7, -12.3, 3.2, 3.5);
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

  function drawMoon(t, pulse) {
    if (!moonSprite) buildMoon();
    let mx = (moonState.x / 100) * W;
    let my = (moonState.y / 100) * H;
    let s = 1 + 0.012 * Math.sin(t * 1.7) + 0.005 * pulse; // pulsation douce
    if (cam.z !== 1 || cam.x || cam.y || cam.r) {        // plan de rubrique : la lune suit la caméra (ciel lointain)
      setCam(0.3, 1);
      const X = (cA * mx + cC * my + cE) / DPR, Y = (cB * mx + cD * my + cF) / DPR;
      mx = X; my = Y; s *= 1 + (cam.z - 1) * 0.5;
    }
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
      if (p >= 1) introT0 = -1;
    } else
    cam.z += (shot.z - cam.z) * dk; cam.x += (shot.x - cam.x) * dk; cam.y += (shot.y - cam.y) * dk; cam.r += (shot.r - cam.r) * dk;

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
