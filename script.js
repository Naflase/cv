import { puddleTransition } from './puddle.js';

/* =========================================================
   CV — Minh-Phuc Tran
   intro (nom) → menu → pages plein écran (onglets L/R)
   Transitions : lames diagonales · révélations : masques à 20°
   Décor : Three.js (ciel, lune, océan, nuages, particules)
   ========================================================= */

/* ---------- 0. Réglages ---------- */
const LINKS = {
  email: 'minh-phuc.tran@epitech.eu',
  github: 'https://github.com/Naflase',
  linkedin: 'https://www.linkedin.com/in/minh-phuc-tran-5ba4b7264/',
};
// le PDF du CV dans cv/ : plusieurs noms de fichier acceptés (le 1er trouvé est proposé)
const CV_PDF = ['cv/CV.pdf', 'cv/CV-Minh-Phuc-Tran.pdf', 'cv/CV - Minh-Phuc Tran.pdf', 'cv/cv.pdf'];
// On cherche le PDF UNE fois au chargement : le bouton devient ensuite un vrai lien de
// téléchargement (aucune attente réseau au moment du clic → jamais bloqué, Safari/iOS compris).
let pdfUrl = null;
const pdfReady = (async () => {
  for (const path of CV_PDF) {
    const url = encodeURI(path);
    try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); if (r.ok) { pdfUrl = url; break; } } catch {}
  }
  document.querySelectorAll('a.opt[data-act="pdf"]').forEach((a) => { if (pdfUrl) a.href = pdfUrl; });
})();
const INTRO_MS = 3600;                        // durée de l'intro (survol de l'océan) avant le menu

/* ---------- 1. Textes d'interface (FR / EN) ---------- */
const UI = {
  fr: {
    role: 'Étudiant développeur · Systèmes, IA & web',
    statSchool: 'École', statProjects: 'Projets', statXp: 'Expériences',
    back: '◀ Retour', choose: 'Choisir', open: 'Ouvrir', tabs: 'Onglet', scroll: 'Défiler', backKey: 'Retour', skip: 'Passer',
    no: 'N°', name: 'Nom', stack: 'Technologies', source: 'Source', link: 'Lien', period: 'Période', role2: 'Poste',
    org: 'Structure', type: 'Type', status: 'Statut', ongoing: 'En cours', done: 'Terminé', notPublic: 'Non public',
    repo: 'Dépôt ↗', featured: 'Projet phare',
    pdfMissing: 'CV PDF pas encore disponible', pdfDl: 'Téléchargement du CV…', langSet: 'Langue : français', sfxOn: 'Effets sonores activés', sfxOff: 'Effets sonores coupés',
    noTrack: 'Ajoutez des musiques dans /musique', track: 'Piste', playErr: 'Piste illisible (fichier introuvable ou format non pris en charge)',
  },
  en: {
    role: 'Student developer · Systems, AI & web',
    statSchool: 'School', statProjects: 'Projects', statXp: 'Experience',
    back: '◀ Back', choose: 'Select', open: 'Open', tabs: 'Tab', scroll: 'Scroll', backKey: 'Back', skip: 'Skip',
    no: 'No.', name: 'Name', stack: 'Stack', source: 'Source', link: 'Link', period: 'Period', role2: 'Role',
    org: 'Organisation', type: 'Type', status: 'Status', ongoing: 'Ongoing', done: 'Completed', notPublic: 'Not public',
    repo: 'Repo ↗', featured: 'Featured',
    pdfMissing: 'PDF résumé not available yet', pdfDl: 'Downloading résumé…', langSet: 'Language: English', sfxOn: 'Sound effects on', sfxOff: 'Sound effects off',
    noTrack: 'Add music files to /musique', track: 'Track', playErr: 'Track unreadable (missing file or unsupported format)',
  },
};

/* ---------- 2. Données (LinkedIn + GitHub) ---------- */
const PROJECTS = [
  { name: 'Grand Sage', stack: 'TypeScript · Electron · Python', src: 'Perso', link: null, feat: true,
    desc: { fr: 'Assistant vocal macOS qui pilote Claude Code : mot d’activation, écran animé, compétences qui s’enrichissent, mémoire apprise, extension VS Code de suivi du temps de travail.',
            en: 'macOS voice assistant driving Claude Code: wake word, animated screen, growing skills, learned memory, VS Code extension tracking work time.' } },
  { name: 'AzaharPlus · macOS', stack: 'C++ · CMake · GitHub Actions', src: 'GitHub', link: 'https://github.com/Naflase/AzaharPlus-macos',
    desc: { fr: 'Fork d’émulateur 3DS : builds Apple Silicon, lobby public, corrections CI (MSVC, zlib, MSYS2, libretro).',
            en: '3DS emulator fork: Apple Silicon builds, public lobby, CI fixes (MSVC, zlib, MSYS2, libretro).' } },
  { name: 'LeRobot arm', stack: 'Python · ROS 2 · MuJoCo · Docker', src: 'GitHub', link: 'https://github.com/Naflase/lerobot-bras',
    desc: { fr: 'Bras SO-101 piloté avec ROS 2 et simulé dans MuJoCo (projet TEK5).', en: 'SO-101 arm driven with ROS 2, simulated in MuJoCo (TEK5 project).' } },
  { name: 'Kanban', stack: 'React · Express · Drizzle · Docker', src: 'Perso', link: null,
    desc: { fr: 'Application Kanban multi-utilisateur, modernisation d’une base legacy.', en: 'Multi-user Kanban app, legacy modernisation.' } },
  ...[['Raytracer', 'C++'], ['Arcade', 'C++'], ['Zappy', 'C++'], ['R-Type', 'C++'], ['The Plazza', 'C++'],
      ['Neural Network', 'Python'], ['Gomoku', 'Python'], ['Cryptography', 'Python'], ['Trade', 'Python'],
      ['Panoramix', 'C'], ['Minishell', 'C'], ['42sh', 'C'], ['MyLS', 'C'], ['Sokoban', 'C'],
      ['Survivor', 'JavaScript'], ['Area', 'Web']]
    .map(([name, stack]) => ({ name, stack, src: 'Epitech', link: null })),
];

const XP = [
  { role: { fr: 'Stagiaire à temps partiel', en: 'Part-time intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' },
    from: { fr: 'sept. 2026', en: 'Sep 2026' }, to: null, note: { fr: 'Visual InterDev, infrastructure web', en: 'Visual InterDev, web infrastructure' } },
  { role: { fr: 'Serveur', en: 'Waiter' }, org: 'Restaurant Chez Tanh', type: { fr: 'CDD', en: 'Fixed-term' },
    from: { fr: 'juil. 2026', en: 'Jul 2026' }, to: null,
    note: { fr: 'Service en salle, prise de commande, coordination cuisine, caisse, hygiène', en: 'Floor service, orders, kitchen coordination, checkout, hygiene' } },
  { role: { fr: 'Stagiaire', en: 'Intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' },
    from: { fr: 'avr. 2025', en: 'Apr 2025' }, to: { fr: 'juil. 2025', en: 'Jul 2025' }, note: { fr: 'Infrastructure web, logiciels internet', en: 'Web infrastructure, internet software' } },
  { role: { fr: 'Stagiaire à temps partiel', en: 'Part-time intern' }, org: 'Restaurant Chez Tanh', type: { fr: 'Stage', en: 'Internship' },
    from: { fr: 'oct. 2024', en: 'Oct 2024' }, to: { fr: 'févr. 2025', en: 'Feb 2025' }, note: { fr: 'Création de site web', en: 'Website creation' } },
  { role: { fr: 'Stagiaire', en: 'Intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' },
    from: { fr: 'juil. 2023', en: 'Jul 2023' }, to: { fr: 'déc. 2023', en: 'Dec 2023' }, note: { fr: 'Infrastructure web, logiciels internet', en: 'Web infrastructure, internet software' } },
];

// Formations (LinkedIn) + compétences associées à chacune
const EDU = [
  { name: 'EPITECH', sub: { fr: 'L’école de l’excellence informatique · pédagogie par projets', en: 'School of IT excellence · project-based learning' },
    from: '2022', to: '2027', ongoing: true, city: 'Nice, France',
    skills: ['C', 'C++', 'Python', 'HTML', 'Linux', 'GitHub', 'ROS (Robot Operating System)', { fr: 'Informatique quantique', en: 'Quantum computing' }, 'Cloud Computing'] },
  { name: '北京交通大学', latin: 'Beijing Jiaotong University', sub: { fr: 'Computer Science', en: 'Computer Science' },
    from: { fr: 'sept. 2025', en: 'Sep 2025' }, to: { fr: 'juil. 2026', en: 'Jul 2026' }, ongoing: false, city: { fr: 'Pékin, Chine', en: 'Beijing, China' },
    skills: ['Linux', 'Deep learning', { fr: 'Chinois', en: 'Chinese' }, { fr: 'Culture chinoise', en: 'Chinese culture' },
      { fr: 'Mathématiques', en: 'Mathematics' }, { fr: 'Économie de l’ingénierie', en: 'Engineering economics' },
      'Modeling and Formal Methods in Software Engineering', 'Cloud Computing and Big Data Platforms'] },
];

