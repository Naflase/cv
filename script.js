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
// version anglaise (site en EN) ; si elle manque, on propose la version française
const CV_PDF_EN = ['cv/CV-EN.pdf', 'cv/CV-en.pdf', 'cv/Resume.pdf', 'cv/CV-Minh-Phuc-Tran-EN.pdf'];
// On cherche le PDF UNE fois au chargement : le bouton devient ensuite un vrai lien de
// téléchargement (aucune attente réseau au moment du clic → jamais bloqué, Safari/iOS compris).
let pdfFr = null, pdfEn = null, pdfUrl = null;
const firstFound = async (list) => {
  for (const path of list) {
    const url = encodeURI(path);
    try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); if (r.ok) return url; } catch {}
  }
  return null;
};
// PDF selon la langue du site (EN → version anglaise si présente)
function syncPdf() {
  const en = typeof state !== 'undefined' && state.lang === 'en';
  pdfUrl = (en && pdfEn) || pdfFr || pdfEn;
  const name = en && pdfEn ? 'Resume-Minh-Phuc-Tran-EN.pdf' : 'CV-Minh-Phuc-Tran.pdf';
  document.querySelectorAll('a.opt[data-act="pdf"]').forEach((a) => { if (pdfUrl) { a.href = pdfUrl; a.download = name; } });
}
const pdfReady = (async () => {
  [pdfFr, pdfEn] = await Promise.all([firstFound(CV_PDF), firstFound(CV_PDF_EN)]);
  syncPdf();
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
// projets de mathématiques Epitech (tous réalisés, en Python)
const MATHS = [
  { name: "101pong", topic: {"fr": "Géométrie vectorielle", "en": "Vector geometry"}, desc: {"fr": "Trajectoire d’une balle en 3D : vecteur vitesse, position et angle d’incidence.", "en": "Trajectory of a 3D ball: velocity vector, position and angle of incidence."}, skills: [{"fr": "Calcul vectoriel 3D", "en": "3D vector calculus"}, {"fr": "Modélisation de trajectoires", "en": "Trajectory modelling"}, {"fr": "Trigonométrie", "en": "Trigonometry"}] },
  { name: "102architect", topic: {"fr": "Algèbre linéaire", "en": "Linear algebra"}, desc: {"fr": "Transformations 2D (translation, homothétie, rotation, symétrie) par matrices.", "en": "2D transformations (translation, scaling, rotation, reflection) using matrices."}, skills: [{"fr": "Matrices de transformation", "en": "Transformation matrices"}, {"fr": "Géométrie 2D", "en": "2D geometry"}, {"fr": "Composition de transformations", "en": "Transform composition"}] },
  { name: "103cipher", topic: {"fr": "Algèbre linéaire", "en": "Linear algebra"}, desc: {"fr": "Chiffrement et déchiffrement de messages par produit et inversion de matrices.", "en": "Message encryption and decryption through matrix product and inversion."}, skills: [{"fr": "Calcul matriciel", "en": "Matrix calculus"}, {"fr": "Inversion de matrices", "en": "Matrix inversion"}, {"fr": "Chiffrement de Hill", "en": "Hill cipher"}] },
  { name: "104intersection", topic: {"fr": "Géométrie analytique", "en": "Analytic geometry"}, desc: {"fr": "Intersection d’une droite avec une sphère, un cylindre ou un cône.", "en": "Intersection of a line with a sphere, a cylinder or a cone."}, skills: [{"fr": "Géométrie analytique 3D", "en": "3D analytic geometry"}, {"fr": "Équations du second degré", "en": "Quadratic equations"}, {"fr": "Lancer de rayons", "en": "Ray casting"}] },
  { name: "105torus", topic: {"fr": "Analyse numérique", "en": "Numerical analysis"}, desc: {"fr": "Racines d’un polynôme de degré 4 (tore) par bissection, Newton et sécante.", "en": "Roots of a degree-4 polynomial (torus) via bisection, Newton and secant methods."}, skills: [{"fr": "Résolution numérique d’équations", "en": "Numerical root finding"}, {"fr": "Méthode de Newton", "en": "Newton’s method"}, {"fr": "Convergence et précision", "en": "Convergence & precision"}] },
  { name: "106bombyx", topic: {"fr": "Systèmes dynamiques", "en": "Dynamical systems"}, desc: {"fr": "Évolution d’une population par la suite logistique et ses points de bifurcation.", "en": "Population growth modelled by the logistic sequence and its bifurcations."}, skills: [{"fr": "Suites récurrentes", "en": "Recurrence sequences"}, {"fr": "Systèmes dynamiques", "en": "Dynamical systems"}, {"fr": "Modélisation de population", "en": "Population modelling"}] },
  { name: "107transfer", topic: {"fr": "Modélisation de systèmes", "en": "System modelling"}, desc: {"fr": "Fonction de transfert d’un circuit : produit de polynômes et évaluation sur [0, 1].", "en": "Circuit transfer function: polynomial product and evaluation over [0, 1]."}, skills: [{"fr": "Calcul polynomial", "en": "Polynomial arithmetic"}, {"fr": "Schéma de Horner", "en": "Horner’s method"}, {"fr": "Fonctions de transfert", "en": "Transfer functions"}] },
  { name: "108trigo", topic: {"fr": "Algèbre linéaire", "en": "Linear algebra"}, desc: {"fr": "Calcul de fonctions trigonométriques et exponentielle de matrices par développement en série.", "en": "Matrix exponential and trigonometric functions computed by series expansion."}, skills: [{"fr": "Exponentielle de matrices", "en": "Matrix exponential"}, {"fr": "Séries de Taylor", "en": "Taylor series"}, {"fr": "Calcul matriciel", "en": "Matrix calculus"}] },
  { name: "109titration", topic: {"fr": "Analyse numérique", "en": "Numerical analysis"}, desc: {"fr": "Dosage acido-basique : dérivées numériques et point d’équivalence par interpolation.", "en": "Acid-base titration: numerical derivatives and equivalence point by interpolation."}, skills: [{"fr": "Dérivation numérique", "en": "Numerical differentiation"}, {"fr": "Interpolation", "en": "Interpolation"}, {"fr": "Analyse de données expérimentales", "en": "Experimental data analysis"}] },
  { name: "110borwein", topic: {"fr": "Intégration numérique", "en": "Numerical integration"}, desc: {"fr": "Intégrales de Borwein calculées par les méthodes des rectangles, trapèzes et Simpson.", "en": "Borwein integrals computed with the midpoint, trapezoid and Simpson rules."}, skills: [{"fr": "Intégration numérique", "en": "Numerical integration"}, {"fr": "Méthode de Simpson", "en": "Simpson’s rule"}, {"fr": "Analyse d’erreur", "en": "Error analysis"}] },
  { name: "201yams", topic: {"fr": "Probabilités", "en": "Probability"}, desc: {"fr": "Probabilité d’obtenir une combinaison au Yams avec cinq dés, selon les dés conservés.", "en": "Probability of reaching a Yams combination with five dice, given the dice kept."}, skills: [{"fr": "Probabilités combinatoires", "en": "Combinatorial probability"}, {"fr": "Loi binomiale", "en": "Binomial distribution"}, {"fr": "Dénombrement", "en": "Counting"}] },
  { name: "202unsold", topic: {"fr": "Probabilités", "en": "Probability"}, desc: {"fr": "Loi conjointe de deux variables : lois marginales, espérance, variance et covariance.", "en": "Joint law of two variables: marginal laws, expectation, variance and covariance."}, skills: [{"fr": "Lois jointes et marginales", "en": "Joint & marginal laws"}, {"fr": "Espérance et variance", "en": "Expectation & variance"}, {"fr": "Covariance", "en": "Covariance"}] },
  { name: "203hotline", topic: {"fr": "Lois de probabilité", "en": "Probability distributions"}, desc: {"fr": "Charge d’une hotline : probabilité d’appels simultanés par loi binomiale et de Poisson.", "en": "Hotline load: probability of simultaneous calls with binomial and Poisson laws."}, skills: [{"fr": "Loi binomiale", "en": "Binomial distribution"}, {"fr": "Loi de Poisson", "en": "Poisson distribution"}, {"fr": "Optimisation du calcul", "en": "Computation optimisation"}] },
  { name: "204ducks", topic: {"fr": "Statistiques", "en": "Statistics"}, desc: {"fr": "Loi de retour de canards : densité, espérance, écart-type et probabilités cumulées.", "en": "Duck return law: density, expectation, standard deviation and cumulative probabilities."}, skills: [{"fr": "Lois continues", "en": "Continuous distributions"}, {"fr": "Densité et fonction de répartition", "en": "Density & CDF"}, {"fr": "Moments statistiques", "en": "Statistical moments"}] },
  { name: "205IQ", topic: {"fr": "Probabilités", "en": "Probability"}, desc: {"fr": "Loi normale appliquée au quotient intellectuel : densité et probabilité sur un intervalle.", "en": "Normal distribution applied to IQ: density and probability over an interval."}, skills: [{"fr": "Loi normale", "en": "Normal distribution"}, {"fr": "Intégration numérique", "en": "Numerical integration"}, {"fr": "Probabilités sur intervalle", "en": "Interval probabilities"}] },
  { name: "206neutrinos", topic: {"fr": "Statistiques", "en": "Statistics"}, desc: {"fr": "Statistiques en flux continu sur des mesures : moyenne, écart-type, moyenne harmonique.", "en": "Streaming statistics on measurements: mean, standard deviation, harmonic mean."}, skills: [{"fr": "Statistiques en flux", "en": "Streaming statistics"}, {"fr": "Moyennes (arithmétique, harmonique, quadratique)", "en": "Means (arithmetic, harmonic, RMS)"}, {"fr": "Écart-type", "en": "Standard deviation"}] },
  { name: "207demography", topic: {"fr": "Statistiques", "en": "Statistics"}, desc: {"fr": "Projection démographique par régression linéaire sur les données de population par pays.", "en": "Population forecasting by linear regression on country demographic data."}, skills: [{"fr": "Régression linéaire", "en": "Linear regression"}, {"fr": "Moindres carrés", "en": "Least squares"}, {"fr": "Analyse de données", "en": "Data analysis"}] },
  { name: "208dowels", topic: {"fr": "Statistiques inférentielles", "en": "Inferential statistics"}, desc: {"fr": "Test du χ² d’adéquation : des tourillons suivent-ils une loi binomiale ?", "en": "Chi-squared goodness-of-fit test: do dowels follow a binomial law?"}, skills: [{"fr": "Test du χ²", "en": "Chi-squared test"}, {"fr": "Ajustement de loi", "en": "Distribution fitting"}, {"fr": "Tests d’hypothèse", "en": "Hypothesis testing"}] },
  { name: "209poll", topic: {"fr": "Statistiques inférentielles", "en": "Inferential statistics"}, desc: {"fr": "Intervalle de confiance d’un sondage d’opinion avec correction de population finie.", "en": "Poll confidence interval with a finite-population correction."}, skills: [{"fr": "Intervalles de confiance", "en": "Confidence intervals"}, {"fr": "Échantillonnage", "en": "Sampling"}, {"fr": "Statistiques inférentielles", "en": "Inferential statistics"}] },
  { name: "301dannon", topic: {"fr": "Complexité algorithmique", "en": "Algorithmic complexity"}, desc: {"fr": "Comparaison de tris par nombre de comparaisons : complexité en temps de cinq algorithmes.", "en": "Sorting comparison by number of comparisons: time complexity of five algorithms."}, skills: [{"fr": "Algorithmes de tri", "en": "Sorting algorithms"}, {"fr": "Complexité algorithmique", "en": "Algorithmic complexity"}, {"fr": "Analyse comparative", "en": "Benchmarking"}] },
  { name: "302separation", topic: {"fr": "Théorie des graphes", "en": "Graph theory"}, desc: {"fr": "Six degrés de séparation sur un réseau social : matrices d’adjacence et plus courts chemins.", "en": "Six degrees of separation in a social network: adjacency matrices and shortest paths."}, skills: [{"fr": "Théorie des graphes", "en": "Graph theory"}, {"fr": "Matrices d’adjacence", "en": "Adjacency matrices"}, {"fr": "Plus courts chemins", "en": "Shortest paths"}] },
  { name: "303make", topic: {"fr": "Théorie des graphes", "en": "Graph theory"}, desc: {"fr": "Graphe de dépendances d’un Makefile : matrice d’adjacence et ordonnancement de compilation.", "en": "Makefile dependency graph: adjacency matrix and build ordering."}, skills: [{"fr": "Graphes de dépendances", "en": "Dependency graphs"}, {"fr": "Tri topologique", "en": "Topological sort"}, {"fr": "Ordonnancement", "en": "Scheduling"}] },
  { name: "304pacman", topic: {"fr": "Théorie des graphes", "en": "Graph theory"}, desc: {"fr": "Plus court chemin d’un fantôme de Pacman sur une grille avec l’algorithme de Dijkstra.", "en": "Shortest path for a Pacman ghost on a grid using Dijkstra’s algorithm."}, skills: [{"fr": "Algorithme de Dijkstra", "en": "Dijkstra’s algorithm"}, {"fr": "Recherche de chemin", "en": "Pathfinding"}, {"fr": "Parcours de graphes", "en": "Graph traversal"}] },
  { name: "305construction", topic: {"fr": "Recherche opérationnelle", "en": "Operations research"}, desc: {"fr": "Ordonnancement d’un chantier par la méthode MPM : dates au plus tôt, au plus tard et Gantt.", "en": "Construction scheduling with the MPM method: earliest and latest dates and Gantt chart."}, skills: [{"fr": "Méthode MPM / PERT", "en": "MPM / PERT method"}, {"fr": "Chemin critique", "en": "Critical path"}, {"fr": "Planification de projet", "en": "Project planning"}] },
  { name: "306radiator", topic: {"fr": "Analyse numérique", "en": "Numerical analysis"}, desc: {"fr": "Température d’une pièce chauffée par un radiateur : équation de la chaleur par différences finies.", "en": "Room temperature with a radiator: heat equation solved by finite differences."}, skills: [{"fr": "Équation de la chaleur", "en": "Heat equation"}, {"fr": "Différences finies", "en": "Finite differences"}, {"fr": "Systèmes linéaires", "en": "Linear systems"}] },
  { name: "307multigrains", topic: {"fr": "Programmation linéaire", "en": "Linear programming"}, desc: {"fr": "Optimisation de la production de céréales sous contraintes par la méthode du simplexe.", "en": "Grain production optimised under constraints using the simplex method."}, skills: [{"fr": "Programmation linéaire", "en": "Linear programming"}, {"fr": "Méthode du simplexe", "en": "Simplex method"}, {"fr": "Optimisation sous contraintes", "en": "Constrained optimisation"}] },
  { name: "308reedpipes", topic: {"fr": "Interpolation numérique", "en": "Numerical interpolation"}, desc: {"fr": "Profil d’un tuyau d’orgue par interpolation en splines cubiques et système linéaire.", "en": "Reed pipe profile through cubic spline interpolation and a linear system."}, skills: [{"fr": "Splines cubiques", "en": "Cubic splines"}, {"fr": "Interpolation", "en": "Interpolation"}, {"fr": "Systèmes linéaires", "en": "Linear systems"}] },
  { name: "309pollution", topic: {"fr": "Interpolation numérique", "en": "Numerical interpolation"}, desc: {"fr": "Lissage de relevés de pollution par surfaces de Bézier et estimation en un point.", "en": "Smoothing of pollution readings with Bézier surfaces and estimation at a point."}, skills: [{"fr": "Courbes et surfaces de Bézier", "en": "Bézier curves & surfaces"}, {"fr": "Interpolation 2D", "en": "2D interpolation"}, {"fr": "Estimation de données", "en": "Data estimation"}] },
];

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
  { name: 'EIP · LostHaven', stack: 'Godot 4 · GDScript', src: 'Epitech', link: null,
    desc: { fr: 'Jeu : RPG tactique rogue-lite (projet de fin d’études en équipe). Rôle : design en code, interfaces de jeu et systèmes.',
            en: 'Game: rogue-lite tactical RPG (Epitech end-of-studies team project). Role: code-driven design, game UI and systems.' },
    skills: [
      { fr: 'Développement Godot 4 / GDScript', en: 'Godot 4 / GDScript development' },
      { fr: 'Conception d’interfaces de jeu (UI/UX)', en: 'Game UI/UX design' },
      { fr: 'Intégration d’interfaces en code', en: 'Code-driven UI implementation' },
      { fr: 'Architecture de scènes et composants réutilisables', en: 'Scene architecture & reusable components' },
      { fr: 'Programmation événementielle (signaux)', en: 'Event-driven programming (signals)' },
      { fr: 'Synchronisation UI et données de jeu en temps réel', en: 'Real-time UI / game-state synchronisation' },
      { fr: 'Design de systèmes de jeu', en: 'Game systems design' },
      { fr: 'Génération procédurale', en: 'Procedural content generation' },
      { fr: 'Persistance des données (sauvegarde et restauration)', en: 'Data persistence (save & recovery)' },
      { fr: 'Assurance qualité et plans de tests', en: 'QA & test planning' },
      { fr: 'Développement agile en équipe', en: 'Agile team development' },
      { fr: 'Livraison d’une version bêta (itch.io)', en: 'Beta release delivery (itch.io)' },
    ] },
  // projets Epitech : descriptions et compétences d’après les sujets officiels
  { name: "Raytracer", stack: "C++ · Ray tracing · Plugins · Programmation orientée objet", src: 'Epitech', link: null,
    desc: {"fr": "Moteur de rendu par lancer de rayons en C++, avec scène décrite en fichier de configuration et primitives et lumières en plugins.", "en": "C++ ray tracing renderer with a configuration-file scene description and primitives and lights loaded as plugins."},
    skills: [
      {"fr": "Rendu par lancer de rayons (intersections, ombres, réflexions)", "en": "Ray tracing rendering (intersections, shadows, reflections)"},
      {"fr": "Mathématiques 3D (vecteurs, matrices, transformations)", "en": "3D mathematics (vectors, matrices, transformations)"},
      {"fr": "Architecture plugin (bibliothèques dynamiques)", "en": "Plugin architecture (dynamic libraries)"},
      {"fr": "Patrons de conception (Factory, Composite, Builder)", "en": "Design patterns (Factory, Composite, Builder)"},
      {"fr": "Analyse de fichiers de configuration de scène", "en": "Scene configuration file parsing"},
      {"fr": "Optimisation des performances de rendu", "en": "Rendering performance optimization"},
      {"fr": "Conception orientée objet en C++ moderne", "en": "Object-oriented design in modern C++"},
    ] },
  { name: "Arcade", stack: "C++ · Bibliothèques dynamiques (dlopen) · SDL2 · ncurses", src: 'Epitech', link: null,
    desc: {"fr": "Plateforme de jeux rétro en C++ dont les moteurs graphiques et les jeux sont des bibliothèques dynamiques chargées à l’exécution.", "en": "Retro gaming platform in C++ where graphics backends and games are dynamic libraries loaded at runtime."},
    skills: [
      {"fr": "Architecture plugin (dlopen / dlsym, bibliothèques dynamiques)", "en": "Plugin architecture (dlopen / dlsym, dynamic libraries)"},
      {"fr": "Conception d’interfaces génériques et polymorphisme", "en": "Generic interface design and polymorphism"},
      {"fr": "Découplage logique de jeu et rendu graphique", "en": "Decoupling game logic from rendering"},
      {"fr": "Programmation graphique (ncurses, SDL2, SFML)", "en": "Graphics programming (ncurses, SDL2, SFML)"},
      {"fr": "Gestion des événements et boucle de jeu", "en": "Event handling and game loop"},
      {"fr": "Encapsulation RAII de bibliothèques C", "en": "RAII encapsulation of C libraries"},
      {"fr": "Sauvegarde et classement des scores", "en": "Score persistence and leaderboard"},
    ] },
  { name: "Zappy", stack: "C · C++ · Serveur TCP · poll/select · IA · Protocole texte", src: 'Epitech', link: null,
    desc: {"fr": "Jeu en réseau multi-équipes : serveur C, client graphique et IA autonomes communiquant par un protocole TCP texte.", "en": "Multi-team network game: a C server, a graphical client and autonomous AI clients talking over a text-based TCP protocol."},
    skills: [
      {"fr": "Programmation réseau TCP / poll (multiplexage de clients)", "en": "TCP network programming / poll (client multiplexing)"},
      {"fr": "Conception d’un serveur de jeu à tick temporel", "en": "Time-based game server design"},
      {"fr": "Conception et implémentation d’un protocole applicatif", "en": "Application protocol design and implementation"},
      {"fr": "Intelligence artificielle de joueur autonome", "en": "Autonomous player AI"},
      {"fr": "Client graphique 3D synchronisé avec le serveur", "en": "3D graphical client synchronized with the server"},
      {"fr": "Gestion de projet en équipe (trois binaires)", "en": "Team project management (three binaries)"},
      {"fr": "Gestion mémoire et robustesse en C", "en": "Memory management and robustness in C"},
    ] },
  { name: "R-Type", stack: "C++ · Architecture ECS · SFML · TCP/UDP · Multithreading · CMake", src: 'Epitech', link: null,
    desc: {"fr": "Jeu de tir horizontal en réseau, avec serveur multithread, client graphique et moteur de jeu maison basé sur une architecture ECS.", "en": "Networked horizontal shoot’em up with a multithreaded server, a graphical client and a custom ECS-based game engine."},
    skills: [
      {"fr": "Architecture de moteur de jeu (ECS)", "en": "Game engine architecture (ECS)"},
      {"fr": "Programmation réseau client-serveur (UDP / TCP)", "en": "Client-server network programming (UDP / TCP)"},
      {"fr": "Serveur multithread et synchronisation", "en": "Multithreaded server and synchronization"},
      {"fr": "Conception de protocole binaire", "en": "Binary protocol design"},
      {"fr": "Build cross-plateforme (CMake, gestionnaire de paquets)", "en": "Cross-platform build (CMake, package manager)"},
      {"fr": "CI/CD, documentation et workflow Git", "en": "CI/CD, documentation and Git workflow"},
      {"fr": "Développement graphique 2D (rendu, sprites, audio)", "en": "2D graphics development (rendering, sprites, audio)"},
    ] },
  { name: "The Plazza", stack: "C++ · Processus · Threads POSIX · IPC · Mutex", src: 'Epitech', link: null,
    desc: {"fr": "Simulation de pizzeria concurrente : réception interactive, cuisines en processus, cuisiniers en threads et communication inter-processus.", "en": "Concurrent pizzeria simulation: interactive reception, kitchens as processes, cooks as threads and inter-process communication."},
    skills: [
      {"fr": "Concurrence (threads, mutex, variables de condition)", "en": "Concurrency (threads, mutexes, condition variables)"},
      {"fr": "Multiprocessus (fork) et communication inter-processus", "en": "Multiprocessing (fork) and inter-process communication"},
      {"fr": "Répartition de charge entre cuisines", "en": "Load balancing across kitchens"},
      {"fr": "Analyse syntaxique d’une grammaire de commandes", "en": "Command grammar parsing"},
      {"fr": "Gestion de stocks avec réapprovisionnement périodique", "en": "Stock management with periodic replenishment"},
      {"fr": "Conception orientée objet en C++", "en": "Object-oriented design in C++"},
    ] },
  { name: "Neural Network", stack: "Python · Réseaux de neurones · Apprentissage supervisé", src: 'Epitech', link: null,
    desc: {"fr": "Réseau de neurones écrit en Python sans bibliothèque d’apprentissage, entraîné pour analyser des positions d’échecs.", "en": "Neural network written in Python without ML libraries, trained to analyze chess positions."},
    skills: [
      {"fr": "Implémentation d’un réseau de neurones from scratch", "en": "From-scratch neural network implementation"},
      {"fr": "Rétropropagation et descente de gradient", "en": "Backpropagation and gradient descent"},
      {"fr": "Préparation et normalisation de jeux de données", "en": "Dataset preparation and normalization"},
      {"fr": "Entraînement, validation et évaluation de modèles", "en": "Model training, validation and evaluation"},
      {"fr": "Sérialisation et chargement de modèles", "en": "Model serialization and loading"},
      {"fr": "Analyse de positions d’échecs (notation FEN)", "en": "Chess position analysis (FEN notation)"},
    ] },
  { name: "Gomoku", stack: "Python · Minimax · Élagage alpha-bêta · Protocole Piskvork", src: 'Epitech', link: null,
    desc: {"fr": "Bot de Gomoku en Python sur plateau 20×20, basé sur minimax avec élagage alpha-bêta et un protocole Piskvork, 5 s par coup.", "en": "Python Gomoku bot on a 20x20 board using minimax with alpha-beta pruning and the Piskvork protocol, 5 s per move."},
    skills: [
      {"fr": "Algorithmes de jeu (minimax, élagage alpha-bêta)", "en": "Game algorithms (minimax, alpha-beta pruning)"},
      {"fr": "Fonction d’évaluation heuristique de plateau", "en": "Heuristic board evaluation function"},
      {"fr": "Optimisation sous contraintes de temps et de mémoire", "en": "Optimization under time and memory constraints"},
      {"fr": "Implémentation d’un protocole d’entrée/sortie standard", "en": "Standard I/O protocol implementation"},
      {"fr": "Représentation efficace de l’état du jeu", "en": "Efficient game state representation"},
      {"fr": "Tests contre des bots tiers", "en": "Benchmarking against third-party bots"},
    ] },
  { name: "Cryptography", stack: "Python · Chiffrement · RSA · Arithmétique modulaire", src: 'Epitech', link: null,
    desc: {"fr": "Outils de cryptographie en Python implémentant chiffrement et déchiffrement par algorithmes classiques et à clé publique.", "en": "Python cryptography tools implementing encryption and decryption with classical and public-key algorithms."},
    skills: [
      {"fr": "Cryptographie à clé publique (RSA)", "en": "Public-key cryptography (RSA)"},
      {"fr": "Arithmétique modulaire et nombres premiers", "en": "Modular arithmetic and prime numbers"},
      {"fr": "Chiffrements symétriques et classiques", "en": "Symmetric and classical ciphers"},
      {"fr": "Manipulation d’octets et encodages", "en": "Byte manipulation and encodings"},
      {"fr": "Cryptanalyse élémentaire", "en": "Basic cryptanalysis"},
      {"fr": "Interface en ligne de commande en Python", "en": "Python command-line interface"},
    ] },
  { name: "Trade", stack: "Python · Bot de trading · Indicateurs techniques · Flux stdin/stdout", src: 'Epitech', link: null,
    desc: {"fr": "Bot de trading algorithmique qui lit des chandeliers BTC/ETH/USDT et décide d’acheter ou vendre à partir d’indicateurs.", "en": "Algorithmic trading bot reading BTC/ETH/USDT candles and deciding to buy or sell from technical indicators."},
    skills: [
      {"fr": "Trading algorithmique et indicateurs (Bollinger, moyennes mobiles)", "en": "Algorithmic trading and indicators (Bollinger, moving averages)"},
      {"fr": "Analyse de séries temporelles financières", "en": "Financial time-series analysis"},
      {"fr": "Analyse d’un protocole texte en temps réel", "en": "Real-time text protocol parsing"},
      {"fr": "Backtesting sur jeu de données d’entraînement", "en": "Backtesting on a training dataset"},
      {"fr": "Gestion de risque et de portefeuille", "en": "Risk and portfolio management"},
      {"fr": "Implémentation d’outils statistiques sans bibliothèque", "en": "Library-free statistical tooling"},
    ] },
  { name: "Panoramix", stack: "C · Threads POSIX · Mutex · Sémaphores", src: 'Epitech', link: null,
    desc: {"fr": "Simulation de villageois et d’un druide partageant une marmite de potion, synchronisés par threads, mutex et sémaphores.", "en": "Simulation of villagers and a druid sharing a potion pot, synchronized with threads, mutexes and semaphores."},
    skills: [
      {"fr": "Concurrence (threads POSIX, mutex)", "en": "Concurrency (POSIX threads, mutexes)"},
      {"fr": "Synchronisation par sémaphores", "en": "Semaphore-based synchronization"},
      {"fr": "Prévention des interblocages et des attentes infinies", "en": "Deadlock and starvation prevention"},
      {"fr": "Modèle producteur-consommateur", "en": "Producer-consumer pattern"},
      {"fr": "Arrêt propre de threads", "en": "Graceful thread shutdown"},
      {"fr": "Validation d’arguments et gestion d’erreurs en C", "en": "Argument validation and error handling in C"},
    ] },
  { name: "Minishell", stack: "C · Appels système POSIX · fork/exec · Variables d’environnement", src: 'Epitech', link: null,
    desc: {"fr": "Interpréteur de commandes Unix en C : recherche dans le PATH, fork/exec, builtins et gestion de l’environnement.", "en": "Unix command interpreter in C: PATH lookup, fork/exec, builtins and environment handling."},
    skills: [
      {"fr": "Appels système POSIX (fork, execve, wait)", "en": "POSIX system calls (fork, execve, wait)"},
      {"fr": "Gestion des processus et des signaux", "en": "Process and signal management"},
      {"fr": "Analyse syntaxique de lignes de commande", "en": "Command line parsing"},
      {"fr": "Implémentation de commandes intégrées (cd, env, setenv)", "en": "Builtin commands (cd, env, setenv)"},
      {"fr": "Gestion des variables d’environnement et du PATH", "en": "Environment variable and PATH handling"},
      {"fr": "Gestion mémoire manuelle en C", "en": "Manual memory management in C"},
    ] },
  { name: "42sh", stack: "C · Shell Unix · Pipes · Redirections · Parseur", src: 'Epitech', link: null,
    desc: {"fr": "Shell complet en C, compatible tcsh : pipes, redirections, séparateurs, variables locales et gestion des jobs.", "en": "Full tcsh-compatible shell in C: pipes, redirections, separators, local variables and job control."},
    skills: [
      {"fr": "Analyse lexicale et syntaxique (AST)", "en": "Lexing and parsing (AST)"},
      {"fr": "Pipes et redirections de descripteurs", "en": "Pipes and file descriptor redirection"},
      {"fr": "Contrôle des jobs et des signaux", "en": "Job control and signals"},
      {"fr": "Appels système POSIX avancés", "en": "Advanced POSIX system calls"},
      {"fr": "Historique, alias et variables locales", "en": "History, aliases and local variables"},
      {"fr": "Travail en équipe et revue de code", "en": "Teamwork and code review"},
    ] },
  { name: "MyLS", stack: "C · Appels système POSIX · stat · opendir", src: 'Epitech', link: null,
    desc: {"fr": "Réimplémentation de la commande ls en C avec options -l, -a, -R, -d, -r, -t, via les appels système POSIX.", "en": "Reimplementation of the ls command in C with -l, -a, -R, -d, -r, -t options, using POSIX system calls."},
    skills: [
      {"fr": "Appels système POSIX (stat, opendir, readdir)", "en": "POSIX system calls (stat, opendir, readdir)"},
      {"fr": "Manipulation du système de fichiers et des permissions", "en": "Filesystem and permissions handling"},
      {"fr": "Algorithmes de tri et récursion", "en": "Sorting algorithms and recursion"},
      {"fr": "Analyse d’options en ligne de commande", "en": "Command-line option parsing"},
      {"fr": "Gestion mémoire manuelle en C", "en": "Manual memory management in C"},
    ] },
  { name: "Sokoban", stack: "C · ncurses · Gestion de terminal", src: 'Epitech', link: null,
    desc: {"fr": "Jeu Sokoban en C avec interface ncurses : chargement de cartes, déplacements, détection de victoire et de blocage.", "en": "Sokoban game in C with an ncurses interface: map loading, movement, win and deadlock detection."},
    skills: [
      {"fr": "Interface terminal avec ncurses", "en": "Terminal UI with ncurses"},
      {"fr": "Boucle de jeu et gestion des événements clavier", "en": "Game loop and keyboard event handling"},
      {"fr": "Chargement et validation de cartes", "en": "Map loading and validation"},
      {"fr": "Logique de jeu (collisions, conditions de victoire)", "en": "Game logic (collisions, win conditions)"},
      {"fr": "Structures de données en C", "en": "Data structures in C"},
      {"fr": "Gestion du redimensionnement du terminal", "en": "Terminal resize handling"},
    ] },
  { name: "Survivor", stack: "JavaScript · Web · Node.js · API REST", src: 'Epitech', link: null,
    desc: {"fr": "Application web en JavaScript réalisée en équipe.", "en": "JavaScript web application built as a team."},
    skills: [
      {"fr": "Développement JavaScript côté client et serveur", "en": "Client and server JavaScript development"},
      {"fr": "Intégration d’API REST", "en": "REST API integration"},
      {"fr": "Manipulation du DOM et gestion d’événements", "en": "DOM manipulation and event handling"},
      {"fr": "Programmation asynchrone (promesses, async/await)", "en": "Asynchronous programming (promises, async/await)"},
      {"fr": "Travail en équipe avec Git", "en": "Teamwork with Git"},
    ] },
  { name: "Area", stack: "Web · React · Node.js · OAuth2 · API REST · Docker", src: 'Epitech', link: null,
    desc: {"fr": "Plateforme d’automatisation type IFTTT : serveur, client web et mobile reliant des actions à des réactions via OAuth2 et webhooks.", "en": "IFTTT-like automation platform: server, web and mobile clients linking actions to reactions via OAuth2 and webhooks."},
    skills: [
      {"fr": "Architecture client-serveur et API REST", "en": "Client-server architecture and REST API"},
      {"fr": "Authentification OAuth2 et gestion d’utilisateurs", "en": "OAuth2 authentication and user management"},
      {"fr": "Intégration de services tiers (API, webhooks)", "en": "Third-party service integration (APIs, webhooks)"},
      {"fr": "Conteneurisation avec Docker Compose", "en": "Containerization with Docker Compose"},
      {"fr": "Développement web et mobile", "en": "Web and mobile development"},
      {"fr": "Gestion de projet et état de l’art technique", "en": "Project management and technology benchmarking"},
    ] },
  // projets de mathématiques : lignes du tableau principal, en Python
  ...MATHS.map((m) => ({ name: m.name, stack: 'Python', src: 'Epitech', link: null,
    desc: { fr: `${m.topic.fr} : ${m.desc.fr}`, en: `${m.topic.en}: ${m.desc.en}` }, skills: m.skills })),
];


// compétences de technicien informatique (postes ASCII Informatique)
const TECH_SKILLS = [
  { fr: 'Diagnostic de pannes', en: 'Hardware troubleshooting' },
  { fr: 'Remplacement de composants (RAM, SSD, alim, carte mère)', en: 'Component replacement (RAM, SSD, PSU, motherboard)' },
  { fr: 'Montage et upgrade de PC', en: 'PC assembly & upgrades' },
  { fr: 'Clonage de disques', en: 'Disk cloning' },
  { fr: 'Images système et déploiement multi-postes', en: 'System imaging & multi-machine deployment' },
  { fr: 'Installation Windows / Linux et pilotes', en: 'Windows / Linux & driver installation' },
  { fr: 'Sauvegarde et récupération de données', en: 'Data backup & recovery' },
  { fr: 'Partitionnement, UEFI / BIOS', en: 'Partitioning, UEFI / BIOS' },
  { fr: 'Suppression de malwares', en: 'Malware removal' },
  { fr: 'Configuration réseau et imprimantes', en: 'Network & printer setup' },
  { fr: 'Accueil et conseil client', en: 'Customer support & advice' },
];

// compétences web du poste actuel (Visual InterDev, infrastructure web)
const WEB_LEGACY_SKILLS = [
  'Visual InterDev', { fr: 'ASP classique', en: 'Classic ASP' }, 'VBScript', 'JavaScript', 'HTML / CSS',
  { fr: 'Serveur IIS', en: 'IIS web server' }, { fr: 'SQL Server / ADO', en: 'SQL Server / ADO' },
  { fr: 'Maintenance d’applications web existantes', en: 'Legacy web app maintenance' },
  { fr: 'Hébergement, DNS et certificats SSL', en: 'Hosting, DNS & SSL certificates' },
  { fr: 'Déploiement et mise en production', en: 'Deployment & go-live' },
];

// compétences de la création du site vitrine (Restaurant Chez Tanh)
const SHOWCASE_SKILLS = [
  'Vite', 'HTML / CSS', 'JavaScript', { fr: 'Site vitrine', en: 'Showcase website' },
  { fr: 'Design responsive (mobile, tablette)', en: 'Responsive design (mobile, tablet)' },
  { fr: 'Intégration de maquette / UI', en: 'UI / mockup integration' },
  { fr: 'Menu et galerie photos', en: 'Menu & photo gallery' },
  { fr: 'Référencement (SEO) de base', en: 'Basic SEO' },
  { fr: 'Optimisation des images et performances', en: 'Image & performance optimisation' },
  { fr: 'Mise en ligne (hébergement, nom de domaine)', en: 'Deployment (hosting, domain name)' },
  { fr: 'Échange avec le client et suivi du projet', en: 'Client communication & project follow-up' },
];

const XP = [
  { role: { fr: 'Stagiaire à temps partiel', en: 'Part-time intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' }, skills: [...WEB_LEGACY_SKILLS, ...TECH_SKILLS],
    from: { fr: 'sept. 2026', en: 'Sep 2026' }, to: null, note: { fr: 'Visual InterDev, infrastructure web', en: 'Visual InterDev, web infrastructure' } },
  { role: { fr: 'Serveur', en: 'Waiter' }, org: 'Restaurant Chez Tanh', type: { fr: 'CDD', en: 'Fixed-term' },
    from: { fr: 'juil. 2026', en: 'Jul 2026' }, to: null,
    note: { fr: 'Service en salle, prise de commande, coordination cuisine, caisse, hygiène', en: 'Floor service, orders, kitchen coordination, checkout, hygiene' } },
  { role: { fr: 'Stagiaire', en: 'Intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' }, skills: TECH_SKILLS,
    from: { fr: 'avr. 2025', en: 'Apr 2025' }, to: { fr: 'juil. 2025', en: 'Jul 2025' }, note: { fr: 'Infrastructure web, logiciels internet', en: 'Web infrastructure, internet software' } },
  { role: { fr: 'Stagiaire à temps partiel', en: 'Part-time intern' }, org: 'Restaurant Chez Tanh', type: { fr: 'Stage', en: 'Internship' },
    from: { fr: 'oct. 2024', en: 'Oct 2024' }, to: { fr: 'févr. 2025', en: 'Feb 2025' }, note: { fr: 'Création de site web', en: 'Website creation' }, skills: SHOWCASE_SKILLS },
  { role: { fr: 'Stagiaire', en: 'Intern' }, org: 'ASCII Informatique', type: { fr: 'Stage', en: 'Internship' }, skills: TECH_SKILLS,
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
  [{ fr: 'Langages', en: 'Languages' }, ['C', 'C++', 'Python', 'TypeScript', 'JavaScript', 'GDScript', 'Haskell', 'HTML / CSS']],
  [{ fr: 'Systèmes', en: 'Systems' }, ['Linux', 'POSIX', 'Threads', 'Shells', 'CSFML', 'SDL2', 'SDL3', 'ROS 2']],
  [{ fr: 'Développement de jeu', en: 'Game development' }, ['Godot 4', 'Unity', { fr: 'UI/UX de jeu', en: 'Game UI/UX' },
    { fr: 'Programmation événementielle', en: 'Event-driven programming' }, { fr: 'Design de systèmes de jeu', en: 'Game systems design' },
    { fr: 'Génération procédurale', en: 'Procedural generation' }, { fr: 'Persistance des données', en: 'Data persistence' }]],
  [{ fr: 'Méthodes', en: 'Methods' }, [{ fr: 'Agile en équipe', en: 'Agile teamwork' }, { fr: 'Assurance qualité & plans de tests', en: 'QA & test planning' },
    { fr: 'Livraison de versions bêta', en: 'Beta release delivery' }]],
  [{ fr: 'Web', en: 'Web' }, ['React', 'Vue', 'Node.js', 'Express', 'Vite', 'Vitest', { fr: 'Sites vitrines', en: 'Showcase websites' }, { fr: 'Design responsive', en: 'Responsive design' }, { fr: 'SEO de base', en: 'Basic SEO' }, { fr: 'Optimisation web', en: 'Web performance' }, { fr: 'Hébergement & domaines', en: 'Hosting & domains' }]],
  [{ fr: 'Outils', en: 'Tooling' }, ['Git', 'GitHub', 'Docker', 'GitHub Actions', 'Electron', 'VS Code extensions']],
  [{ fr: 'IA & agents', en: 'AI & agents' }, [{ fr: 'Agents de code IA (Claude Code)', en: 'AI coding agents (Claude Code)' },
    { fr: 'Orchestration multi-agents', en: 'Multi-agent orchestration' }, { fr: 'Assistant vocal IA', en: 'AI voice assistant' },
    { fr: 'Mémoire & compétences d’agents', en: 'Agent memory & skills' }, 'Prompt engineering', 'Deep learning', { fr: 'Réseaux de neurones', en: 'Neural networks' }]],
  [{ fr: 'Support & maintenance', en: 'Support & maintenance' }, [{ fr: 'Diagnostic matériel', en: 'Hardware diagnostics' }, { fr: 'Composants PC', en: 'PC components' }, { fr: 'Clonage de disques', en: 'Disk cloning' }, { fr: 'Images système', en: 'System imaging' }, { fr: 'Récupération de données', en: 'Data recovery' }, 'Windows / Linux', { fr: 'Réseau', en: 'Networking' }]],
  [{ fr: 'Domaines', en: 'Domains' }, [{ fr: 'Agents IA', en: 'AI agents' }, { fr: 'Simulation robotique', en: 'Robotics simulation' }, { fr: 'IA de jeu', en: 'Game AI' }, { fr: 'Cryptographie', en: 'Cryptography' }], 'domains'],
  [{ fr: 'Mathématiques', en: 'Mathematics' }, [{ fr: 'Algèbre linéaire', en: 'Linear algebra' }, { fr: 'Géométrie', en: 'Geometry' },
    { fr: 'Probabilités', en: 'Probability' }, { fr: 'Statistiques', en: 'Statistics' }, { fr: 'Analyse numérique', en: 'Numerical analysis' },
    { fr: 'Équations différentielles', en: 'Differential equations' }, { fr: 'Optimisation', en: 'Optimisation' },
    { fr: 'Théorie des graphes', en: 'Graph theory' }, { fr: 'Modélisation', en: 'Modelling' }]],
  [{ fr: 'Architecture & algorithmes', en: 'Architecture & algorithms' }, ['ECS', 'Plugins (dlopen)', { fr: 'Réseau TCP / UDP', en: 'TCP / UDP networking' },
    { fr: 'Concurrence (threads, mutex)', en: 'Concurrency (threads, mutex)' }, 'IPC', { fr: 'Shell Unix', en: 'Unix shell' },
    'Ray tracing', { fr: 'Minimax / alpha-bêta', en: 'Minimax / alpha-beta' }, 'ncurses', 'OAuth2']],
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
  let on = (() => { try { return localStorage.getItem('cv-sfx2') !== 'off'; } catch { return true; } })();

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
  // --- instruments du mode ville (originaux) ---
  // piano électrique (FM ratio 1) : attaque douce, timbre qui se ferme
  const ep = (freq, at, dur, { gain = .1, pan = 0, send = .8 } = {}) => glass(freq, at, dur, { gain, ratio: 1, index: 3, pan, send });
  const snap = (at, g = .16) => noise(at, .05, { from: 1900, to: 1500, q: 2.5, gain: g, send: .4 });          // claquement sec
  const hat = (at, g = .05) => noise(at, .03, { type: 'highpass', from: 8500, to: 9500, q: .7, gain: g, send: .15 }); // petite cymbale
  function boom(at, g = .3) {                                                     // coup sourd
    const o = ctx.createOscillator(), gg = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + .35);
    gg.gain.setValueAtTime(0, at); gg.gain.linearRampToValueAtTime(g, at + .008); gg.gain.exponentialRampToValueAtTime(.0001, at + .45);
    o.connect(gg).connect(bus(at, 0, .4)); o.start(at); o.stop(at + .5);
  }
  // stab « cuivres » : accord en dents de scie, filtre qui se referme d'un coup (attaque très sèche)
  function stab(freqs, at, dur, { gain = .06, cut = 5200, end = 500, pan = 0, send = .5 } = {}) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(cut, at); f.frequency.exponentialRampToValueAtTime(end, at + dur * .7);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    f.connect(g).connect(bus(at, pan, send));
    freqs.forEach((fr) => [-7, 7].forEach((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, at); o.detune.value = det;
      o.connect(f); o.start(at); o.stop(at + dur + .05);
    }));
  }
  // caisse claire : corps + timbre (bruit) très court
  function snare(at, g = .16, pan = 0) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(240, at); o.frequency.exponentialRampToValueAtTime(150, at + .08);
    og.gain.setValueAtTime(g * .7, at); og.gain.exponentialRampToValueAtTime(.0001, at + .1);
    o.connect(og).connect(bus(at, pan, .5)); o.start(at); o.stop(at + .12);
    noise(at, .14, { type: 'highpass', from: 2200, to: 1800, q: .8, gain: g, panFrom: pan, panTo: pan, send: .6 });
  }
  // éclat de verre : grains aigus + tintements aléatoires qui s'éparpillent dans le stéréo
  function shatter(at, g = .1) {
    noise(at, .09, { type: 'highpass', from: 5000, to: 9000, q: .6, gain: g * 1.4, send: .9 });
    for (let k = 0; k < 9; k++) {
      const a = at + .01 + k * .022 + Math.random() * .02, pan = (Math.random() - .5) * 1.6;
      glass(2800 + Math.random() * 3400, a, .12 + Math.random() * .15, { gain: g * .45, ratio: 3.7 + Math.random(), index: 2.5, pan, send: 1 });
    }
  }
  // tic sec type bord de caisse
  function rim(at, g = .07, pan = 0) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(1750, at);
    og.gain.setValueAtTime(g, at); og.gain.exponentialRampToValueAtTime(.0001, at + .035);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    o.connect(hp).connect(og).connect(bus(at, pan, .2)); o.start(at); o.stop(at + .05);
  }
  // lame : souffle très bref qui balaie de l'aigu au très aigu
  const swish = (at, dir = 1, g = .12) => noise(at, .16, { type: 'bandpass', from: 1800, to: 9000, q: 2.2, gain: g, panFrom: -.8 * dir, panTo: .8 * dir, send: .4 });
  const isCity = () => document.body.classList.contains('theme-city');
  const play = (fn) => { const c = ready(); if (c) fn(c.currentTime + .005); };
  const panOf = (i) => ((i ?? 2.5) / 5 - .5) * .9;          // la rubrique haute à gauche, la basse à droite

  const api = {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('cv-sfx2', on ? 'on' : 'off'); } catch {} if (on) this.confirm(); },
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
    // entrée dans la ville : verre qui éclate, coup de basse, stab de cuivres sur l'accord final
    enterCity: () => play((t) => {
      shatter(t, .12);
      boom(t + .02, .34);
      noise(t + .05, .42, { from: 400, to: 7500, q: .9, gain: .1, send: .6 });
      stab([146.8, 220, 277.2, 349.2], t + .44, .5, { gain: .05, cut: 6000, end: 700 });
      snare(t + .44, .17);
    }),
    // retour à l'océan : stab qui retombe + goutte d'eau
    leaveCity: () => play((t) => {
      stab([440, 349.2, 261.6], t, .28, { gain: .04, cut: 4000, end: 400 });
      swish(t + .05, -1, .08);
      drop(t + .3, 420, 1500, .09, .12);
    }),
  };
  // version ville (collage punk / acid-jazz, sons originaux) : tics secs, cuivres, caisse claire, verre
  const CITY = {
    // déplacement : tic de bord de caisse + petite lame panoramiquée
    move: (i) => play((t) => { const pan = panOf(i); rim(t, .075, pan); swish(t, pan < 0 ? -1 : 1, .045); }),
    // survol dans les pages : tic très court
    hover: () => play((t) => rim(t, .04)),
    // validation : stab de cuivres (accord de 9e) + caisse claire + éclat de verre
    confirm: () => play((t) => {
      stab([293.7, 370, 440, 554.4], t, .34, { gain: .055, cut: 6500, end: 650 });
      snare(t, .15);
      shatter(t + .03, .07);
    }),
    // retour : deux stabs courts qui descendent
    back: () => play((t) => {
      stab([392, 493.9], t, .12, { gain: .045, cut: 4500, end: 700, pan: .2 });
      stab([329.6, 415.3], t + .08, .2, { gain: .045, cut: 3800, end: 500, pan: -.2 });
      rim(t + .08, .05);
    }),
    // transition : coup de lame qui traverse l'écran + claquement
    whoosh: (dir = 1) => play((t) => { swish(t, dir, .15); swish(t + .09, -dir, .08); snare(t + .2, .1); }),
    splash: () => play((t) => { boom(t, .2); shatter(t + .01, .08); }),
  };
  for (const k of Object.keys(CITY)) { const ocean = api[k]; api[k] = (...a) => (isCity() ? CITY[k] : ocean)(...a); }
  return api;
})();
// le contexte audio ne peut démarrer qu'après un geste : on le prépare au 1er clic / touche
addEventListener('pointerdown', () => sfx.unlock(), { once: true, capture: true });
addEventListener('keydown', () => sfx.unlock(), { once: true, capture: true });

