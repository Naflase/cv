/* =========================================================
   Transition « flaque liquide » — module autonome, sans dépendance
   ---------------------------------------------------------
   Phase 1 (couvre)  : une flaque organique jaillit du point d'impact et
                       recouvre l'écran (Expo Out, bord ondulé qui se tend,
                       liseré lumineux, gouttelettes, accent corail).
   → échange des vues sous la flaque (onCovered)
   Phase 2 (révèle)  : la flaque se résorbe depuis le centre : un trou
                       liquide s'agrandit et dévoile la vue suivante.

   Tout est dessiné dans UN calque SVG léger : les vues elles-mêmes ne sont
   jamais découpées pendant l'animation → aucun repeint lourd, aucun
   clignotement, 60 fps.

   puddleTransition({ x, y, onCovered, cover = 380, reveal = 560 }) → Promise
   ========================================================= */

const NS = 'http://www.w3.org/2000/svg';
const N = 64;
const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

let ui = null;
function overlay() {
  if (ui) return ui;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'none');   // couvre toujours tout l'écran (mobile : viewport ≠ boîte fixe)
  Object.assign(svg.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '62', pointerEvents: 'none', display: 'none' });
  svg.innerHTML = `
    <defs>
      <radialGradient id="pdl-fill" cx="50%" cy="45%" r="75%">
        <stop offset="0" stop-color="#0E2A5C"/><stop offset=".65" stop-color="#0A1D44"/><stop offset="1" stop-color="#07142B"/>
      </radialGradient>
      <pattern id="pdl-dots" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r="1.2" fill="rgba(41,230,255,.22)"/>
      </pattern>
    </defs>`;
  const mk = (attrs) => { const e = document.createElementNS(NS, 'path'); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
  const fill  = mk({ fill: 'url(#pdl-fill)', 'fill-rule': 'evenodd' });
  const dots  = mk({ fill: 'url(#pdl-dots)', 'fill-rule': 'evenodd' });
  const glow  = mk({ fill: 'none', stroke: 'rgba(41,230,255,.25)', 'stroke-width': 18, 'stroke-linejoin': 'round' });
  const line  = mk({ fill: 'none', stroke: '#29E6FF', 'stroke-width': 3.5, 'stroke-linejoin': 'round' });
  const inner = mk({ fill: 'none', stroke: '#FFFFFF', 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
  const drops = Array.from({ length: 14 }, (_, i) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('fill', i % 7 === 3 ? '#FF2E54' : i % 3 ? '#29E6FF' : '#FFFFFF');
    svg.append(c);
    return c;
  });
  document.body.append(svg);
  ui = { svg, fill, dots, glow, line, inner, drops };
  return ui;
}

/* contour fermé lissé (Catmull-Rom → Bézier) */
function smooth(pts) {
  const f = (v) => v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

/* une flaque : centre, rayon max, phases aléatoires de l'ondulation */
function makeBlob(cx, cy) {
  const W = innerWidth, H = innerHeight;
  const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
  return { cx, cy, Rmax: far * 1.14 + 60, ph: [Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3] };
}
function blobAt(b, t) {
  const R = Math.max(1, b.Rmax * expoOut(t));
  const amp = .17 * Math.pow(1 - t, 1.6) + .025;      // très ondulé à l'impact, puis la surface se tend
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const n = .55 * Math.sin(3 * a + b.ph[0] + t * 6) + .3 * Math.sin(5 * a + b.ph[1] - t * 9) + .15 * Math.sin(9 * a + b.ph[2] + t * 14);
    const r = R * (1 + amp * n);
    pts.push([b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r]);
  }
  return { d: smooth(pts), R, amp };
}

/* l'horloge démarre à la 1re frame réellement produite (et non à l'appel) :
   une frame lourde au départ ne fait plus sauter le début de l'animation */
function animate(ms, frame) {
  return new Promise((resolve) => {
    frame(0);
    let t0 = -1;
    const step = (now) => {
      if (t0 < 0) t0 = now;
      const t = Math.min(1, (now - t0) / ms);
      frame(t);
      t < 1 ? requestAnimationFrame(step) : resolve();
    };
    requestAnimationFrame(step);
  });
}

export async function puddleTransition({ x, y, onCovered = () => {}, cover = 380, reveal = 560 }) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onCovered(); return; }
  const o = overlay();
  const W = innerWidth, H = innerHeight, rect = `M0 0H${W}V${H}H0Z`;
  o.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  o.svg.style.display = 'block';

  const edge = (d, t) => {
    o.glow.setAttribute('d', d); o.line.setAttribute('d', d); o.inner.setAttribute('d', d);
    o.line.setAttribute('stroke-width', (3.5 * (1 - t * .6)).toFixed(2));
  };
  const dropsAt = (b, R, amp, t, k) => o.drops.forEach((c, i) => {
    const r = R * (1 + k.lead[i] + amp * .5);
    c.setAttribute('cx', (b.cx + Math.cos(k.ang[i]) * r).toFixed(1));
    c.setAttribute('cy', (b.cy + Math.sin(k.ang[i]) * r).toFixed(1));
    c.setAttribute('r', Math.max(0, k.size[i] * (1 - t) * Math.min(1, t * 8)).toFixed(2));
  });
  const rnd = () => ({
    ang: o.drops.map((_, i) => (i / o.drops.length) * Math.PI * 2 + Math.random() * .35),
    lead: o.drops.map(() => .05 + Math.random() * .14),
    size: o.drops.map(() => 2.5 + Math.random() * 5.5),
  });

  // phase 1 : la flaque s'étale depuis l'impact
  const b1 = makeBlob(x, y), k1 = rnd();
  await animate(cover, (t) => {
    const { d, R, amp } = blobAt(b1, t);
    o.fill.setAttribute('d', d); o.dots.setAttribute('d', d);
    edge(d, t);
    dropsAt(b1, R, amp, t, k1);
  });
  onCovered();                                          // l'écran est couvert : on change de vue dessous
  // 2 frames encore couvertes : absorbent la frame lourde de rendu de la nouvelle vue
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);

  // phase 2 : la flaque se résorbe, un trou liquide s'ouvre au centre
  const b2 = makeBlob(W / 2, H / 2), k2 = rnd();
  await animate(reveal, (t) => {
    const { d, R, amp } = blobAt(b2, t);
    o.fill.setAttribute('d', rect + d); o.dots.setAttribute('d', rect + d);
    edge(d, t);
    dropsAt(b2, R, amp, t, k2);
  });
  o.svg.style.display = 'none';
}