// Groupes de compétences (GitHub + LinkedIn + formations). Le 5e élément optionnel est un id.
const SKILLS = [
  [{ fr: 'Langages', en: 'Languages' }, ['C', 'C++', 'Python', 'TypeScript', 'Haskell', 'HTML']],
  [{ fr: 'Systèmes', en: 'Systems' }, ['Linux', 'POSIX', 'Threads', 'Shells', 'CSFML', 'ROS 2']],
  [{ fr: 'Web', en: 'Web' }, ['React', 'Vue', 'Node.js', 'Express', 'Vite', 'Vitest']],
  [{ fr: 'Outils', en: 'Tooling' }, ['Git', 'GitHub', 'Docker', 'GitHub Actions', 'Electron', 'VS Code extensions']],
  [{ fr: 'IA & agents', en: 'AI & agents' }, [{ fr: 'Agents de code IA (Claude Code)', en: 'AI coding agents (Claude Code)' },
    { fr: 'Orchestration multi-agents', en: 'Multi-agent orchestration' }, { fr: 'Assistant vocal IA', en: 'AI voice assistant' },
    { fr: 'Mémoire & compétences d’agents', en: 'Agent memory & skills' }, 'Prompt engineering', 'Deep learning', { fr: 'Réseaux de neurones', en: 'Neural networks' }]],
  [{ fr: 'Domaines', en: 'Domains' }, [{ fr: 'Agents IA', en: 'AI agents' }, { fr: 'Simulation robotique', en: 'Robotics simulation' }, { fr: 'IA de jeu', en: 'Game AI' }, { fr: 'Cryptographie', en: 'Cryptography' }], 'domains'],
  [{ fr: 'Acquis en formation', en: 'From my studies' }, [{ fr: 'Informatique quantique', en: 'Quantum computing' }, 'Cloud Computing',
    'Cloud Computing and Big Data Platforms', 'Modeling and Formal Methods in Software Engineering',
    { fr: 'Mathématiques', en: 'Mathematics' }, { fr: 'Économie de l’ingénierie', en: 'Engineering economics' }]],
  [{ fr: 'Langues', en: 'Languages' }, [{ fr: 'Français', en: 'French' }, { fr: 'Anglais', en: 'English' }, { fr: 'Vietnamien', en: 'Vietnamese' },
    { fr: 'Chinois — HSK 3', en: 'Chinese — HSK 3' }, { fr: 'Espagnol', en: 'Spanish' }]],
  [{ fr: 'Humain', en: 'Soft skills' }, [{ fr: 'Service client', en: 'Customer service' }, { fr: 'Travail en équipe', en: 'Teamwork' }, { fr: 'Gestion de caisse', en: 'Cash handling' }]],
];

/* ---------- 3. État + utilitaires ---------- */
const $ = (id) => document.getElementById(id);
const state = {
  view: 'intro', menu: 0, page: 0, busy: false,
  lang: (() => { try { return localStorage.getItem('cv-lang') === 'en' ? 'en' : 'fr'; } catch { return 'fr'; } })(),
};
const t = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? (v[state.lang] ?? v.fr) : v ?? '');
const ui = (k) => UI[state.lang][k];
// échappement HTML : tout texte injecté dans un gabarit passe par esc()
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');

let toastTimer = 0;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 1600);
}

// rejoue la révélation diagonale ; retire le masque une fois fini (perf)
// Une seule lecture de layout (toutes les hauteurs d'abord), un seul reflow,
// et un seul écouteur par élément (l'ancien est retiré si on rejoue avant la fin).
const wipeEnd = new WeakMap();
function wipe(els) {
  els = els.filter(Boolean);
  const h = els.map((el) => el.offsetHeight);
  els.forEach((el, i) => {
    el.style.setProperty('--slant', `${Math.round(h[i] * .36)}px`);   // bord incliné à ~20°
    el.classList.remove('wipe');
    const o = wipeEnd.get(el);
    if (o) el.removeEventListener('animationend', o);
  });
  void document.body.offsetWidth;                                     // un seul reflow pour tout le lot
  els.forEach((el) => {
    const end = (e) => {
      if (e.target !== el || e.animationName !== 'wipeIn') return;   // ignore les animations des enfants
      el.classList.remove('wipe');
      el.removeEventListener('animationend', end);
      wipeEnd.delete(el);
    };
    wipeEnd.set(el, end);
    el.addEventListener('animationend', end);
    el.classList.add('wipe');
  });
}


/* ---------- Effets sonores (SFX) ----------
   Sons ORIGINAUX générés en direct (Web Audio), aucun fichier : « tic » cristallin au
   déplacement, arpège brillant à la validation, note descendante au retour, souffle pour
   les transitions et « plouf » à bulles pour la flaque. Activables dans « Autre ». */
const sfx = (() => {
  let ctx = null, out = null, wet = null;
  let on = (() => { try { return localStorage.getItem('cv-sfx') !== 'off'; } catch { return true; } })();

  // réverbération générée (petite salle « aquatique ») : donne de l'espace aux sons
  function impulse(c, seconds = 1.3, decay = 3.2) {
    const len = Math.floor(c.sampleRate * seconds), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function ready() {
    if (!on) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      comp.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = .30; out.connect(comp);            // son direct
      const rev = ctx.createConvolver(); rev.buffer = impulse(ctx);
      const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 6500;
      wet = ctx.createGain(); wet.gain.value = .22;
      wet.connect(rev).connect(tone).connect(comp);                                 // envoi réverb
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // routage : panoramique + direct + envoi réverb
  function bus(at, pan = 0, send = 1) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (p.pan) p.pan.setValueAtTime(pan, at);
    const s = ctx.createGain(); s.gain.value = send;
    p.connect(out); p.connect(s).connect(wet);
    return p;
  }
  // cloche de verre (synthèse FM) : attaque nette, extinction cristalline
  function glass(freq, at, dur, { gain = .14, ratio = 3.5, index = 2.2, pan = 0, slide = 0, send = 1 } = {}) {
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.type = 'sine'; mod.type = 'sine';
    car.frequency.setValueAtTime(freq, at); mod.frequency.setValueAtTime(freq * ratio, at);
    if (slide) { car.frequency.exponentialRampToValueAtTime(slide, at + dur * .8); mod.frequency.exponentialRampToValueAtTime(slide * ratio, at + dur * .8); }
    mg.gain.setValueAtTime(freq * index, at); mg.gain.exponentialRampToValueAtTime(freq * .05, at + dur);   // timbre qui s'adoucit
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    mod.connect(mg).connect(car.frequency); car.connect(g).connect(bus(at, pan, send));
    car.start(at); mod.start(at); car.stop(at + dur + .05); mod.stop(at + dur + .05);
  }
  let noiseBuf = null;
  function noise(at, dur, { type = 'bandpass', from = 500, to = 4000, q = 1.2, gain = .2, panFrom = 0, panTo = 0, send = 1 } = {}) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = bus(at, panFrom, send);
    src.buffer = noiseBuf; src.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + dur);
    if (p.pan) p.pan.linearRampToValueAtTime(panTo, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    src.connect(f).connect(g).connect(p); src.start(at); src.stop(at + dur + .05);
  }
  // goutte d'eau : sinus dont la hauteur remonte très vite
  function drop(at, f0, f1, dur, gain, pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .004); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    o.connect(g).connect(bus(at, pan, .8)); o.start(at); o.stop(at + dur + .03);
  }
  const play = (fn) => { const c = ready(); if (c) fn(c.currentTime + .005); };
  const panOf = (i) => ((i ?? 2.5) / 5 - .5) * .9;          // la rubrique haute à gauche, la basse à droite

  return {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('cv-sfx', on ? 'on' : 'off'); } catch {} if (on) this.confirm(); },
    unlock() { ready(); },
    // déplacement : « tic » de verre + micro-clic, légèrement panoramiqué selon la rubrique
    move: (i) => play((t) => {
      const pan = panOf(i);
      glass(2637, t, .11, { gain: .085, ratio: 2.76, index: 1.4, pan, send: .7 });
      noise(t, .025, { type: 'highpass', from: 7000, to: 9000, gain: .05, panFrom: pan, panTo: pan, send: .2 });
    }),
    // survol dans les pages : « tic » de verre plus léger et plus aigu que celui du menu
    hover: () => play((t) => {
      glass(3136, t, .07, { gain: .045, ratio: 2.76, index: 1, send: .5 });
    }),
    // validation : accord cristallin (mi majeur aigu) qui monte + scintillement
    confirm: () => play((t) => {
      [1318.5, 1661.2, 1975.5, 2637].forEach((f, k) => glass(f, t + k * .035, .55, { gain: .085, ratio: 3.01, index: 1.8, pan: (k - 1.5) * .25 }));
      glass(5274, t + .14, .35, { gain: .03, ratio: 2, index: .8, send: 1.4 });
      noise(t, .32, { type: 'highpass', from: 4000, to: 11000, gain: .045, send: 1.2 });
    }),
    // retour : deux notes de verre qui descendent, plus douces
    back: () => play((t) => {
      glass(1975.5, t, .16, { gain: .08, ratio: 2.4, index: 1.2, pan: .2 });
      glass(1318.5, t + .07, .3, { gain: .075, ratio: 2.4, index: 1.2, pan: -.2, slide: 1174.7 });
    }),
    // transition : souffle qui traverse l'écran de gauche à droite (dans le sens des lames)
    whoosh: (dir = 1) => play((t) => {
      noise(t, .5, { from: 300, to: 5200, q: 1.8, gain: .17, panFrom: -.8 * dir, panTo: .8 * dir, send: .9 });
      noise(t + .05, .38, { type: 'highpass', from: 2500, to: 9000, q: .7, gain: .05, panFrom: -.6 * dir, panTo: .6 * dir, send: .6 });
    }),
    // flaque : goutte d'eau, nappe sourde, puis bulles qui remontent
    splash: () => play((t) => {
      drop(t, 420, 1500, .09, .16);
      noise(t + .02, .42, { type: 'lowpass', from: 2400, to: 300, q: .6, gain: .2, send: 1.1 });
      for (let k = 0; k < 6; k++) {
        const a = t + .12 + k * .05 + Math.random() * .03;
        drop(a, 500 + Math.random() * 350, 1300 + Math.random() * 900, .06, .05, (Math.random() - .5) * 1.2);
      }
    }),
  };
})();
// le contexte audio ne peut démarrer qu'après un geste : on le prépare au 1er clic / touche
addEventListener('pointerdown', () => sfx.unlock(), { once: true, capture: true });
addEventListener('keydown', () => sfx.unlock(), { once: true, capture: true });