/* ---------- Accessibilité (page « Autre ») ----------
   Chaque réglage est mémorisé (localStorage « cv-a11y ») et appliqué dès le chargement. */
const A11Y = [
  { k: 'text', label: { fr: 'Taille du texte', en: 'Text size' }, vals: ['100 %', '115 %', '130 %', '150 %'] },
  { k: 'contrast', label: { fr: 'Contraste élevé', en: 'High contrast' }, vals: ['OFF', 'ON'] },
  { k: 'cb', label: { fr: 'Mode daltonien', en: 'Colour-blind mode' },
    vals: [{ fr: 'Aucun', en: 'None' }, { fr: 'Protanopie', en: 'Protanopia' }, { fr: 'Deutéranopie', en: 'Deuteranopia' },
           { fr: 'Tritanopie', en: 'Tritanopia' }, { fr: 'Niveaux de gris', en: 'Greyscale' }] },
  { k: 'calm', label: { fr: 'Réduire les animations', en: 'Reduce motion' }, vals: ['OFF', 'ON'] },
  { k: 'readable', label: { fr: 'Police lisible (dyslexie)', en: 'Readable font (dyslexia)' }, vals: ['OFF', 'ON'] },
  { k: 'links', label: { fr: 'Souligner les liens', en: 'Underline links' }, vals: ['OFF', 'ON'] },
  { k: 'cursor', label: { fr: 'Grand curseur', en: 'Large cursor' }, vals: ['OFF', 'ON'] },
  { k: 'focus', label: { fr: 'Focus clavier renforcé', en: 'Strong keyboard focus' }, vals: ['OFF', 'ON'] },
];
const a11y = (() => {
  let v = {};
  try { v = JSON.parse(localStorage.getItem('cv-a11y') || '{}') || {}; } catch {}
  for (const o of A11Y) if (!Number.isInteger(v[o.k]) || v[o.k] < 0 || v[o.k] >= o.vals.length) v[o.k] = 0;
  return v;
})();
const CB = ['', 'cb-protan', 'cb-deutan', 'cb-tritan', 'cb-gray'];
function applyA11y() {
  const b = document.body, h = document.documentElement;
  h.style.setProperty('--a11y-zoom', [1, 1.15, 1.3, 1.5][a11y.text]);
  b.classList.toggle('a11y-text', a11y.text > 0);
  b.classList.toggle('a11y-contrast', !!a11y.contrast);
  CB.forEach((c, i) => c && b.classList.toggle(c, a11y.cb === i));
  b.classList.toggle('a11y-calm', !!a11y.calm);
  b.classList.toggle('a11y-readable', !!a11y.readable);
  b.classList.toggle('a11y-links', !!a11y.links);
  b.classList.toggle('a11y-bigcursor', !!a11y.cursor);
  b.classList.toggle('a11y-focus', !!a11y.focus);
  try { localStorage.setItem('cv-a11y', JSON.stringify(a11y)); } catch {}
  try { if (cityBg && theme === 'city') { if (a11y.calm) cityBg.stop(); else cityBg.start(); } } catch { /* décor pas encore créé */ }
}
const a11yVal = (o) => { const x = o.vals[a11y[o.k]]; return typeof x === 'string' ? x : t(x); };
applyA11y();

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
        <p class="h">${t({ fr: 'Objectif', en: 'Goal' })}</p>
        <p class="lead">${esc(t({
          fr: 'Je recherche un stage en software engineering pour consolider des bases techniques solides et continuer à progresser. Je suis aussi curieux d’explorer d’autres domaines, comme un stage d’ingénieur développeur IA, un secteur que j’aimerais approfondir à l’avenir. Mon objectif : être aux premières loges des technologies de demain et contribuer à les construire.',
          en: 'I am looking for a software engineering internship to build rock-solid technical foundations and keep growing. I am also keen to explore other fields, such as an AI developer engineer internship, an area I would like to dig into in the future. My goal: to be at the forefront of tomorrow’s technologies and help build them.' }))}</p>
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
              <td><b>${esc(p.name)}</b>${p.desc ? `<small>${esc(t(p.desc))}</small>` : ''}${p.skills ? `
                <span class="edu__skills-label">${esc(t({ fr: 'Compétences', en: 'Skills' }))}</span>
                <ul class="chips chips--sm edu__skills">${p.skills.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul>` : ''}</td>
              <td class="hide-sm">${esc(p.stack)}</td>
              <td><span class="badge badge--done">${esc(p.src)}</span></td>
              <td>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${ui('repo')}</a>` : `<span class="badge badge--done">${ui('notPublic')}</span>`}</td>
            </tr>`).join('')}
        </tbody>
      </table>
