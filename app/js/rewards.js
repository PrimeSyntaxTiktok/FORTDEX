/* FortDex — récompenses de connexion : série journalière, éclats, objets à débloquer.
   L'état vit dans PREFS.rw (synchronisé avec le compte). Le solde n'est jamais écrasé d'un appareil à l'autre :
   il se recalcule à partir de ce qui l'a fait bouger, et deux appareils se fusionnent sans rien perdre ni compter deux fois.
   { v: 2, p0: solde repris de l'ancienne version, c: { jour: éclats récupérés }, g: { idCadeau: éclats }, bo: { objet: prix payé },
     p: solde calculé, s: série, b: meilleure série, d: dernier jour récupéré, t: jours récupérés au total,
     own: [objets possédés], eq: { bn: bannière, ti: titre }, et: date du dernier équipement } */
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

  const num = x => Math.max(0, Math.round(+x) || 0);
  const numMap = m => { const o = {}; if (m && typeof m === 'object') Object.keys(m).forEach(k => { const n = num(m[k]); if (n) o[k] = n; }); return o; };
  const sum = m => Object.keys(m).reduce((a, k) => a + m[k], 0);
  const balance = rw => Math.max(0, rw.p0 + sum(rw.c) + sum(rw.g) - sum(rw.bo));

  function norm(rw) {
    rw = rw && typeof rw === 'object' ? rw : {};
    const v2 = rw.v === 2;
    const o = {
      v: 2,
      p0: v2 ? num(rw.p0) : num(rw.p),
      c: v2 ? numMap(rw.c) : {}, g: v2 ? numMap(rw.g) : {}, bo: v2 ? numMap(rw.bo) : {},
      s: num(rw.s), b: num(rw.b), d: typeof rw.d === 'string' ? rw.d : '', t: num(rw.t),
      own: Array.isArray(rw.own) ? rw.own.filter((id, i, a) => BY_ID[id] && a.indexOf(id) === i).sort() : [],
      eq: Object.assign({ bn: 'bn-defaut', ti: 'ti-aucun' }, rw.eq && typeof rw.eq === 'object' ? rw.eq : {}),
      et: num(rw.et),
    };
    o.p = balance(o);
    return o;
  }
  /* Fusion de deux appareils : rien n'est perdu, rien n'est compté deux fois. */
  function merge(a, b) {
    const va = !!(a && a.v === 2), vb = !!(b && b.v === 2);
    a = norm(a); b = norm(b);
    /* Appareil encore sur une ancienne version : son solde inclut déjà ce que l'autre côté a gagné ou dépensé. */
    const deltas = x => sum(x.c) + sum(x.g) - sum(x.bo);
    if (va && !vb) b.p0 = Math.max(0, b.p0 - deltas(a));
    if (vb && !va) a.p0 = Math.max(0, a.p0 - deltas(b));
    const maxMap = (x, y) => { const o = Object.assign({}, x); Object.keys(y).forEach(k => { o[k] = Math.max(o[k] || 0, y[k]); }); return o; };
    const later = (a.d > b.d || (a.d === b.d && (a.s > b.s || (a.s === b.s && a.t >= b.t)))) ? a : b;
    const o = {
      v: 2, p0: Math.max(a.p0, b.p0), c: maxMap(a.c, b.c), g: maxMap(a.g, b.g), bo: maxMap(a.bo, b.bo),
      s: later.s, d: later.d, t: Math.max(later.t, Math.min(a.t, b.t)), b: Math.max(a.b, b.b, later.s),
      own: a.own.concat(b.own.filter(id => !a.own.includes(id))).sort(),
      eq: Object.assign({}, (a.et >= b.et ? a : b).eq), et: Math.max(a.et, b.et),
    };
    o.p = balance(o);
    return o;
  }
  const refresh = rw => { rw.p = balance(rw); return rw; };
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
    rw.c[today] = gain; rw.t += 1; rw.b = Math.max(rw.b, rw.s); rw.d = today; refresh(rw);
    const unlocked = [];
    MILESTONES.forEach(m => { if (rw.s >= m.days && !rw.own.includes(m.item)) { rw.own.push(m.item); unlocked.push(m.item); } });
    rw.own.sort();
    return { step, gain, streak: rw.s, lost, unlocked };
  }

  function buy(rw, id) {
    const it = BY_ID[id];
    if (!it || it.price == null || owns(rw, id)) return false;
    if (refresh(rw).p < it.price) return false;
    rw.bo[id] = it.price; rw.own.push(id); rw.own.sort(); refresh(rw);
    return true;
  }

  /* Cadeau (admin ou parrainage) : identifié par son id, il ne peut être compté qu'une fois. */
  function gift(rw, id, n) { if (!id || rw.g[id]) return false; rw.g[id] = num(n); refresh(rw); return rw.g[id] > 0; }
  function equip(rw, type, id) { rw.eq[type] = id; rw.et = Date.now(); }

  function nextMilestone(rw, today = dayKey()) {
    const s = liveStreak(rw, today);
    return MILESTONES.find(m => !rw.own.includes(m.item) && m.days > s) || null;
  }

  window.Rewards = { STEPS, MILESTONES, ITEMS, BY_ID, dayKey, shift, norm, merge, gift, equip, owns, canClaim, liveStreak, lostStreak, nextStep, claim, buy, nextMilestone };
})();