/* ---------- 4. Sections (pages plein écran) ---------- */
const SECTIONS = [
  {
    id: 'profil', label: { fr: 'Profil', en: 'Profile' }, sub: 'Status',
    html: () => `
      <div class="grid2">
        <div class="block">
          <p class="h">${t({ fr: 'À propos', en: 'About' })}</p>
          <p class="lead">${esc(t({
            fr: 'Étudiant à Epitech, je construis des outils autour des agents de code IA et des projets de programmation système en C et C++. Basé à Nice, je recherche un stage de 6 mois à partir du 1er mars 2027.',
            en: 'Epitech student building tools around AI coding agents and systems programming projects in C and C++. Based in Nice, looking for a 6-month internship starting March 1, 2027.' }))}</p>
        </div>
        <div class="block">
          <p class="h">${t({ fr: 'Fiche', en: 'Card' })}</p>
          <table class="tbl kv"><tbody>
            ${[[{ fr: 'Nom', en: 'Name' }, 'Minh-Phuc Tran'], [{ fr: 'Pseudo', en: 'Handle' }, 'Naflase'],
               [{ fr: 'École', en: 'School' }, 'EPITECH — European Institute of Technology'],
               [{ fr: 'Ville', en: 'City' }, 'Nice, France'],
               [{ fr: 'Poste actuel', en: 'Current role' }, t({ fr: 'Stagiaire à temps partiel · ASCII Informatique', en: 'Part-time intern · ASCII Informatique' })],
               [{ fr: 'Recherche', en: 'Looking for' }, t({ fr: 'Stage de 6 mois dès le 1er mars 2027', en: '6-month internship from March 1, 2027' })]]
              .map(([k, v]) => `<tr><th>${esc(t(k))}</th><td>${esc(v)}</td></tr>`).join('')}
          </tbody></table>
        </div>
      </div>
      <div class="block">
        <p class="h">${t({ fr: 'Domaines', en: 'Domains' })}</p>
        <ul class="chips">${SKILLS.find((g) => g[2] === 'domains')[1].map((s) => `<li>${esc(t(s))}</li>`).join('')}</ul>
      </div>`,
  },
  {
    id: 'projets', label: { fr: 'Projets', en: 'Projects' }, sub: 'Quests',
    html: () => {
      const f = PROJECTS.find((p) => p.feat);
      return `
      <div class="feature-wrap"><!-- l'enveloppe reçoit le wipe : le clip-path propre de .feature reste intact -->
      <article class="feature">
        <div class="feature__top"><h3>${esc(f.name)}</h3><span class="badge badge--feat">${ui('featured')}</span></div>
        <p>${esc(t(f.desc))}</p>
        <ul class="chips chips--sm">${f.stack.split(' · ').map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </article>
      </div>
      <table class="tbl">
        <thead><tr><th>${ui('no')}</th><th>${ui('name')}</th><th class="hide-sm">${ui('stack')}</th><th>${ui('source')}</th><th>${ui('link')}</th></tr></thead>
        <tbody>
          ${PROJECTS.filter((p) => !p.feat).map((p, i) => `
            <tr>
              <td>${pad(i + 1)}</td>
              <td><b>${esc(p.name)}</b>${p.desc ? `<small>${esc(t(p.desc))}</small>` : ''}</td>
              <td class="hide-sm">${esc(p.stack)}</td>
              <td><span class="badge badge--done">${esc(p.src)}</span></td>
              <td>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${ui('repo')}</a>` : `<span class="badge badge--done">${ui('notPublic')}</span>`}</td>
            </tr>`).join('')}
        </tbody>
      </table>`;
    },
  },
  {
    id: 'competences', label: { fr: 'Compétences', en: 'Skills' }, sub: 'Skills',
    html: () => `<div class="skills">${SKILLS.map(([title, list]) => `
      <div class="block"><p class="h">${esc(t(title))}</p>
      <ul class="chips">${list.map((s) => `<li>${esc(t(s))}</li>`).join('')}</ul></div>`).join('')}</div>`,
  },
  {
    id: 'parcours', label: { fr: 'Parcours', en: 'Journey' }, sub: 'Journal',
    html: () => `
      <p class="h">${t({ fr: 'Expériences', en: 'Experience' })}</p>
      <table class="tbl block">
        <thead><tr><th>${ui('no')}</th><th>${ui('period')}</th><th>${ui('role2')}</th><th class="hide-sm">${ui('org')}</th><th class="hide-sm">${ui('type')}</th><th>${ui('status')}</th></tr></thead>
        <tbody>
          ${XP.map((x, i) => `
            <tr>
              <td>${pad(i + 1)}</td>
              <td>${esc(t(x.from))} — ${esc(x.to ? t(x.to) : t({ fr: 'aujourd’hui', en: 'present' }))}</td>
              <td><b>${esc(t(x.role))}</b><small>${esc(t(x.note))}</small></td>
              <td class="hide-sm">${esc(x.org)}</td>
              <td class="hide-sm">${esc(t(x.type))}</td>
              <td><span class="badge ${x.to ? 'badge--done' : 'badge--on'}">${x.to ? ui('done') : ui('ongoing')}</span></td>
            </tr>`).join('')}
        </tbody>
      </table>
      <p class="h">${t({ fr: 'Formation', en: 'Education' })}</p>
      <table class="tbl tbl--edu">
        <thead><tr><th>${ui('no')}</th><th>${ui('period')}</th><th>${ui('name')}</th><th class="hide-sm">${t({ fr: 'Ville', en: 'City' })}</th><th>${ui('status')}</th></tr></thead>
        <tbody>
          ${EDU.map((e, i) => `
            <tr>
              <td>${pad(i + 1)}</td>
              <td>${esc(t(e.from))} — ${esc(t(e.to))}</td>
              <td>
                <b>${esc(e.name)}</b>${e.latin ? ` <span class="latin">${esc(e.latin)}</span>` : ''}
                <small>${esc(t(e.sub))}</small>
                <span class="edu__skills-label">${esc(t({ fr: 'Compétences', en: 'Skills' }))}</span>
                <ul class="chips chips--sm edu__skills">${e.skills.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul>
              </td>
              <td class="hide-sm">${esc(t(e.city))}</td>
              <td><span class="badge ${e.ongoing ? 'badge--on' : 'badge--done'}">${e.ongoing ? ui('ongoing') : ui('done')}</span></td>
            </tr>`).join('')}
        </tbody>
      </table>`,
  },
  {
    id: 'contact', label: { fr: 'Contact', en: 'Contact' }, sub: 'Link',
    html: () => `
      <p class="lead block">${esc(t({ fr: 'Je recherche un stage de 6 mois à partir du 1er mars 2027 : écrivez-moi.', en: 'I am looking for a 6-month internship starting March 1, 2027: get in touch.' }))}</p>
      <div class="links">
        <a href="mailto:${esc(LINKS.email)}">E-mail <small>${esc(LINKS.email)}</small></a>
        <a href="${esc(LINKS.github)}" target="_blank" rel="noopener noreferrer">GitHub <small>github.com/Naflase ↗</small></a>
        <a href="${esc(LINKS.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn <small>minh-phuc-tran ↗</small></a>
      </div>`,
  },
  {
    id: 'autre', label: { fr: 'Autre', en: 'More' }, sub: 'Options', minor: true,
    html: () => `
      <div class="opts" id="opts">
        <a class="opt" data-act="pdf" href="${pdfUrl || '#'}" download="CV-Minh-Phuc-Tran.pdf" target="_blank" rel="noopener">
          <span class="opt__label">${esc(t({ fr: 'Télécharger le CV', en: 'Download résumé' }))}</span>
          <span class="opt__val">PDF ↓</span>
        </a>
        <button class="opt" type="button" data-act="lang">
          <span class="opt__label">${esc(t({ fr: 'Langue', en: 'Language' }))}</span>
          <span class="opt__val"><span class="${state.lang === 'fr' ? 'on' : ''}">FR</span> / <span class="${state.lang === 'en' ? 'on' : ''}">EN</span></span>
        </button>
        <button class="opt" type="button" data-act="sfx">
          <span class="opt__label">${esc(t({ fr: 'Effets sonores', en: 'Sound effects' }))}</span>
          <span class="opt__val"><span class="${sfx.on ? 'on' : ''}">ON</span> / <span class="${sfx.on ? '' : 'on'}">OFF</span></span>
        </button>
      </div>`,
  },
];

/* ---------- 5. Rendu ---------- */
const menuList = $('menuList'), pageBody = $('pageBody');

function renderMenu() {
  menuList.innerHTML = SECTIONS.map((s, i) => `
    <li style="--i:${i}">
      <button class="mitem ${s.minor ? 'mitem--minor' : ''} ${i === state.menu ? 'is-active' : ''}" type="button" data-i="${i}" tabindex="${i === state.menu ? 0 : -1}">
        <span class="mitem__num">${pad(i + 1)}</span><span class="mitem__label">${esc(t(s.label))}</span>
      </button>
    </li>`).join('');
}

function renderPage() {
  const s = SECTIONS[state.page];
  $('pageNum').textContent = pad(state.page + 1);
  $('pageGhost').textContent = pad(state.page + 1);
  $('pageTitle').textContent = t(s.label);
  $('pageGiant').textContent = t(s.label);
  $('pageSub').textContent = s.sub;
  pageBody.innerHTML = s.html();
  pageBody.scrollTop = 0;
  updateScrollCues();                       // tout de suite : fondus corrects dès la 1re frame peinte
  requestAnimationFrame(updateScrollCues);  // puis une vérification après la mise en page
}

/* fondus haut/bas + bouton « suite » selon la position de défilement */
function updateScrollCues() {
  const above = pageBody.scrollTop > 4;
  const below = pageBody.scrollHeight - pageBody.scrollTop - pageBody.clientHeight > 8;
  // un en-tête de tableau collé en haut du défilement : pas de fondu haut (il le masquerait)
  let stuck = false;
  if (above) {
    const top = pageBody.getBoundingClientRect().top + 9;   // padding haut (8 px) + 1 px de tolérance
    stuck = [...pageBody.querySelectorAll('thead th:first-child')].some((th) => {
      const r = th.getBoundingClientRect();
      return r.top <= top && th.closest('table').getBoundingClientRect().bottom > top + r.height;
    });
  }
  pageBody.classList.toggle('has-above', above);
  pageBody.classList.toggle('has-below', below);
  pageBody.classList.toggle('has-stuck', stuck);
  $('page').classList.toggle('has-more', below);
}
pageBody.addEventListener('scroll', updateScrollCues, { passive: true });
addEventListener('resize', updateScrollCues);
$('pageMore').addEventListener('click', () => pageBody.scrollBy({ top: pageBody.clientHeight * .7, behavior: 'smooth' }));

function renderPrompt() {
  const P = {
    intro: [['⏎', ui('skip')]],
    menu: [['↑↓', ui('choose')], ['⏎', ui('open')]],
    page: [['↑↓', ui('scroll')], [state.lang === 'en' ? 'Esc' : 'Échap', ui('backKey')]],
  }[state.view];
  $('prompt').innerHTML = P.map(([k, l]) => `<span><kbd>${esc(k)}</kbd>${esc(l)}</span>`).join('');
}

function renderStatic() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = ui(el.dataset.i18n); });
  $('statProjects').textContent = PROJECTS.length;
  $('statXp').textContent = XP.length;
  $('backBtn').textContent = ui('back');
  renderMenu();
  renderPrompt();
}

/* ---------- 6. Vues & transitions ---------- */
function setView(v) {
  state.view = v;
  document.body.dataset.view = v;
  renderPrompt();
  world.setMode(v === 'page' ? 'under' : 'above', state.page);
}

/* =========================================================
   MOTEUR DE TRANSITIONS
   Chaque transition : run(dir, origin, swap) → délai (ms) avant l'échange de vue,
   OU une Promise (l'effet appelle alors swap() lui-même au bon moment, ex. la flaque),
   puis la page / le menu entre en cascade (30 ms entre éléments).
   dir = 'in' (menu → page) ou 'out' (page → menu)
   ========================================================= */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// navigateurs sans @property : les variables animées (--hole…) ne s'interpolent pas → repli CSS
if (!(window.CSS && CSS.registerProperty)) document.documentElement.classList.add('no-atprop');

// quelle transition pour quelle catégorie (modifiable librement)
const TRANSITION_OF = { profil: 'panel', projets: 'water', competences: 'blades', parcours: 'iris', contact: 'panel', autre: 'water' };

const restart = (el, ...cls) => { el.classList.remove(...cls); void el.offsetWidth; el.classList.add(...cls); };
const centerOf = (el) => {
  const r = el?.getBoundingClientRect();
  return r ? { x: (r.left + r.width / 2) / innerWidth * 100, y: (r.top + r.height / 2) / innerHeight * 100 } : { x: 50, y: 50 };
};

const FX = {
  /* 1. Lames diagonales qui couvrent l'écran */
  blades: {
    run(dir) { restart($('blades'), dir === 'in' ? 'is-in' : 'is-out'); return 205; },
    done() { $('blades').classList.remove('is-in', 'is-out'); },
    total: 760,
  },

  /* 2. Panneau en 3 phases : sortie du menu (ease-in) → grand panneau incliné (Expo Out) → cascade */
  panel: {
    run(dir) {
      $('veil').classList.add('is-on');                         // masque le décor 3D avant la coupe caméra
      if (dir === 'in') { document.body.classList.add('fx-exit-menu'); return 240; }
      $('page').classList.add('fx-exit-page'); return 170;     // le menu revient pendant que la page s'en va
    },
    swap(dir) {
      requestAnimationFrame(() => requestAnimationFrame(() => $('veil').classList.remove('is-on')));   // levé après la coupe
      if (dir === 'in') { document.body.classList.remove('fx-exit-menu'); restart($('page'), 'fx-panel-in'); }
      else setTimeout(() => $('page').classList.remove('fx-exit-page', 'fx-panel-in'), 200);
    },
    done() { $('page').classList.remove('fx-panel-in'); },
    total: 1000,
  },

  /* 3. Flaque liquide : la vue suivante apparaît DANS la flaque (puddle.js).
        Aller : la page est révélée par le blob ; retour : la page disparaît dans le blob.
        L'échange de vue est piloté par la flaque (onCovered), plus par un minuteur. */
  water: {
    run(dir, o, swap) {
      return puddleTransition({ x: o.x / 100 * innerWidth, y: o.y / 100 * innerHeight, cover: 300, reveal: 540, onCovered: swap });
    },
  },

  /* 4. Iris : un disque tramé + anneau cyan partent de l'élément cliqué, puis se referment au centre */
  iris: {
    run(dir, o) {
      const el = $('iris');
      el.style.setProperty('--x', `${o.x}%`); el.style.setProperty('--y', `${o.y}%`);
      el.classList.remove('is-open'); restart(el, 'is-cover');
      return 430;
    },
    swap() { const el = $('iris'); el.classList.remove('is-cover'); restart(el, 'is-open'); },
    done() { $('iris').classList.remove('is-cover', 'is-open'); },
    total: 1000,                                    // cover .42 s, swap à 430 ms, puis open .55 s : rien n'est coupé
  },
};

function transition(kind, dir, origin, onSwap) {
  const fx = FX[kind] || FX.blades;
  state.busy = true;
  let swapped = false;
  const swap = () => { if (swapped) return; swapped = true; fx.swap?.(dir); onSwap(); };   // un seul échange
  const finish = () => { fx.done?.(); state.busy = false; };
  if (REDUCED) { swap(); finish(); return; }
  const r = fx.run(dir, origin, swap);
  if (r && typeof r.then === 'function') { r.then(swap).finally(finish); return; }   // effet piloté par Promise
  setTimeout(swap, r);
  setTimeout(finish, fx.total);
}

// cascade de la page : en-tête, titre géant, puis chaque BLOC (30 ms d'écart).
// Les tableaux apparaissent d'un seul tenant : animer chaque cellule (≈100 sur
// Projets) surchargeait le rendu et faisait scintiller la page à l'arrivée.
// Les tableaux montent en fondu (.rise) au lieu du wipe : un clip-path animé
// au-dessus des en-têtes collés (sticky th composités) faisait clignoter.
function cascadePage() {
  // titre géant : pas de wipe pendant le panneau (sinon .wipe resterait et rejouerait au retrait de fx-panel-in)
  const items = [document.querySelector('.page__head'), $('page').classList.contains('fx-panel-in') ? null : $('pageGiant'), $('backBtn')];
  const rise = [];
  let k = 0;
  pageBody.querySelectorAll(':scope > *, .grid2 > .block, .skills > .block, .links > a, .opts > .opt').forEach((el) => {
    if (el.matches('.grid2, .skills, .links, .opts')) return;        // conteneur : ses enfants s'animent
    el.style.setProperty('--d', `${80 + k++ * 30}ms`);
    (el.matches('table') ? rise : items).push(el);
  });
  rise.forEach((el) => el.classList.remove('rise'));
  wipe(items);                                                       // son reflow unique sert aussi à relancer .rise
  rise.forEach((el) => {
    el.addEventListener('animationend', function end(e) {
      if (e.target !== el || e.animationName !== 'rise') return;
      el.classList.remove('rise'); el.removeEventListener('animationend', end);
    });
    el.classList.add('rise');
  });
}
function cascadeMenu() {
  wipe([document.querySelector('.menu__id'), ...menuList.children, document.querySelector('.menu__status')]);
}

function selectMenu(i, { focus = true } = {}) {
  i = (i + SECTIONS.length) % SECTIONS.length;
  const btns = [...menuList.querySelectorAll('.mitem')];
  if (focus) btns[i]?.focus({ preventScroll: true });
  if (i === state.menu) return;
  state.menu = i;
  btns.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.tabIndex = k === i ? 0 : -1; });
  if (state.view === 'menu') sfx.move(i);
}

function openPage(i) {
  if (state.busy) return;
  const origin = centerOf(menuList.querySelectorAll('.mitem')[i]);
  const kind = TRANSITION_OF[SECTIONS[i].id];
  state.menu = i; state.page = i;
  sfx.confirm();
  setTimeout(() => (kind === 'water' ? sfx.splash() : sfx.whoosh(1)), 60);
  transition(kind, 'in', origin, () => {
    renderPage();
    setView('page');
    cascadePage();
    pageBody.focus({ preventScroll: true });
    if (SECTIONS[i].id === 'autre') document.querySelector('.opt')?.focus({ preventScroll: true });
  });
}

function closePage() {
  if (state.busy) return;
  const kind = TRANSITION_OF[SECTIONS[state.page].id];
  sfx.back();
  setTimeout(() => (kind === 'water' ? sfx.splash() : sfx.whoosh(-1)), 40);
  transition(kind, 'out', centerOf($('backBtn')), () => {
    setView('menu');
    renderMenu();
    cascadeMenu();
    menuList.querySelectorAll('.mitem')[state.menu]?.focus({ preventScroll: true });
  });
}

/* Intro → menu */
let introTimer = 0;
function endIntro() {
  if (state.view !== 'intro' || document.body.classList.contains('is-loading')) return;
  clearTimeout(introTimer);
  $('intro').classList.add('is-out');
  setTimeout(() => {
    setView('menu');
    cascadeMenu();
    menuList.querySelectorAll('.mitem')[state.menu]?.focus({ preventScroll: true });
  }, 260);
}

/* Actions de la page « Autre » */
function toggleLang() {
  state.lang = state.lang === 'fr' ? 'en' : 'fr';
  try { localStorage.setItem('cv-lang', state.lang); } catch {}
  renderStatic();
  renderPage();
  music.relabel();
  document.querySelector('.opt[data-act="lang"]')?.focus({ preventScroll: true });
  toast(ui('langSet'));
}

/* ---------- 7. Événements ---------- */
// SFX de survol dans les pages : un son par nouvel élément survolé (pas de rafale)
const HOVER_SEL = '.tbl tbody tr, .chips li, .mini li, .links a, .opt, .feature, .page__back, .page__more';
let hoverEl = null, hoverAt = 0;
function hoverSfx(e) {
  if (state.view !== 'page' || state.busy) return;
  const el = e.target.closest?.(HOVER_SEL);
  if (!el || el === hoverEl) return;
  hoverEl = el;
  const now = performance.now();
  if (now - hoverAt > 55) { hoverAt = now; sfx.hover(); }
}
$('page').addEventListener('mouseover', hoverSfx);
$('page').addEventListener('mouseleave', () => { hoverEl = null; });
$('page').addEventListener('focusin', hoverSfx);          // navigation clavier dans les options

menuList.addEventListener('mouseover', (e) => { const b = e.target.closest('.mitem'); if (b && state.view === 'menu') selectMenu(+b.dataset.i, { focus: false }); });
menuList.addEventListener('focusin', (e) => { const b = e.target.closest('.mitem'); if (b) selectMenu(+b.dataset.i, { focus: false }); });
menuList.addEventListener('click', (e) => { const b = e.target.closest('.mitem'); if (b && state.view === 'menu') openPage(+b.dataset.i); });
$('backBtn').addEventListener('click', closePage);
$('intro').addEventListener('click', endIntro);
pageBody.addEventListener('click', (e) => {
  const o = e.target.closest('.opt');
  if (!o) return;
  if (o.dataset.act === 'pdf') {                       // vrai lien : le navigateur télécharge lui-même
    if (!pdfUrl) { e.preventDefault(); toast(ui('pdfMissing')); } else toast(ui('pdfDl'));
  }
  if (o.dataset.act === 'lang') { sfx.move(); toggleLang(); }
  if (o.dataset.act === 'sfx') {
    sfx.toggle();
    const v = o.querySelector('.opt__val');
    v.innerHTML = `<span class="${sfx.on ? 'on' : ''}">ON</span> / <span class="${sfx.on ? '' : 'on'}">OFF</span>`;
    toast(sfx.on ? ui('sfxOn') : ui('sfxOff'));
  }
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (state.view === 'intro') { e.preventDefault(); return endIntro(); }   // (ignoré tant que tout n'est pas chargé)
  if (e.target.closest?.('input, textarea, .player')) return;     // curseur de volume, boutons du lecteur
  if (state.busy) return;
  const k = e.key;

  if (state.view === 'menu') {
    if (k === 'ArrowDown') { e.preventDefault(); selectMenu(state.menu + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); selectMenu(state.menu - 1); }
    else if (k === 'Enter' && !e.target.closest?.('.mitem')) { e.preventDefault(); openPage(state.menu); }
    return;
  }
  // page plein écran
  if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); return closePage(); }
  if (SECTIONS[state.page].id === 'autre' && (k === 'ArrowDown' || k === 'ArrowUp')) {   // navigation dans les options
    e.preventDefault();
    const opts = [...document.querySelectorAll('.opt')];
    const cur = opts.indexOf(document.activeElement);
    opts[(cur + (k === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]?.focus();
  }
});

/* Horloge */
function tickHud() {
  const d = new Date(), loc = state.lang === 'en' ? 'en-GB' : 'fr-FR';
  $('hudDate').textContent = d.toLocaleDateString(loc, { weekday: 'short', day: '2-digit', month: '2-digit' }).toUpperCase();
  $('hudTime').textContent = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
}

/* ---------- 8. Lecteur de musique ----------
   Pistes de ./musique/ : playlist.json si non vide, sinon liste du dossier
   (serveur local type `python3 -m http.server`). */
const music = (() => {
  const DIR = 'musique/';
  const EXT = /\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|webm)$/i;
  const audio = $('audio'), player = $('player');
  const titleBox = player.querySelector('.player__title'), titleEl = $('trackTitle');
  let tracks = [], cur = 0, errors = 0;
  const prettify = (f) => decodeURIComponent(f.split('/').pop()).replace(EXT, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

  async function load() {
    let list = [];
    try { const r = await fetch(DIR + 'playlist.json', { cache: 'no-store' }); if (r.ok) list = await r.json(); } catch {}
    if (Array.isArray(list) && list.length) {
      tracks = list.map((x) => (typeof x === 'string' ? { file: x } : x)).filter((x) => x && typeof x.file === 'string')
        .map((x) => ({ src: DIR + encodeURIComponent(x.file.split('/').pop()), title: String(x.title || prettify(x.file)) }));
    } else {
      try {
        const html = await (await fetch(DIR, { cache: 'no-store' })).text();
        const files = [...html.matchAll(/href="([^"?#]+)"/g)].map((m) => m[1]).filter((f) => EXT.test(f) && !f.includes('/'));
        tracks = [...new Set(files)].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))
          .map((f) => ({ src: DIR + f, title: prettify(f) }));
      } catch { tracks = []; }
    }
    player.classList.toggle('is-empty', !tracks.length);
    if (tracks.length) show(0); else relabel();
  }
  function relabel() {
    if (tracks.length) $('trackNum').textContent = `♪ ${ui('track')} ${pad(cur + 1)} / ${pad(tracks.length)}`;
    else { $('trackNum').textContent = '♪ —'; titleEl.textContent = ui('noTrack'); }
  }
  /* Lecture en flux direct : la piste démarre tout de suite (aucun téléchargement
     complet préalable, sinon « Play » semblait ne rien faire en ligne).
     Si le serveur ne gère pas les requêtes partielles (ex. python -m http.server),
     on bascule en arrière-plan sur une copie en mémoire pour que la barre de
     progression puisse quand même avancer dans le morceau. */
  let loadToken = 0, blobUrl = null, rangeOK = null;
  async function supportsRange(src) {
    if (rangeOK !== null) return rangeOK;
    try {
      const r = await fetch(src, { headers: { Range: 'bytes=0-1' }, cache: 'no-store' });
      rangeOK = r.status === 206;
      r.body?.cancel?.();
    } catch { rangeOK = true; }                         // en cas de doute : flux direct
    return rangeOK;
  }
  function show(i) {
    cur = (i + tracks.length) % tracks.length;
    const tr = tracks[cur], token = ++loadToken;
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    audio.src = tr.src;                                 // flux direct immédiat
    supportsRange(tr.src).then(async (ok) => {
      if (ok || token !== loadToken) return;
      try {
        const b = await (await fetch(tr.src)).blob();
        if (token !== loadToken) return;
        const t = audio.currentTime, wasPlaying = !audio.paused;
        blobUrl = URL.createObjectURL(b);
        audio.src = blobUrl;
        audio.currentTime = t;
        if (wasPlaying) audio.play().catch(() => {});
      } catch { /* on garde le flux direct */ }
    });
    relabel();
    titleEl.textContent = tr.title;
    $('trackBar').style.width = '0';
    titleBox.classList.remove('is-long');
    requestAnimationFrame(() => {
      if (titleEl.scrollWidth > titleBox.clientWidth) {
        // deux copies identiques (même padding) : -50 % du défilement = exactement une copie, pas de saut
        const copy = () => Object.assign(document.createElement('span'), { textContent: tr.title });
        titleEl.textContent = '';
        titleEl.append(copy(), copy());
        titleBox.style.setProperty('--dur', `${Math.max(6, tr.title.length * .35)}s`);
        titleBox.classList.add('is-long');
      }
    });
  }
  // play() est appelé directement dans le geste de l'utilisateur (sinon le navigateur bloque le son)
  async function play() {
    if (!tracks.length) return;
    try { await audio.play(); }
    catch (err) {
      if (err?.name === 'NotAllowedError') { player.classList.add('wants-tap'); return false; }   // son bloqué par le navigateur
      toast(ui('playErr'));
    }
    return !audio.paused;
  }
  const toggle = () => (audio.paused ? play() : audio.pause());
  function go(step) {
    if (!tracks.length) return;
    const was = !audio.paused;
    if (step < 0 && audio.currentTime > 3) { audio.currentTime = 0; return; }
    show(cur + step);
    if (was) play();
  }
  audio.addEventListener('play', () => { player.classList.remove('wants-tap'); player.classList.add('is-playing'); $('playBtn').setAttribute('aria-label', 'Pause'); errors = 0; });
  audio.addEventListener('pause', () => { player.classList.remove('is-playing'); $('playBtn').setAttribute('aria-label', 'Lecture'); });
  audio.addEventListener('ended', () => { show(cur + 1); play(); });
  audio.addEventListener('timeupdate', () => { if (audio.duration) $('trackBar').style.width = `${(audio.currentTime / audio.duration) * 100}%`; });
  audio.addEventListener('error', () => {
    if (!tracks.length || !audio.getAttribute('src')) return;
    toast(ui('playErr'));                               // fichier introuvable ou format non lu par ce navigateur
    if (++errors < tracks.length) { show(cur + 1); play(); }
  });
  player.querySelector('.player__bar').addEventListener('click', (e) => {
    if (!Number.isFinite(audio.duration) || !audio.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
  });
  $('playBtn').addEventListener('click', toggle);
  $('prevBtn').addEventListener('click', () => go(-1));
  $('nextBtn').addEventListener('click', () => go(1));

  /* volume : curseur, muet, molette, touches + / - / M */
  const range = $('volRange'), muteBtn = $('muteBtn');
  let lastVol = 60, volTimer = 0;
  function setVolume(v, { remember = true, silent = false } = {}) {
    v = Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 60)));
    audio.volume = v / 100;
    range.value = v; range.style.setProperty('--p', `${v}%`);
    player.dataset.vol = v === 0 ? 'mute' : v < 45 ? 'low' : 'high';
    player.dataset.level = v;
    muteBtn.setAttribute('aria-label', v === 0 ? 'Rétablir le son' : 'Couper le son');
    if (v > 0) lastVol = v;
    if (remember) try { localStorage.setItem('cv-volume', v); } catch {}
    if (silent) return;
    player.classList.add('is-vol-show');
    clearTimeout(volTimer); volTimer = setTimeout(() => player.classList.remove('is-vol-show'), 900);
  }
  range.addEventListener('input', () => setVolume(+range.value));
  muteBtn.addEventListener('click', () => setVolume(audio.volume > 0 ? 0 : lastVol));
  player.addEventListener('wheel', (e) => { e.preventDefault(); setVolume(audio.volume * 100 + (e.deltaY < 0 ? 5 : -5)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (state.view === 'intro' || e.ctrlKey || e.metaKey || e.altKey || e.target === range) return;
    if (e.key === '+' || e.key === '=') setVolume(audio.volume * 100 + 10);
    else if (e.key === '-' || e.key === '_') setVolume(audio.volume * 100 - 10);
    else if (e.key === 'm' || e.key === 'M') setVolume(audio.volume > 0 ? 0 : lastVol);
  });
  let saved = 60;
  try { const raw = localStorage.getItem('cv-volume'); if (raw !== null && Number.isFinite(+raw)) saved = +raw; } catch {}
  setVolume(saved, { remember: false, silent: true });

  const ready = load();

  /* AUTOPLAY
     1. On tente de lancer la musique dès le chargement.
     2. Si le navigateur bloque le son (règle des navigateurs : pas de son avant une
        interaction), le bouton Play pulse et la musique démarre au premier clic,
        toucher ou touche — y compris le geste qui passe l'intro.
     (Si ce premier geste vise le lecteur lui-même, on laisse ses boutons agir seuls :
      sinon « démarrage auto » + « Play » s'annulaient.) */
  let armed = true;
  const disarm = () => { armed = false; if (mutedAuto) return; removeEventListener('pointerdown', kick, true); removeEventListener('keydown', kick, true); };
  let mutedAuto = false, swallowPlayerClick = false;
  const kick = (e) => {
    if (mutedAuto) {                                     // la musique joue déjà en sourdine : on remet le son
      mutedAuto = false;
      audio.muted = false;
      player.classList.remove('wants-tap');
      if (audio.paused) play();
      if (e.target?.closest?.('.player')) swallowPlayerClick = true;   // ce clic ne doit pas mettre en pause
      disarm();
      return;
    }
    if (!armed) return;
    disarm();
    if (e.target?.closest?.('.player')) return;
    ready.then(play);
  };
  // évite que le clic qui réactive le son déclenche aussi pause / muet
  player.addEventListener('click', (e) => { if (swallowPlayerClick) { swallowPlayerClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', kick, true);
  addEventListener('keydown', kick, true);
  ready.then(async () => {
    if (!tracks.length) return disarm();
    if (await play()) return disarm();                   // autoplay avec son accepté
    // son bloqué par le navigateur : on lance quand même la musique EN SOURDINE dès l'ouverture
    // (toujours autorisé) ; le son s'active au premier clic, toucher ou touche.
    audio.muted = true;
    mutedAuto = true;
    player.classList.add('wants-tap');
    for (let k = 0; k < 4 && mutedAuto; k++) {          // réessaie si le chargement de la piste interrompt le démarrage
      try { await audio.play(); break; }
      catch (err) {
        if (err?.name !== 'AbortError') { mutedAuto = false; audio.muted = false; break; }
        await new Promise((r) => audio.addEventListener('canplay', r, { once: true }));
      }
    }
  });

  return { relabel };
})();

/* ---------- 9. Décor 3D (Three.js) ---------- */
const THREE_URL = './vendor/three.module.js';   // Three.js r170 auto-hébergé (licence MIT)
const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });
const world = { setMode() {}, playIntro() {} };   // remplacé quand Three.js est chargé
// résolue quand le décor 3D a produit sa première image (ou s'il est indisponible)
let resolveWorld; const worldReady = new Promise((r) => { resolveWorld = r; });

(async () => {
  let THREE;
  try { THREE = await import(/* @vite-ignore */ THREE_URL); }
  catch { console.warn('[CV] Three.js indisponible : décor 3D désactivé'); resolveWorld(); return; }

  const renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: true });
  // mobiles : résolution 3D réduite (fluidité + batterie)
  const SMALL = matchMedia('(max-width: 700px), (max-height: 500px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.25 : 1.75));
  renderer.setClearColor(0x07142b);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07142b, 30, 120);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  camera.position.set(0, 2.2, 14);

  // ciel
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; void main(){
      float h = clamp(vP.y * 1.4, 0., 1.);
      vec3 c = mix(vec3(.0,.33,.7), vec3(.03,.12,.33), smoothstep(0., .25, h));
      c = mix(c, vec3(.01,.04,.12), smoothstep(.25, 1., h));
      gl_FragColor = vec4(c, 1.); }`,
  })));

  // étoiles
  const sp = new Float32Array(2200 * 3);
  for (let i = 0; i < 2200; i++) {
    const a = Math.random() * Math.PI * 2, p = Math.random() * Math.PI * .45;
    sp.set([Math.cos(a) * Math.sin(p) * 180, Math.cos(p) * 180, Math.sin(a) * Math.sin(p) * 180 - 20], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xd4f6ff, size: .5, transparent: true, opacity: .8, fog: false }));
  scene.add(stars);

  // lune
  const mc = document.createElement('canvas'); mc.width = mc.height = 512;
  const g = mc.getContext('2d');
  const halo = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  halo.addColorStop(0, 'rgba(212,246,255,.55)'); halo.addColorStop(.35, 'rgba(41,230,255,.15)'); halo.addColorStop(1, 'rgba(41,230,255,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 512, 512);
  const disc = g.createRadialGradient(236, 236, 10, 256, 256, 92);
  disc.addColorStop(0, '#fff'); disc.addColorStop(.85, '#e6f8ff'); disc.addColorStop(1, '#bfe9ff');
  g.fillStyle = disc; g.beginPath(); g.arc(256, 256, 92, 0, Math.PI * 2); g.fill();
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mc), transparent: true, depthWrite: false, fog: false }));
  moon.scale.set(60, 60, 1); moon.position.set(14, 34, -150);
  scene.add(moon);

  // océan
  const oceanMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `uniform float uTime; varying float vH; varying vec3 vW;
      float w(vec2 p, vec2 d, float f, float s, float a){ return sin(dot(p, d) * f + uTime * s) * a; }
      void main(){ vec3 p = position;
        float h = w(p.xy, vec2(1.,.3), .18, 1.1, .45) + w(p.xy, vec2(-.4,1.), .27, 1.6, .25) + w(p.xy, vec2(.7,-.8), .6, 2.3, .08);
        p.z += h; vH = h; vec4 wp = modelMatrix * vec4(p,1.); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uTime; varying float vH; varying vec3 vW;
      void main(){
        if (!gl_FrontFacing) {
          // vue de dessous : surface lumineuse qui ondule (fenêtre de lumière)
          // reflets de lumière organiques (réseau de caustiques déformé), plus de grille de taches
          vec2 q = vW.xz * .32;
          float c1 = sin(q.x + sin(q.y * 1.3 + uTime * .55) * 1.8) * sin(q.y + sin(q.x * 1.1 - uTime * .45) * 1.8);
          float c2 = sin(q.x * 1.9 - uTime * .3 + sin(q.y * .9) * 2.2) * sin(q.y * 1.7 + uTime * .35);
          float caust = pow(1. - abs(c1), 7.) * .7 + pow(1. - abs(c2), 9.) * .4;
          float d = length(vW.xz - vec2(0., -20.));
          vec3 u = mix(vec3(.45,.85,.95), vec3(.0,.30,.52), smoothstep(5., 75., d));
          u += vec3(.65,1.,1.) * caust * .45 * (1. - smoothstep(15., 70., d));
          gl_FragColor = vec4(u, 1.); return;
        }
        vec3 c = mix(vec3(.01,.05,.15), vec3(.0,.42,.85), smoothstep(-.5,.8,vH));
        float lane = exp(-pow((vW.x - 4.9) * .18, 2.)) * smoothstep(10., -140., vW.z);
        float glint = smoothstep(.35, .7, vH + sin(vW.x * 3. + uTime * 2.) * .15);
        c += vec3(.75,.95,1.) * lane * (.25 + glint * 1.2);
        c += vec3(.16,.9,1.) * smoothstep(.55,.75,vH) * .35;
        c = mix(c, vec3(.04,.2,.48), smoothstep(20., 120., length(vW.xz)));
        gl_FragColor = vec4(c, 1.); }`,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 180, 180), oceanMat);
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -1.5;
  scene.add(ocean);

  /* ---------- sous l'océan ---------- */
  const UNDER_Y = -1.5;
  // fond marin avec caustiques animées
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vW;
      float c(vec2 p){ return abs(sin(p.x + sin(p.y * 1.3 + uTime * .7)) * sin(p.y + sin(p.x * 1.1 - uTime * .6))); }
      void main(){
        vec2 p = vW.xz * .25;
        float k = pow(1. - c(p), 6.) + pow(1. - c(p * 1.7 + 3.), 6.) * .6;
        vec3 col = vec3(.0,.08,.18) + vec3(.2,.85,1.) * k * .45;
        col = mix(col, vec3(.0,.13,.26), smoothstep(10., 70., length(vW.xz)));
        gl_FragColor = vec4(col, 1.); }`,
  });
  const seabed = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), floorMat);
  seabed.rotation.x = -Math.PI / 2; seabed.position.y = -26;
  scene.add(seabed);

  // rayons de lumière (god rays) qui ondulent
  const rc = document.createElement('canvas'); rc.width = 64; rc.height = 256;
  const rg = rc.getContext('2d');
  const grd = rg.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(180,245,255,.55)'); grd.addColorStop(1, 'rgba(180,245,255,0)');
  rg.fillStyle = grd; rg.fillRect(0, 0, 64, 256);
  const side = rg.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(.5, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
  rg.globalCompositeOperation = 'destination-out'; rg.fillStyle = side; rg.fillRect(0, 0, 64, 256);
  const rayTex = new THREE.CanvasTexture(rc);
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3 + Math.random() * 4, 34),
      new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(-24 + i * 6 + Math.random() * 3, UNDER_Y - 17, -16 - Math.random() * 26);
    m.rotation.z = -.25 + Math.random() * .1;
    m.userData = { k: i, base: .14 + Math.random() * .14 };
    scene.add(m); rays.push(m);
  }

  // bulles qui remontent
  const BN = 140, bp = new Float32Array(BN * 3);
  for (let i = 0; i < BN; i++) bp.set([(Math.random() - .5) * 40, UNDER_Y - 2 - Math.random() * 24, -4 - Math.random() * 40], i * 3);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  // textures rondes (sinon les particules s'affichent en petits carrés nets)
  function dotTexture(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    if (kind === 'bubble') {                 // bulle : contour clair + reflet, centre transparent
      const r = g.createRadialGradient(32, 32, 14, 32, 32, 30);
      r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.75, 'rgba(255,255,255,.35)');
      r.addColorStop(.9, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(24, 22, 4, 0, Math.PI * 2); g.fill();
    } else {                                 // lueur douce
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(c);
  }
  const bubbleMat = new THREE.PointsMaterial({ color: 0xd4f6ff, size: .42, map: dotTexture('bubble'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(bg, bubbleMat));

  // nuages : couche procédurale (bruit fractal) éclairée par la lune, qui dérive lentement.
  // Dessinée devant les étoiles et la lune (ordre de rendu) pour qu'ils passent derrière.
  const moonDir = new THREE.Vector3(14, 34, -150).normalize();
  const cloudMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uMoon: { value: moonDir } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uMoon; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0., a = .5; mat2 r = mat2(.8,.6,-.6,.8);
        for (int k = 0; k < 3; k++){ v += a * noise(p); p = r * p * 2.03 + 3.1; a *= .5; } return v; }
      // forme du nuage : grandes masses arrondies (peu d'octaves) + léger détail sur les bords
      float shape(vec2 p, vec2 w){ return fbm(p * .55 + w) * .88 + fbm(p * 1.9 - w * 1.4 + 7.3) * .14; }
      void main(){
        vec3 d = normalize(vP);
        if (d.y <= 0.0) discard;
        vec2 uv = d.xz / (d.y + .12) * 1.35;              // « plafond » de nuages, perspective vers l'horizon
        vec2 wind = vec2(uTime * .006, uTime * .002);
        float n = shape(uv, wind);
        float band = smoothstep(.0, .10, d.y) * (1. - smoothstep(.45, .85, d.y));
        n *= mix(.85, 1., band);
        if (n < .50) discard;
        // --- style anime (cel-shading), dans la DA du site ---
        vec2 toMoon = normalize(uMoon.xz) * .22;
        float nl = shape(uv + toMoon, wind);
        float lit = clamp((n - nl) * 3.2 + .45, 0., 1.);  // côté tourné vers la lune = éclairé
        float nearMoon = pow(max(dot(d, uMoon), 0.), 10.);
        lit = clamp(lit + nearMoon * .35, 0., 1.);
        // 3 aplats nets : ombre bleu nuit, ton bleu électrique, lumière glace
        vec3 cShadow = vec3(.04, .11, .27), cMid = vec3(.05, .38, .78), cLight = vec3(.78, .95, 1.);
        vec3 col = lit < .42 ? cShadow : (lit < .70 ? cMid : cLight);

        // contour : silhouette nette + fin liseré cyan à l'extérieur uniquement
        float body = smoothstep(.560, .566, n);
        float rim = smoothstep(.548, .553, n) - body;
        col = mix(col, vec3(.16, .90, 1.), clamp(rim, 0., 1.));
        float alpha = max(body * .97, rim * .95) * band;
        if (alpha < .01) discard;
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const cloudLayer = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), cloudMat);
  cloudLayer.renderOrder = 3;
  stars.renderOrder = 1; moon.renderOrder = 2;
  scene.add(cloudLayer);

  // particules lumineuses qui montent
  const FN = 260, fp = new Float32Array(FN * 3);
  for (let i = 0; i < FN; i++) fp.set([(Math.random() - .5) * 60, Math.random() * 20 - 1, -Math.random() * 60], i * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: 0x29e6ff, size: .3, map: dotTexture('glow'), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));

  // cadrages : au-dessus de l'eau (menu) / sous l'eau (pages)
  const SHOTS = {
    above: { pos: new THREE.Vector3(0, 2.2, 14), look: new THREE.Vector3(0, 3, -40) },
  };
  // un angle de caméra différent pour chaque catégorie (sous l'eau)
  const UNDER = [
    { pos: [0, -11, 12],   look: [0, -6, -40] },    // Profil : face, regard vers le large
    { pos: [-14, -9, 6],   look: [10, -4, -36] },   // Projets : travelling latéral depuis la gauche
    { pos: [12, -16, 8],   look: [-8, 2, -30] },    // Compétences : contre-plongée vers la surface
    { pos: [0, -6, 4],     look: [4, -24, -30] },   // Parcours : plongée vers le fond marin
    { pos: [16, -12, 16],  look: [-6, -9, -28] },   // Contact : trois-quarts depuis la droite
    { pos: [-6, -20, 10],  look: [6, -2, -20] },    // Autre : du fond, regard vers les rayons
  ].map((v) => ({ pos: new THREE.Vector3(...v.pos), look: new THREE.Vector3(...v.look) }));
  let shot = SHOTS.above, speed = .035, lookSpeed = .08;
  const base = shot.pos.clone(), look = shot.look.clone(), lookGoal = shot.look.clone(), want = new THREE.Vector3();
  const fogAbove = new THREE.Color(0x07142b), fogUnder = new THREE.Color(0x00315c), tmpC = new THREE.Color();
  // Redimensionnement : seulement si la taille change vraiment (la barre d'adresse mobile
  // déclenche des « resize » en rafale ; chaque setSize vide le tampon → image noire),
  // regroupé sur une frame, puis rendu immédiat pour ne jamais afficher un tampon vide.
  let rw = 0, rh = 0, rq = 0;
  function resize() {
    rq = 0;
    const w = innerWidth, h = innerHeight;
    if (w === rw && Math.abs(h - rh) < 2) return;
    rw = w; rh = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  addEventListener('resize', () => { if (!rq) rq = requestAnimationFrame(resize); });
  resize();

  // Compile tous les shaders dès le chargement (pendant l'intro) : sinon le fond marin,
  // vu seulement depuis certains angles (Parcours), était compilé en pleine transition
  // → une image figée d'environ 300 ms.
  renderer.compile(scene, camera);

  const clock = new THREE.Clock();
  let lastT = 0;
  // interpolation indépendante de la fréquence d'écran (même vitesse à 60 Hz et 120 Hz)
  const ease = (s, dt) => 1 - Math.pow(1 - s, dt * 60);
  const loop = () => {
    const tt = clock.getElapsedTime();
    const dt = Math.min(.1, tt - lastT); lastT = tt;
    oceanMat.uniforms.uTime.value = tt;
    base.lerp(shot.pos, ease(speed, dt)); lookGoal.lerp(shot.look, ease(speed, dt));
    want.set(base.x + Math.sin(tt * .05) * 1.2 + pointer.x * 2, base.y + Math.sin(tt * .6) * .15 - pointer.y * 1.2, base.z + Math.cos(tt * .04) * .6);
    camera.position.lerp(want, ease(.08, dt));
    look.lerp(lookGoal, ease(lookSpeed, dt));
    camera.lookAt(look);

    // 0 = hors de l'eau, 1 = immergé : brouillard, couleur, rayons, bulles
    const uw = THREE.MathUtils.clamp((UNDER_Y + .3 - camera.position.y) / 2.5, 0, 1);
    tmpC.copy(fogAbove).lerp(fogUnder, uw);
    scene.fog.color.copy(tmpC); renderer.setClearColor(tmpC);
    scene.fog.near = 30 - 28 * uw; scene.fog.far = 120 - 70 * uw;
    floorMat.uniforms.uTime.value = tt;
    rays.forEach((r) => {
      r.material.opacity = uw * (r.userData.base + Math.sin(tt * .8 + r.userData.k) * .06);
      r.rotation.z = -.2 + Math.sin(tt * .3 + r.userData.k) * .05;
    });
    bubbleMat.opacity = uw * .85;
    if (uw > 0) {
      const b = bg.attributes.position;
      for (let i = 0; i < BN; i++) {
        let y = b.getY(i) + .03 + (i % 5) * .006;
        if (y > UNDER_Y - .3) y = UNDER_Y - 26;
        b.setY(i, y); b.setX(i, b.getX(i) + Math.sin(tt * 2 + i) * .004);
      }
      b.needsUpdate = true;
    }
    cloudMat.uniforms.uTime.value = tt;
    const a = fg.attributes.position;
    for (let i = 0; i < FN; i++) { let y = a.getY(i) + .012; if (y > 20) y = -1; a.setY(i, y); }
    a.needsUpdate = true;
    stars.rotation.y = tt * .004;
    renderer.render(scene, camera);
    resolveWorld();                                     // 1re image prête
  };
  const apply = () => renderer.setAnimationLoop(document.hidden ? null : loop);
  // menu : au-dessus de l'océan · pages : plongée sous la surface
  // Changement de cadrage = COUPE franche, faite pendant que la transition couvre l'écran.
  // (Avant : la caméra traversait lentement la surface → les vagues passaient devant
  //  l'objectif en boucle et l'écran clignotait entre ciel sombre et surface claire.)
  // Un léger recul + décalage garde un petit mouvement d'arrivée, loin de la surface.
  world.setMode = (m, i = 0) => {
    const next = m === 'under' ? UNDER[i % UNDER.length] : SHOTS.above;
    // fin naturelle de l'intro : la caméra est déjà presque arrivée → on continue sans coupe
    if (next === shot) { speed = .06; lookSpeed = .08; lookGoal.copy(shot.look); return; }   // même cadrage : on accélère, jamais de coupe
    shot = next; lookSpeed = .08;
    const settle = m === 'under' ? [0, -1.2, 2.5] : [0, .8, 2.5];
    base.copy(shot.pos).add(new THREE.Vector3(...settle));
    camera.position.copy(base);
    look.copy(shot.look); lookGoal.copy(shot.look);
    speed = .06;
  };
  // INTRO : la caméra part haut au-dessus de l'océan, regard vers la mer,
  // puis plonge vers l'horizon et se relève face à la lune (= cadrage du menu).
  world.playIntro = () => {
    shot = SHOTS.above;
    base.set(-10, 30, 44); camera.position.copy(base);
    look.set(4, -14, -50); lookGoal.copy(look);
    speed = .016; lookSpeed = .03;
    setTimeout(() => lookGoal.copy(SHOTS.above.look), 500);   // le regard se lève vers la lune
  };
  document.addEventListener('visibilitychange', apply);
  apply();
})();

/* ---------- 10. Démarrage ---------- */
// polices préchargées pendant l'intro (2,6 s) : aucune page ne s'ouvre avec une police de repli
const fontsReady = Promise.allSettled(['400 15px Inter', '500 15px Inter', '600 15px Inter', '800 15px "Barlow Condensed"', '900 15px "Barlow Condensed"',
  'italic 800 15px "Barlow Condensed"', 'italic 900 15px "Barlow Condensed"'].map((f) => document.fonts.load(f, 'Aé’·')));
renderStatic();
tickHud(); setInterval(tickHud, 10_000);

/* L'intro ne démarre qu'une fois tout prêt (polices + décor 3D rendu une 1re fois).
   Avant : au premier chargement, l'intro tournait pendant que les polices changeaient
   et que la 3D se compilait → textes qui sautent, images figées, transitions saccadées.
   Garde-fou : on démarre quand même au bout de 6 s (connexion très lente). */
Promise.race([
  Promise.all([fontsReady, document.fonts.ready, worldReady]),
  new Promise((r) => setTimeout(r, 6000)),
]).then(() => requestAnimationFrame(() => {
  world.playIntro();
  document.body.classList.remove('is-loading');
  introTimer = setTimeout(endIntro, INTRO_MS);
}));