`;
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
              <td><b>${esc(t(x.role))}</b><small>${esc(t(x.note))}</small>${x.skills ? `
                <span class="edu__skills-label">${esc(t({ fr: 'Compétences', en: 'Skills' }))}</span>
                <ul class="chips chips--sm edu__skills">${x.skills.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul>` : ''}</td>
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
        <a class="opt" data-act="pdf" href="${pdfUrl || '#'}" download="${state.lang === 'en' && pdfEn ? 'Resume-Minh-Phuc-Tran-EN.pdf' : 'CV-Minh-Phuc-Tran.pdf'}" target="_blank" rel="noopener">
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
      </div>
      <p class="h opts__h">${esc(t({ fr: 'Accessibilité', en: 'Accessibility' }))}</p>
      <div class="opts opts--a11y" role="group" aria-label="${esc(t({ fr: 'Accessibilité', en: 'Accessibility' }))}">
        ${A11Y.map((o) => `
        <button class="opt opt--a11y ${a11y[o.k] ? 'is-set' : ''}" type="button" data-act="a11y" data-k="${o.k}"
          aria-label="${esc(t(o.label))} : ${esc(a11yVal(o))}">
          <span class="opt__label">${esc(t(o.label))}</span>
          <span class="opt__val"><span class="on">${esc(a11yVal(o))}</span></span>
        </button>`).join('')}
        <button class="opt opt--a11y opt--reset" type="button" data-act="a11y-reset">
          <span class="opt__label">${esc(t({ fr: 'Réinitialiser l’accessibilité', en: 'Reset accessibility' }))}</span>
          <span class="opt__val">↺</span>
        </button>
      </div>
      <p class="h opts__h">${esc(t({ fr: 'Mentions & avertissement', en: 'Legal notice & disclaimer' }))}</p>
      <div class="block disclaimer">
        <p>${esc(t({
          fr: 'Site personnel de présentation (CV) réalisé par Minh-Phuc Tran, sans but commercial. Le code, les textes et les visuels originaux sont © 2026 Minh-Phuc Tran, tous droits réservés.',
          en: 'Personal portfolio (résumé) website made by Minh-Phuc Tran, non-commercial. Original code, texts and visuals are © 2026 Minh-Phuc Tran, all rights reserved.' }))}</p>
        <p><b>${esc(t({ fr: 'Musiques', en: 'Music' }))}</b> : ${esc(t({
          fr: 'les musiques du lecteur sont diffusées pour un usage strictement personnel et non commercial. Elles restent la propriété de leurs auteurs et ayants droit ; aucune n’est vendue ni proposée au téléchargement. Sur simple demande d’un ayant droit, la piste concernée sera retirée.',
          en: 'the tracks in the player are played for strictly personal, non-commercial use only. They remain the property of their authors and rights holders; none are sold or offered for download. Any track will be removed upon request from a rights holder.' }))}</p>
        <p><b>${esc(t({ fr: 'Direction artistique', en: 'Art direction' }))}</b> : ${esc(t({
          fr: 'le style visuel s’inspire des jeux Persona 3 Reload et Persona 5 (marques de leurs propriétaires respectifs) ; tous les décors, effets et sons sont des créations originales. Ce site n’est ni affilié ni approuvé par leurs éditeurs.',
          en: 'the visual style is inspired by the games Persona 3 Reload and Persona 5 (trademarks of their respective owners); all scenery, effects and sounds are original creations. This site is not affiliated with or endorsed by their publishers.' }))}</p>
        <p><b>${esc(t({ fr: 'Données', en: 'Data' }))}</b> : ${esc(t({
          fr: 'aucun cookie ni outil de suivi. Seules vos préférences (langue, volume, décor, accessibilité) sont enregistrées localement dans votre navigateur.',
          en: 'no cookies or tracking. Only your preferences (language, volume, scenery, accessibility) are stored locally in your browser.' }))}</p>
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
  cityBg?.setShot(v === 'page' ? state.page : null);   // fond 2D de la ville : un plan par rubrique
}

/* =========================================================
   MOTEUR DE TRANSITIONS
   Chaque transition : run(dir, origin, swap) → délai (ms) avant l'échange de vue,
   OU une Promise (l'effet appelle alors swap() lui-même au bon moment, ex. la flaque),
   puis la page / le menu entre en cascade (30 ms entre éléments).
   dir = 'in' (menu → page) ou 'out' (page → menu)
   ========================================================= */
const REDUCED_SYS = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isReduced = () => REDUCED_SYS || document.body.classList.contains('a11y-calm');
// navigateurs sans @property : les variables animées (--hole…) ne s'interpolent pas → repli CSS
if (!(window.CSS && CSS.registerProperty)) document.documentElement.classList.add('no-atprop');

// quelle transition pour quelle catégorie (modifiable librement)
const TRANSITION_OCEAN = { profil: 'panel', projets: 'water', competences: 'blades', parcours: 'iris', contact: 'panel', autre: 'water' };
// mode ville : transitions propres (déchirure, éclats, collage déchiré, rayons)
const TRANSITION_CITY = { profil: 'rip', projets: 'shards', competences: 'collage', parcours: 'rays', contact: 'shards', autre: 'rip' };
const TRANSITION_OF = new Proxy({}, { get: (_, k) => (document.body.classList.contains('theme-city') ? TRANSITION_CITY : TRANSITION_OCEAN)[k] });

const restart = (el, ...cls) => { el.classList.remove(...cls); void el.offsetWidth; el.classList.add(...cls); };
const centerOf = (el) => {
  const r = el?.getBoundingClientRect();
  return r ? { x: (r.left + r.width / 2) / innerWidth * 100, y: (r.top + r.height / 2) / innerHeight * 100 } : { x: 50, y: 50 };
};

/* Transitions du mode ville : une seule fabrique (phase 1 « is-in », échange sous couverture,
   phase 2 « is-out » deux images plus tard pour absorber l'image lourde de la nouvelle vue) */
function p5fx(id, cover, total, fromOrigin = false) {
  return {
    run(dir, o) {
      const el = $(id);
      if (fromOrigin) { el.style.setProperty('--x', `${o.x}%`); el.style.setProperty('--y', `${o.y}%`); }
      el.classList.remove('is-in', 'is-out'); void el.offsetWidth; el.classList.add('is-in');
      return cover;
    },
    swap() { requestAnimationFrame(() => requestAnimationFrame(() => $(id).classList.add('is-out'))); },
    done() { $(id).classList.remove('is-in', 'is-out'); },
    total,
  };
}
// éclats : éventail de triangles autour d'un point décentré, chacun vole depuis/vers l'extérieur
(() => {
  const box = $('p5Shards'), C = [46, 54];
  const P = [[0, 0], [34, 0], [68, 0], [100, 0], [100, 44], [100, 100], [62, 100], [26, 100], [0, 100], [0, 52]];
  const tone = ['bg-r', 'bg-k', 'bg-r', 'bg-w', 'bg-k', 'bg-r', 'bg-k', 'bg-r', 'bg-w', 'bg-k'];
  P.forEach((p, k) => {
    const q = P[(k + 1) % P.length], i = document.createElement('i');
    i.className = tone[k];
    i.style.clipPath = `polygon(${C[0]}% ${C[1]}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`;
    const gx = (C[0] + p[0] + q[0]) / 3, gy = (C[1] + p[1] + q[1]) / 3;      // centre de l'éclat
    const dx = gx - C[0], dy = gy - C[1], n = Math.hypot(dx, dy) || 1;
    i.style.cssText += `;--ox:${gx}%;--oy:${gy}%;--tx:${dx / n * 120}vw;--ty:${dy / n * 120}vh;--r:${(k % 2 ? 1 : -1) * (40 + k * 7)}deg;`
      + `--ex:${-dy / n * 110 + dx / n * 40}vw;--ey:${dx / n * 110 + dy / n * 40}vh;--er:${(k % 2 ? -1 : 1) * 70}deg;`
      + `--d:${k * 12}ms;--d2:${(P.length - k) * 10}ms`;
    box.append(i);
  });
})();
// déchirure : contour en dents de scie le long de la diagonale (généré une fois)
(() => {
  const box = $('p5Rip'), [a, b2] = box.querySelectorAll('i'), u = box.querySelector('u');
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tear = [];
  for (let k = 0; k <= 28; k++) { const t = k / 28, j = (rnd() - .5) * 7; tear.push([-5 + 110 * t + j * .7, 105 - 110 * t + j * .7]); }
  const off = (d) => tear.map(([x, y]) => `${(x + d).toFixed(1)}% ${(y + d).toFixed(1)}%`);
  a.style.clipPath = `polygon(-5% -5%, ${off(1.6).join(',')})`;                         // moitié haut-gauche (déborde un peu)
  b2.style.clipPath = `polygon(105% 105%, ${off(-1.6).reverse().join(',')})`;          // moitié bas-droite
  u.style.clipPath = `polygon(${off(.9).join(',')}, ${off(-.9).reverse().join(',')})`;  // liseré blanc de la déchirure
})();
// collage : bandes aux bords déchirés (contour généré une fois)
(() => {
  const box = $('p5Collage'), tone = ['bg-k', 'bg-r', 'bg-w', 'bg-k', 'bg-r', 'bg-k', 'bg-r', 'bg-k'];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 8; k++) {
    const top = [], bot = [];
    for (let x = 0; x <= 100; x += 2.5) { top.push(`${x}% ${(rnd() * 9).toFixed(1)}%`); bot.push(`${100 - x}% ${(91 + rnd() * 9).toFixed(1)}%`); }
    const i = document.createElement('i'), side = k % 2 ? 1 : -1;
    i.className = tone[k];
    i.style.cssText = `top:${-24 + k * 18}%;clip-path:polygon(${top.join(',')},${bot.join(',')});`
      + `--from:${side * 130}%;--to:${-side * 130}%;--d:${k * 20}ms;--d2:${k * 18}ms`;
    box.append(i);
  }
})();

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

  /* --- transitions du mode ville (collage punk) : .is-in couvre, .is-out révèle --- */
  shards: p5fx('p5Shards', 420, 960),
  collage: p5fx('p5Collage', 470, 1010),
  rays: p5fx('p5Rays', 440, 930, true),
  rip: p5fx('p5Rip', 400, 900),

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
  if (isReduced()) { swap(); finish(); return; }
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

/* Intro de la ville : le papier déchiré s'ouvre sur la ville, la caméra tombe du ciel en vrille */
function cityIntro() {
  cityBg.playIntro(INTRO_MS - 250);
  const el = $('p5Rip');
  el.classList.add('p5-instant', 'is-in');               // déjà fermé dès la 1re image
  void el.offsetWidth;
  el.classList.remove('p5-instant');
  setTimeout(() => el.classList.add('is-out'), 380);
  setTimeout(() => el.classList.remove('is-in', 'is-out'), 1000);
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
  syncPdf();
  try { localStorage.setItem('cv-lang', state.lang); } catch {}
  renderStatic();
  renderPage();
  music.relabel();
  document.querySelector('.opt[data-act="lang"]')?.focus({ preventScroll: true });
  toast(ui('langSet'));
}

/* ---------- Décor : clic sur la lune = océan ⇄ ville ---------- */
let theme = (() => { try { return localStorage.getItem('cv-theme') === 'city' ? 'city' : 'ocean'; } catch { return 'ocean'; } })();
document.body.classList.toggle('theme-city', theme === 'city');

/* Fond 2D animé de la ville (city-bg.js, collage rouge/noir/blanc) : remplace la 3D en mode ville.
   La lune y garde la place qu'elle avait à l'écran dans le menu (mémorisée en % ; rayon relatif). */
let CityBg = null, cityBg = null;
const cityBgReady = import('./city-bg.js?v=20261203113300').then((m) => { CityBg = m; }).catch(() => {});
function moonSpot() {
  let m = null;
  try { m = JSON.parse(localStorage.getItem('cv-moon') || 'null'); } catch {}
  const x = m?.x ?? 55, y = m?.y ?? 32, k = m?.k ?? .075;
  return { x, y, r: k * Math.min(innerWidth, innerHeight) };
}
function rememberMoon(m) {
  if (!m || !Number.isFinite(m.r)) return;
  try { localStorage.setItem('cv-moon', JSON.stringify({ x: m.x, y: m.y, k: m.r / Math.min(innerWidth, innerHeight) })); } catch {}
}
function applyCityBg(on) {
  if (on && !CityBg) { cityBgReady.then(() => { if (theme === 'city') applyCityBg(true); }); return; }
  if (on) {
    if (!cityBg) cityBg = CityBg.createCityBackground({ mount: document.body, moon: moonSpot() });
    else cityBg.setMoon(moonSpot());
    cityBg.start();                                    // 1re image dessinée tout de suite
    if (a11y.calm) cityBg.stop();                        // animations réduites : décor figé
  } else cityBg?.stop();
  document.body.classList.toggle('city-2d', !!(on && cityBg));
  world.paused = !!(on && cityBg);
}
let moonW = innerWidth;
addEventListener('resize', () => {                       // seulement si la largeur change (pas la barre d'adresse mobile)
  if (innerWidth === moonW) return;
  moonW = innerWidth;
  if (cityBg && theme === 'city') cityBg.setMoon(moonSpot());
}, { passive: true });
if (theme === 'city') applyCityBg(true);
// la lune cliquable : celle du fond 2D en ville, celle de la 3D sur l'océan
function moonAt(cx, cy) {
  if (theme === 'city' && cityBg) { const s = moonSpot(); return { hit: cityBg.moonHit(cx, cy), x: s.x, y: s.y }; }
  return world.moonHit(cx, cy);
}
function toggleTheme(origin) {
  if (state.busy) return;
  const next = theme === 'city' ? 'ocean' : 'city';
  if (next === 'city') sfx.enterCity(); else sfx.leaveCity();
  transition(next === 'city' ? 'rays' : 'iris', 'in', origin, () => {   // rayons depuis la lune pour entrer, iris pour revenir
    theme = next;
    if (next === 'city') rememberMoon(world.moonHit(0, 0));   // même place de lune dans le fond 2D
    world.setTheme(next);
    applyCityBg(next === 'city');
    cityBg?.setShot(state.view === 'page' ? state.page : null);
    music.useTheme(next);
    document.body.classList.toggle('theme-city', next === 'city');
    try { localStorage.setItem('cv-theme', next); } catch {}
  });
}
// clic / survol de la lune (dans le menu, hors boutons)
addEventListener('click', (e) => {
  if (state.view !== 'menu' || e.target.closest?.('.mitem, .player, .menu__status, button, a')) return;
  const m = moonAt(e.clientX, e.clientY);
  if (m?.hit) toggleTheme({ x: m.x, y: m.y });
});
addEventListener('pointermove', (e) => {
  if (state.view !== 'menu') { document.body.classList.remove('moon-hover'); return; }
  const m = moonAt(e.clientX, e.clientY);
  document.body.classList.toggle('moon-hover', !!m?.hit && !e.target.closest?.('.mitem, .player'));
}, { passive: true });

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
  if (o.dataset.act === 'a11y') {
    const def = A11Y.find((x) => x.k === o.dataset.k);
    a11y[def.k] = (a11y[def.k] + 1) % def.vals.length;
    applyA11y(); sfx.move();
    o.classList.toggle('is-set', !!a11y[def.k]);
    o.querySelector('.opt__val').innerHTML = `<span class="on">${esc(a11yVal(def))}</span>`;
    o.setAttribute('aria-label', `${t(def.label)} : ${a11yVal(def)}`);
    toast(`${t(def.label)} : ${a11yVal(def)}`);
    updateScrollCues();
  }
  if (o.dataset.act === 'a11y-reset') {
    A11Y.forEach((x) => { a11y[x.k] = 0; });
    applyA11y(); sfx.back(); renderPage(); cascadePage();
    $('pageBody').querySelector('[data-act="a11y-reset"]')?.focus({ preventScroll: true });
    toast(t({ fr: 'Accessibilité réinitialisée', en: 'Accessibility reset' }));
  }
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
  // océan : ./musique/ ; ville : ./musique_2/ (même format, playlist.json ou liste du dossier)
  const DIRS = { ocean: 'musique/', city: 'musique_2/' };
  const startTheme = (() => { try { return localStorage.getItem('cv-theme') === 'city' ? 'city' : 'ocean'; } catch { return 'ocean'; } })();
  let DIR = DIRS[startTheme];
  const EXT = /\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|webm)$/i;
  const audio = $('audio'), player = $('player');
  const titleBox = player.querySelector('.player__title'), titleEl = $('trackTitle');
  let tracks = [], cur = 0, errors = 0;
  const prettify = (f) => decodeURIComponent(f.split('/').pop()).replace(EXT, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

  async function listOf(dir) {
    let list = [], out = [];
    try { const r = await fetch(dir + 'playlist.json', { cache: 'no-store' }); if (r.ok) list = await r.json(); } catch {}
    if (Array.isArray(list) && list.length) {
      out = list.map((x) => (typeof x === 'string' ? { file: x } : x)).filter((x) => x && typeof x.file === 'string')
        .map((x) => ({ src: dir + encodeURIComponent(x.file.split('/').pop()), title: String(x.title || prettify(x.file)) }));
    } else {
      try {
        const r = await fetch(dir, { cache: 'no-store' });
        if (r.ok) {
          const files = [...(await r.text()).matchAll(/href="([^"?#]+)"/g)].map((m) => m[1]).filter((f) => EXT.test(f) && !f.includes('/'));
          out = [...new Set(files)].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((f) => ({ src: dir + f, title: prettify(f) }));
        }
      } catch {}
    }
    return out;
  }
  // change de playlist selon le décor ; si la ville n'a pas de musique, on garde celle en cours
  let dirToken = 0;
  async function useTheme(th) {
    const dir = DIRS[th] || DIRS.ocean;
    if (dir === DIR) return;
    const token = ++dirToken, list = await listOf(dir);
    if (token !== dirToken || !list.length) return;
    const was = !audio.paused;
    DIR = dir; tracks = list; errors = 0;
    player.classList.remove('is-empty');
    show(0);
    if (was) play();
  }
  async function load() {
    tracks = await listOf(DIR);
    if (!tracks.length && DIR !== DIRS.ocean) { DIR = DIRS.ocean; tracks = await listOf(DIR); }   // ville sans musique : celle de l'océan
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
    const oldBlob = blobUrl; blobUrl = null;
    audio.src = tr.src;                                 // flux direct immédiat
    if (oldBlob) setTimeout(() => URL.revokeObjectURL(oldBlob), 0);   // après le changement de source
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
  async function play(retry = 2) {
    if (!tracks.length) return;
    try { await audio.play(); }
    catch (err) {
      if (err?.name === 'NotAllowedError') { player.classList.add('wants-tap'); return false; }   // son bloqué par le navigateur
      // AbortError : la source a changé pendant le démarrage (piste suivante, copie en mémoire,
      // changement de décor) → on relance quand la nouvelle source est prête, sans message d'erreur
      if (err?.name === 'AbortError') {
        if (retry > 0) { await new Promise((r) => audio.addEventListener('canplay', r, { once: true })); return play(retry - 1); }
        return false;
      }
      if (audio.error) toast(ui('playErr'));            // seulement si le fichier est vraiment illisible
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
    if (!tracks.length || !audio.getAttribute('src') || audio.error?.code === 1 || audio.src.startsWith('blob:') && !blobUrl) return;   // chargement interrompu : pas une erreur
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

  /* volume : curseur, muet, molette, touches + / - / M
     iOS ignore audio.volume (toujours 100 %) : dans ce cas le son passe par un gain Web Audio,
     créé au premier geste (règle des navigateurs). */
  const range = $('volRange'), muteBtn = $('muteBtn'), popMute = $('popMute');
  let lastVol = 60, curVol = 60, volTimer = 0, actx = null, gain = null;
  const volLocked = (() => { try { const a = new Audio(); a.volume = .5; return Math.abs(a.volume - .5) > .01; } catch { return false; } })();
  function wakeAudio() {
    if (!volLocked) return;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';   // ignore le mode silencieux, comme <audio>
        actx = new AC();
        gain = actx.createGain(); gain.gain.value = curVol / 100;
        actx.createMediaElementSource(audio).connect(gain).connect(actx.destination);
      } catch { actx = null; gain = null; return; }
    }
    if (actx.state !== 'running') actx.resume().catch(() => {});
  }
  if (volLocked) {
    addEventListener('pointerdown', wakeAudio, true);
    addEventListener('keydown', wakeAudio, true);
    audio.addEventListener('play', wakeAudio);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && actx) actx.resume().catch(() => {}); });
  }
  function setVolume(v, { remember = true, silent = false } = {}) {
    v = Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 60)));
    curVol = v;
    audio.volume = v / 100;
    if (gain) gain.gain.value = v / 100;
    range.value = v; range.style.setProperty('--p', `${v}%`);
    player.dataset.vol = v === 0 ? 'mute' : v < 45 ? 'low' : 'high';
    player.dataset.level = v;
    muteBtn.setAttribute('aria-label', v === 0 ? 'Rétablir le son' : 'Couper le son');
    popMute.textContent = v === 0 ? 'SON' : 'MUET';
    if (v > 0) lastVol = v;
    if (remember) try { localStorage.setItem('cv-volume', v); } catch {}
    if (silent) return;
    player.classList.add('is-vol-show');
    clearTimeout(volTimer); volTimer = setTimeout(() => player.classList.remove('is-vol-show'), 900);
  }
  const toggleMute = () => setVolume(curVol > 0 ? 0 : lastVol);
  // téléphone / tablette tactile : le haut-parleur ouvre la fenêtre du curseur au lieu de couper le son
  const popMode = matchMedia('(max-width: 700px), (pointer: coarse) and (max-width: 1100px)');
  const closePop = () => { player.classList.remove('is-vol-open'); muteBtn.setAttribute('aria-expanded', 'false'); };
  range.addEventListener('input', () => setVolume(+range.value));
  muteBtn.addEventListener('click', () => {
    if (!popMode.matches) return toggleMute();
    const open = player.classList.toggle('is-vol-open');
    muteBtn.setAttribute('aria-expanded', String(open));
  });
  popMute.addEventListener('click', toggleMute);
  addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.player__vol')) closePop(); }, true);
  popMode.addEventListener?.('change', closePop);
  player.addEventListener('wheel', (e) => { e.preventDefault(); setVolume(curVol + (e.deltaY < 0 ? 5 : -5)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePop();
    if (state.view === 'intro' || e.ctrlKey || e.metaKey || e.altKey || e.target === range) return;
    if (e.key === '+' || e.key === '=') setVolume(curVol + 10);
    else if (e.key === '-' || e.key === '_') setVolume(curVol - 10);
    else if (e.key === 'm' || e.key === 'M') toggleMute();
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

  return { relabel, useTheme };
})();

/* ---------- 9. Décor 3D (Three.js) ---------- */
const THREE_URL = './vendor/three.module.js';   // Three.js r170 auto-hébergé (licence MIT)
const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });
const world = { setMode() {}, playIntro() {}, setTheme() {}, moonHit() { return null; }, paused: false };   // remplacé quand Three.js est chargé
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
  // ciel : dégradé bleu nuit (océan) ou rouge sang → noir (ville), selon uCity
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uCity: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uCity; varying vec3 vP; void main(){
      float h = clamp(vP.y * 1.4, 0., 1.);
      vec3 hor = mix(vec3(.0,.33,.7), vec3(.30,.02,.05), uCity);
      vec3 mid = mix(vec3(.03,.12,.33), vec3(.05,.0,.01), uCity);
      vec3 top = mix(vec3(.01,.04,.12), vec3(.0,.0,.0), uCity);
      vec3 c = mix(hor, mid, smoothstep(0., .25, h));
      c = mix(c, top, smoothstep(.25, 1., h));
      gl_FragColor = vec4(c, 1.); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat));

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
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, precision: 'highp',
    uniforms: { uTime: { value: 0 }, uMoon: { value: moonDir }, uCity: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uMoon; uniform float uCity; varying vec3 vP;
      // hachage sans sin() : sin() de grands nombres est imprécis sur les GPU mobiles
      // (Mali / Adreno) → nuages découpés en blocs ; cette version reste stable partout
      float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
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
        n -= smoothstep(.90, .995, dot(d, uMoon)) * .3;   // ciel dégagé autour de la lune (toujours visible et cliquable)
        if (n < .50) discard;
        // --- style anime (cel-shading), dans la DA du site ---
        vec2 toMoon = normalize(uMoon.xz) * .22;
        float nl = shape(uv + toMoon, wind);
        float lit = clamp((n - nl) * 3.2 + .45, 0., 1.);  // côté tourné vers la lune = éclairé
        float nearMoon = pow(max(dot(d, uMoon), 0.), 10.);
        lit = clamp(lit + nearMoon * .35, 0., 1.);
        // 3 aplats nets : ombre bleu nuit, ton bleu électrique, lumière glace
        vec3 cShadow = mix(vec3(.04, .11, .27), vec3(.10, .0, .02), uCity);
        vec3 cMid = mix(vec3(.05, .38, .78), vec3(.62, .03, .08), uCity);
        vec3 cLight = mix(vec3(.78, .95, 1.), vec3(1., .86, .86), uCity);
        vec3 col = lit < .42 ? cShadow : (lit < .70 ? cMid : cLight);

        // contour : silhouette nette + fin liseré cyan à l'extérieur uniquement
        float body = smoothstep(.560, .566, n);
        float rim = smoothstep(.548, .553, n) - body;
        col = mix(col, mix(vec3(.16, .90, 1.), vec3(1., .18, .22), uCity), clamp(rim, 0., 1.));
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
  const flyMat = new THREE.PointsMaterial({ color: 0x29e6ff, size: .3, map: dotTexture('glow'), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(fg, flyMat));

  // cadrages : au-dessus de l'eau (menu) / sous l'eau (pages)
  /* ---------- DÉCOR VILLE (original) : grand carrefour de nuit ----------
     Avenue face à la caméra + rue transversale, passages piétons zébrés, immeubles aux fenêtres
     variées et enseignes néon (sans texte).
     L'avenue reste dégagée : la lune garde exactement sa place à l'écran. */
  const cityGroup = new THREE.Group(); cityGroup.visible = false; scene.add(cityGroup);
  const cityMats = [];
  const ROAD_X = 9, CROSS_Z0 = -38, CROSS_Z1 = -18;            // avenue |x|<9, rue transversale z ∈ [-38,-18]
  const cityMat = new THREE.ShaderMaterial({
    uniforms: { uFog: { value: new THREE.Color(0x070102) }, uTime: { value: 0 }, uRound: { value: 0 }, uGlass: { value: 0 } },
    vertexShader: `
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying vec3 vScale;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
        vW = w.xyz; vN = normal;
        vScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uFog; uniform float uTime; uniform float uRound; uniform float uGlass;
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying vec3 vScale;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        float y = vW.y + 1.5;
        // --- tour de verre : façade bleu nuit réfléchissante, trame fine, quelques étages allumés ---
        if (uGlass > .5 && abs(vN.y) < .5) {
          vec2 g = abs(vN.x) > .5 ? vec2(vW.z, y) : vec2(vW.x, y);
          float refl = smoothstep(0., vScale.y, y);
          vec3 c = mix(vec3(.02, .03, .07), vec3(.10, .16, .30), refl) * (abs(vN.x) > .5 ? .8 : 1.);
          vec2 fr = fract(g / vec2(1.6, 1.25));
          float frame = 1. - step(.05, fr.x) * step(.06, fr.y);
          c += vec3(.25, .3, .45) * frame * .35;
          float row = hash(vec2(floor(g.y / 1.25), vSeed * 31.));
          c += vec3(.75, .88, 1.) * step(.82, row) * (1. - frame) * .55;
          c += vec3(.35, .02, .05) * smoothstep(vScale.y * .6, vScale.y, y) * .2;
          float fogG = smoothstep(30., 170., length(vW - cameraPosition));
          gl_FragColor = vec4(mix(c, uFog, fogG), 1.); return;
        }                                    // hauteur au-dessus du sol
        float seed2 = fract(vSeed * 7.31);
        // béton sombre, faces latérales un peu plus sombres (volume), toits presque noirs
        vec3 base = mix(vec3(.045, .043, .05), vec3(.07, .035, .045), vSeed);
        float shade = abs(vN.y) > .5 ? .55 : (uRound > .5 ? .7 + .3 * max(0., dot(vN, normalize(vec3(-.4, 0., 1.)))) : (abs(vN.x) > .5 ? .78 : 1.));
        vec3 col = base * shade;
        if (abs(vN.y) < .5) {
          vec2 uv = uRound > .5 ? vec2(atan(vN.z, vN.x) * vScale.x * .5, y)
                               : (abs(vN.x) > .5 ? vec2(vW.z, y) : vec2(vW.x, y));
          float floorH = 1.25;
          float fl = fract(uv.y / floorH);
          // dalles d'étage : fine ligne plus claire entre chaque niveau
          col += vec3(.05) * (1. - smoothstep(.0, .06, fl)) * shade;
          // 3 styles de façade selon l'immeuble : grille, bandeaux continus, bandes verticales
          float win;
          vec2 cell;
          if (seed2 < .45) {                                   // grille de fenêtres
            vec2 f = fract(vec2(uv.x / 1.1, uv.y / floorH)); cell = floor(vec2(uv.x / 1.1, uv.y / floorH));
            win = step(.16, f.x) * step(f.x, .84) * step(.22, f.y) * step(f.y, .82);
          } else if (seed2 < .75) {                            // bandeaux vitrés horizontaux (bureaux)
            cell = floor(vec2(uv.x / 3.2, uv.y / floorH));
            win = step(.25, fl) * step(fl, .85) * step(.04, fract(uv.x / 1.6));
          } else {                                             // bandes verticales (tour moderne)
            vec2 f = fract(vec2(uv.x / .9, uv.y / (floorH * 3.)));
            cell = floor(vec2(uv.x / .9, uv.y / (floorH * 3.)));
            win = step(.3, f.x) * step(f.x, .7) * step(.04, f.y);
          }
          float r = hash(cell + vSeed * 91.7);
          vec3 pal = vSeed < .35 ? vec3(1., .92, .78) : vSeed < .55 ? vec3(1., .76, .38) : vSeed < .8 ? vec3(1., .2, .24) : vec3(1., .34, .78);
          float lit = step(.52, r);
          // vitres éteintes légèrement réfléchissantes, vitres allumées qui scintillent un peu
          col = mix(col, vec3(.07, .07, .1) * shade, win * (1. - lit));
          col += pal * win * lit * (.75 + .25 * sin(uTime * .5 + r * 50.));
          // rez-de-chaussée : vitrines lumineuses le long de la rue
          if (y < 3.4) {
            // vitrines : vitres sombres éclairées de l'intérieur (lueur douce), montants, auvent néon fin
            vec2 f = fract(vec2(uv.x / 3.4, 0.));
            float shopId = hash(floor(vec2(uv.x / 3.4, vSeed * 13.)));
            float shop = step(.08, f.x) * step(f.x, .92) * step(.5, y) * step(y, 2.6);
            float mull = 1. - step(.04, abs(fract(uv.x / 1.13) - .5) * 2.);      // montants des vitrines
            vec3 sc = shopId > .66 ? vec3(1., .78, .5) : shopId > .33 ? vec3(1., .28, .4) : vec3(.4, .55, .9);
            float on = step(.3, shopId);                                          // certaines vitrines éteintes
            vec3 glass = mix(vec3(.04, .035, .05), sc * .38 * (.6 + .4 * (1. - y / 2.6)), on);
            col = mix(base * .55, glass * (1. - mull * .7), shop);
            col += sc * .55 * on * smoothstep(3.0, 3.12, y) * (1. - smoothstep(3.12, 3.22, y));   // auvent néon fin
          }
          // corniche claire en haut de chaque volume + lueur rouge de la ville sur le haut des façades
          float top = vScale.y;
          col += vec3(.12) * smoothstep(top - .35, top - .1, y) * shade;
          col += vec3(.35, .02, .05) * smoothstep(top * .55, top, y) * .25;
        }
        float fogF = smoothstep(30., 170., length(vW - cameraPosition));
        gl_FragColor = vec4(mix(col, uFog, fogF), 1.);
      }`,
  });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const onRoad = (x, z, w, d) => Math.abs(x) - w / 2 < ROAD_X + 1 || (z + d / 2 > CROSS_Z0 - 1 && z - d / 2 < CROSS_Z1 + 1);
  {
    const N = 300, geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
    const blocks = new THREE.InstancedMesh(geo, cityMat, N * 4);    // immeubles classiques, socles, gradins
    const roundMat = cityMat.clone(); roundMat.uniforms.uRound.value = 1;
    const glassMat = cityMat.clone(); glassMat.uniforms.uGlass.value = 1;
    cityMats.push(roundMat, glassMat);
    const cyl = new THREE.CylinderGeometry(.5, .5, 1, 24); cyl.translate(0, .5, 0);
    const rounds = new THREE.InstancedMesh(cyl, roundMat, 60);
    const glass = new THREE.InstancedMesh(geo, glassMat, 80);
    const tips = [], boards = [];
    const m = new THREE.Matrix4(); let k = 0, kr = 0, kg = 0, n = 0, guard = 0;
    while (n < N && guard++ < 20000) {
      const w = rnd(6, 13), d = rnd(6, 13);
      const z = rnd(-175, -8), x = (Math.random() < .5 ? -1 : 1) * rnd(ROAD_X + 1 + w / 2, 120);
      if (onRoad(x, z, w, d)) continue;
      const far = (-z) / 175;
      let h = rnd(8, 50) * (1 - far * .5);
      const moonX = 14 * (14 - z) / 164, lineY = 2.2 + 31.8 * (14 - z) / 164;   // jamais devant la lune
      const cap = (x > -8 && x < moonX + 34) ? Math.max(3, lineY - 9) : Infinity;
      h = Math.min(h, cap);
      n++;
      const type = Math.random();
      if (type < .14 && h > 14 && kr < 60) {
        // 1. TOUR RONDE (bandeaux vitrés tout autour) + couronne
        const r = Math.min(w, d);
        m.makeScale(r, h, r); m.setPosition(x, -1.5, z); rounds.setMatrixAt(kr++, m);
        if (kr < 60) { m.makeScale(r * 1.12, .8, r * 1.12); m.setPosition(x, -1.5 + h, z); rounds.setMatrixAt(kr++, m); }
      } else if (type < .30 && h > 18 && kg < 80) {
        // 2. TOUR DE VERRE élancée (façade réfléchissante)
        m.makeScale(w * .8, h, d * .8); m.setPosition(x, -1.5, z); glass.setMatrixAt(kg++, m);
        if (h + 8 < cap) tips.push([x, -1.5 + h, z]);
      } else if (type < .44) {
        // 3. BLOC COMMERCIAL bas et large + panneau lumineux sur le toit
        const hb = Math.min(h, rnd(6, 11));
        m.makeScale(w * 1.3, hb, d * 1.2); m.setPosition(x, -1.5, z); blocks.setMatrixAt(k++, m);
        if (hb + 6 < cap) boards.push([x - Math.sign(x) * (w * .65 - .2), -1.5 + hb, z, Math.sign(x)]);
      } else if (type < .58 && h > 24) {
        // 4. TOUR À GRADINS : 3 volumes de plus en plus étroits + flèche
        const hs = [h * .45, h * .3, h * .25];
        let yy = -1.5, ww = w, dd = d;
        hs.forEach((hh) => { m.makeScale(ww, hh, dd); m.setPosition(x, yy, z); blocks.setMatrixAt(k++, m); yy += hh; ww *= .72; dd *= .72; });
        if (h + 8 < cap) tips.push([x, yy, z]);
      } else {
        // 5. IMMEUBLE CLASSIQUE (socle + étage en retrait pour les plus hauts)
        const h1 = h > 22 ? h * rnd(.45, .65) : h;
        m.makeScale(w, h1, d); m.setPosition(x, -1.5, z); blocks.setMatrixAt(k++, m);
        if (h > 22) {
          const w2 = w * rnd(.6, .8), d2 = d * rnd(.6, .8);
          m.makeScale(w2, h - h1, d2); m.setPosition(x + rnd(-.5, .5), -1.5 + h1, z + rnd(-.5, .5)); blocks.setMatrixAt(k++, m);
          if (h > 34 && h + 8 < cap && Math.random() < .5) tips.push([x, -1.5 + h, z]);
        }
      }
    }
    rounds.count = kr; glass.count = kg;
    cityGroup.add(rounds, glass);
    // panneaux lumineux sur les toits des blocs commerciaux (formes abstraites, sans texte)
    const BOARD = [0xff2bd6, 0xff1e3c, 0xffd23f, 0x29e6ff];
    boards.forEach(([bx, by, bz, side], i) => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(rnd(5, 8), rnd(2.5, 4)),
        new THREE.MeshBasicMaterial({ color: BOARD[i % BOARD.length], transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      pl.position.set(bx, by + 2.2, bz); pl.rotation.y = -side * Math.PI / 2;
      cityGroup.add(pl);
    });
    blocks.count = k;
    cityGroup.add(blocks);
    // antennes fines + feu rouge clignotant au sommet
    const antGeo = new THREE.BoxGeometry(.25, 5, .25); antGeo.translate(0, 2.5, 0);
    const antMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1f });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xff1e2e, transparent: true });
    tips.forEach(([tx, ty, tz]) => {
      const ant = new THREE.Mesh(antGeo, antMat); ant.position.set(tx, ty, tz); cityGroup.add(ant);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), lightMat); lamp.position.set(tx, ty + 5.1, tz); cityGroup.add(lamp);
    });
    cityGroup.userData.lightMat = lightMat;
  }

  // sol : bitume, marquages, passages piétons zébrés (texture dessinée)
  {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), u = S / 200;                  // 200 m couverts, 1 m = u px ; centre = (0, -60)
    const X = (x) => (x + 100) * u, Z = (z) => (z + 160) * u;
    g.fillStyle = '#121014'; g.fillRect(0, 0, S, S);           // trottoirs / dalles
    g.fillStyle = '#1b1b20';
    g.fillRect(X(-ROAD_X), 0, ROAD_X * 2 * u, S);              // avenue
    g.fillRect(0, Z(CROSS_Z0), S, (CROSS_Z1 - CROSS_Z0) * u);   // rue transversale
    g.fillStyle = 'rgba(255,255,255,.55)';                     // lignes de voie
    for (let z = -160; z < 40; z += 6) if (z < CROSS_Z0 - 8 || z > CROSS_Z1 + 8) g.fillRect(X(-.12), Z(z), .24 * u, 3 * u);
    for (let x = -100; x < 100; x += 6) if (Math.abs(x) > ROAD_X + 8) g.fillRect(X(x), Z((CROSS_Z0 + CROSS_Z1) / 2 - .12), 3 * u, .24 * u);
    g.fillStyle = 'rgba(245,245,245,.85)';                     // passages piétons zébrés
    const zebraZ = (z0, z1) => { for (let x = -ROAD_X + .5; x < ROAD_X - .5; x += 1.4) g.fillRect(X(x), Z(z0), .8 * u, (z1 - z0) * u); };
    const zebraX = (x0, x1) => { for (let z = CROSS_Z0 + .5; z < CROSS_Z1 - .5; z += 1.4) g.fillRect(X(x0), Z(z), (x1 - x0) * u, .8 * u); };
    zebraZ(CROSS_Z1 + 1, CROSS_Z1 + 5); zebraZ(CROSS_Z0 - 5, CROSS_Z0 - 1);
    zebraX(ROAD_X + 1, ROAD_X + 5); zebraX(-ROAD_X - 5, -ROAD_X - 1);
    // diagonales du carrefour
    g.save(); g.translate(X(0), Z((CROSS_Z0 + CROSS_Z1) / 2)); g.rotate(Math.PI / 4);
    for (let t = -12; t < 12; t += 1.4) { g.fillRect(t * u, -1.8 * u, .8 * u, 3.6 * u); }
    g.rotate(Math.PI / 2); for (let t = -12; t < 12; t += 1.4) { g.fillRect(t * u, -1.8 * u, .8 * u, 3.6 * u); }
    g.restore();
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ map: tex }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -1.49, -60);
    cityGroup.add(ground);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial({ color: 0x0b0a0d }));
    outer.rotation.x = -Math.PI / 2; outer.position.set(0, -1.52, -60);
    cityGroup.add(outer);
  }

  // enseignes néon (formes lumineuses abstraites, sans texte) sur les façades qui bordent les rues
  {
    const NEON = [0xff2bd6, 0xff1e3c, 0xffd23f, 0x29e6ff, 0xffffff, 0xff7a1a];
    const signTex = (() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 64, 256);
      g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, 54, 246);
      g.fillStyle = '#fff'; for (let y = 24; y < 236; y += 34) g.fillRect(16, y, 32, 18);   // blocs lumineux (pas de lettres)
      return new THREE.CanvasTexture(c);
    })();
    for (let k = 0; k < 70; k++) {
      const side = Math.random() < .5 ? -1 : 1;
      const z = rnd(-160, -10);
      if (z > CROSS_Z0 - 2 && z < CROSS_Z1 + 2) continue;
      const vertical = Math.random() < .7;
      const w = vertical ? rnd(1.2, 2.4) : rnd(4, 9), h = vertical ? rnd(5, 12) : rnd(1.6, 3.4);
      const mat = new THREE.MeshBasicMaterial({ map: signTex, color: NEON[k % NEON.length], transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      sign.position.set(side * (ROAD_X + 1.3), rnd(4, 16), z);
      sign.rotation.y = side * Math.PI / 2;
      sign.userData.flicker = Math.random() < .2 ? rnd(4, 9) : 0;
      cityGroup.add(sign);
    }
    // grands écrans lumineux au fond de l'avenue (à gauche, loin de la lune)
    for (let k = 0; k < 4; k++) {
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(rnd(8, 14), rnd(5, 8)),
        new THREE.MeshBasicMaterial({ color: NEON[(k * 2) % NEON.length], transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      scr.position.set(-rnd(14, 34), rnd(10, 18), -rnd(50, 90));
      cityGroup.add(scr);
    }
  }

  function animateCity(dt, tt) {
    if (cityGroup.userData.lightMat) cityGroup.userData.lightMat.opacity = Math.sin(tt * 2.2) > .2 ? 1 : .15;
    cityGroup.children.forEach((o) => { if (o.userData?.flicker) o.material.opacity = Math.sin(tt * o.userData.flicker) > -.2 ? .9 : .25; });
  }

  // plans de caméra des pages en mode ville (au-dessus des rues, plus de plongée)
  const CITY = [
    { pos: [0, 4, 10],    look: [0, 10, -40] },
    { pos: [-12, 18, 8],  look: [10, 6, -40] },
    { pos: [10, 1.5, 6],  look: [-6, 22, -30] },
    { pos: [0, 40, 20],   look: [0, -4, -40] },
    { pos: [16, 9, 16],   look: [-8, 8, -30] },
    { pos: [-6, 3, 4],    look: [8, 16, -24] },
  ].map((v) => ({ pos: new THREE.Vector3(...v.pos), look: new THREE.Vector3(...v.look) }));
  let theme = 'ocean';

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
  const fogOcean = new THREE.Color(0x07142b), fogCity = new THREE.Color(0x070102);
  const fogAbove = new THREE.Color(0x07142b), fogUnder = new THREE.Color(0x00315c), tmpC = new THREE.Color();
  // Redimensionnement : seulement si la taille change vraiment (la barre d'adresse mobile
  // déclenche des « resize » en rafale ; chaque setSize vide le tampon → image noire),
  // regroupé sur une frame, puis rendu immédiat pour ne jamais afficher un tampon vide.
  let rw = 0, rh = 0, rq = 0;
  function resize() {
    rq = 0;
    // taille réelle de la toile (100lvh sur mobile : stable quand la barre d'adresse bouge)
    const w = renderer.domElement.clientWidth || innerWidth, h = renderer.domElement.clientHeight || innerHeight;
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
  // compile aussi le décor ville (invisible au départ) pour éviter un gel à la 1re bascule
  cityGroup.visible = true; renderer.compile(scene, camera); cityGroup.visible = false;

  // bascule de décor : océan ⇄ ville (la lune ne bouge pas)
  world.setTheme = (t) => {
    theme = t === 'city' ? 'city' : 'ocean';
    const c = theme === 'city';
    skyMat.uniforms.uCity.value = c ? 1 : 0;
    cloudMat.uniforms.uCity.value = c ? 1 : 0;
    cityGroup.visible = c;
    cloudLayer.visible = !c;                                          // pas de nuages en ville
    ocean.visible = !c; seabed.visible = !c;
    rays.forEach((r) => { r.visible = !c; });
    bubbleMat.visible = !c;
    flyMat.color.set(c ? 0xff3344 : 0x29e6ff);
    fogAbove.copy(c ? fogCity : fogOcean);
    moon.material.color.set(c ? 0xffe6e6 : 0xffffff);
    if (state.view === 'page') world.setMode('under', state.page);    // recadre la page sur le nouveau décor
  };
  // la lune en coordonnées écran (pour le clic et l'iris)
  const mv = new THREE.Vector3();
  world.moonHit = (cx, cy) => {
    mv.copy(moon.position).project(camera);
    if (mv.z > 1) return null;
    const CW = renderer.domElement.clientWidth || innerWidth, CH = renderer.domElement.clientHeight || innerHeight;   // toile (100lvh sur mobile)
    const x = (mv.x * .5 + .5) * CW, y = (-mv.y * .5 + .5) * CH;
    // rayon apparent du disque (≈ 18 % de la taille du sprite)
    const r = (moon.scale.y * .18) / (moon.position.distanceTo(camera.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * CH / 2;
    const hit = Math.hypot(cx - x, cy - y) <= Math.max(26, r * 1.15);
    return { hit, x: x / CW * 100, y: y / CH * 100, r };
  };
  try { if (localStorage.getItem('cv-theme') === 'city') world.setTheme('city'); } catch {}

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
    cityMat.uniforms.uTime.value = tt;
    cityMats.forEach((cm) => { cm.uniforms.uTime.value = tt; });
    if (cityGroup.visible) animateCity(dt, tt);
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
    if (!world.paused) renderer.render(scene, camera);   // fond 2D de la ville actif : la 3D ne dessine plus
    resolveWorld();                                     // 1re image prête
  };
  const apply = () => renderer.setAnimationLoop(document.hidden ? null : loop);
  // menu : au-dessus de l'océan · pages : plongée sous la surface
  // Changement de cadrage = COUPE franche, faite pendant que la transition couvre l'écran.
  // (Avant : la caméra traversait lentement la surface → les vagues passaient devant
  //  l'objectif en boucle et l'écran clignotait entre ciel sombre et surface claire.)
  // Un léger recul + décalage garde un petit mouvement d'arrivée, loin de la surface.
  world.setMode = (m, i = 0) => {
    const next = m === 'under' ? (theme === 'city' ? CITY : UNDER)[i % 6] : SHOTS.above;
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
  Promise.all([fontsReady, document.fonts.ready, worldReady, theme === 'city' ? cityBgReady : null]),
  new Promise((r) => setTimeout(r, 6000)),
]).then(() => requestAnimationFrame(() => {
  world.playIntro();
  if (theme === 'city' && cityBg) cityIntro();
  document.body.classList.remove('is-loading');
  introTimer = setTimeout(endIntro, INTRO_MS);
}));
