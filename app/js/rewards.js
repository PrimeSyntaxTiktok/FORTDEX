/* FortDex — récompenses de connexion : série journalière, éclats, objets à débloquer.
   L'état vit dans PREFS.rw (synchronisé avec le compte via prefs) :
   { s: série en cours, b: meilleure série, d: dernier jour récupéré (AAAA-MM-JJ), p: éclats, t: jours récupérés au total,
     own: [objets possédés], eq: { bn: bannière, ti: titre }, r: révision (+1 à chaque changement, sert à fusionner les appareils) } */
(function () {
  'use strict';

  /* Une étape par jour, la 7e est le coffre ; ensuite le cycle recommence tant que la série tient. */
  const STEPS = [10, 15, 20, 30, 40, 50, 100];

  /* Paliers de série : objets exclusifs, impossibles à acheter. */
  const MILESTONES = [
    { days: 3, item: 'bn-etincelle' },
    { days: 7, item: 'ti-fidele' },
    { days: 14, item: 'th-prisme' },
    { days: 30, item: 'bn-infini' },
    { days: 30, item: 'ti-legende' },
    { days: 60, item: 'bn-eclipse' },
    { days: 100, item: 'bn-couronne' },
    { days: 100, item: 'ti-centurion' },
  ];

  /* type : bn = bannière, th = fond animé de l'appli, ti = titre. price : éclats (null = palier uniquement). */
  const ITEMS = [
    { id: 'bn-defaut', type: 'bn', fr: 'Classique', en: 'Classic', price: 0 },
    { id: 'bn-braise', type: 'bn', fr: 'Braise', en: 'Ember', price: 120 },
    { id: 'bn-lagon', type: 'bn', fr: 'Lagon', en: 'Lagoon', price: 120 },
    { id: 'bn-pixel', type: 'bn', fr: 'Pixel', en: 'Pixel', price: 200 },
    { id: 'bn-cyber', type: 'bn', fr: 'Cyber', en: 'Cyber', price: 200 },
    { id: 'bn-nebuleuse', type: 'bn', fr: 'Nébuleuse', en: 'Nebula', price: 300 },
    { id: 'bn-aurore', type: 'bn', fr: 'Aurore', en: 'Aurora', price: 300 },
    { id: 'bn-pirate', type: 'bn', fr: 'Avis de recherche', en: 'Wanted', price: 350 },
    { id: 'bn-or', type: 'bn', fr: 'Or massif', en: 'Solid gold', price: 600 },
    { id: 'bn-etincelle', type: 'bn', fr: 'Étincelle', en: 'Spark', price: null },
    { id: 'bn-infini', type: 'bn', fr: 'Infinité', en: 'Infinite', price: null },
    { id: 'bn-eclipse', type: 'bn', fr: 'Éclipse', en: 'Eclipse', price: null },
    { id: 'bn-couronne', type: 'bn', fr: 'Couronne', en: 'Crown', price: null },

    { id: 'th-abysses', type: 'th', theme: 'abysses', fr: 'Abysses', en: 'Abyss', price: 400 },
    { id: 'th-matrice', type: 'th', theme: 'matrice', fr: 'Matrice', en: 'Matrix', price: 400 },
    { id: 'th-royal', type: 'th', theme: 'royal', fr: 'Royal', en: 'Royal', price: 700 },
    { id: 'th-prisme', type: 'th', theme: 'prisme', fr: 'Prisme', en: 'Prism', price: null },

    { id: 'ti-aucun', type: 'ti', fr: 'Aucun titre', en: 'No title', price: 0 },
    { id: 'ti-collectionneur', type: 'ti', fr: 'Collectionneur', en: 'Collector', price: 80 },
    { id: 'ti-chasseur', type: 'ti', fr: "Chasseur d'esprits", en: 'Sprite hunter', price: 80 },
    { id: 'ti-pirate', type: 'ti', fr: 'Pirate des butins', en: 'Loot pirate', price: 150 },
    { id: 'ti-triche', type: 'ti', fr: 'Roi de la triche', en: 'Cheat master', price: 150 },
    { id: 'ti-nuit', type: 'ti', fr: 'Créature de la nuit', en: 'Night creature', price: 200 },
    { id: 'ti-maitre', type: 'ti', fr: 'Maître des esprits', en: 'Sprite master', price: 300 },
    { id: 'ti-fidele', type: 'ti', fr: 'Fidèle', en: 'Loyal', price: null },
    { id: 'ti-legende', type: 'ti', fr: 'Légende de la Baie', en: 'Legend of the Bay', price: null },
    { id: 'ti-centurion', type: 'ti', fr: 'Centurion', en: 'Centurion', price: null },
  ];
  const BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const FREE = ITEMS.filter(i => i.price === 0).map(i => i.id);

  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shift = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };

  function norm(rw) {
    rw = rw && typeof rw === 'object' ? rw : {};
    return {
      r: Math.max(0, rw.r | 0), s: Math.max(0, rw.s | 0), b: Math.max(0, rw.b | 0), d: typeof rw.d === 'string' ? rw.d : '', p: Math.max(0, rw.p | 0), t: Math.max(0, rw.t | 0),
      own: Array.isArray(rw.own) ? rw.own.filter(id => BY_ID[id]) : [],
      eq: Object.assign({ bn: 'bn-defaut', ti: 'ti-aucun' }, rw.eq && typeof rw.eq === 'object' ? rw.eq : {}),
    };
  }
  /* Entre deux états d'éclats, le plus récent : révision, puis jours récupérés, objets, solde. */
  function newer(a, b) {
    const ka = [a.r, a.t, a.own.length, a.p], kb = [b.r, b.t, b.own.length, b.p];
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? 1 : -1;
    return 0;
  }
  const owns = (rw, id) => FREE.includes(id) || rw.own.includes(id);
  const canClaim = (rw, today = dayKey()) => rw.d !== today;
  /* Série affichée : retombe à 0 dès qu'un jour a été manqué. */
  const liveStreak = (rw, today = dayKey()) => (rw.d === today || rw.d === shift(today, -1)) ? rw.s : 0;
  const lostStreak = (rw, today = dayKey()) => (rw.d && rw.d !== today && rw.d !== shift(today, -1) && rw.s > 0) ? rw.s : 0;
  /* Étape (1 à 7) du prochain jour à récupérer, ou du jour déjà récupéré aujourd'hui. */
  function nextStep(rw, today = dayKey()) {
    const s = rw.d === today ? rw.s : (rw.d === shift(today, -1) ? rw.s + 1 : 1);
    return ((s - 1) % 7) + 1;
  }

  function claim(rw, today = dayKey()) {
    if (!canClaim(rw, today)) return null;
    const lost = lostStreak(rw, today);
    rw.s = rw.d === shift(today, -1) ? rw.s + 1 : 1;
    const step = ((rw.s - 1) % 7) + 1, gain = STEPS[step - 1];
    rw.p += gain; rw.t += 1; rw.b = Math.max(rw.b, rw.s); rw.d = today;
    const unlocked = [];
    MILESTONES.forEach(m => { if (rw.s >= m.days && !rw.own.includes(m.item)) { rw.own.push(m.item); unlocked.push(m.item); } });
    return { step, gain, streak: rw.s, lost, unlocked };
  }

  function buy(rw, id) {
    const it = BY_ID[id];
    if (!it || it.price == null || owns(rw, id)) return false;
    if (rw.p < it.price) return false;
    rw.p -= it.price; rw.own.push(id);
    return true;
  }

  function nextMilestone(rw, today = dayKey()) {
    const s = liveStreak(rw, today);
    return MILESTONES.find(m => !rw.own.includes(m.item) && m.days > s) || null;
  }

  window.Rewards = { STEPS, MILESTONES, ITEMS, BY_ID, dayKey, shift, norm, newer, owns, canClaim, liveStreak, lostStreak, nextStep, claim, buy, nextMilestone };
})();
