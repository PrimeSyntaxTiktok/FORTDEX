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
    { days: 3, item: 'bn-fn-peucommun' },
    { days: 7, item: 'ti-fn-atterri' },
    { days: 14, item: 'th-fnRarete' },
    { days: 21, item: 'ti-fn-butin' },
    { days: 30, item: 'bn-br-13' },
    { days: 30, item: 'ti-fn-ile' },
    { days: 45, item: 'th-fnVictoire' },
    { days: 60, item: 'bn-br-09' },
    { days: 75, item: 'ti-fn-top1' },
    { days: 100, item: 'bn-br-14' },
    { days: 100, item: 'ti-fn-dernier' },
    { days: 150, item: 'bn-fn-mythique' },
  ];

  /* type : bn = bannière, th = fond animé de l'appli, ti = titre. price : éclats (null = palier uniquement).
     Titres : fx 'grad' = texte en dégradé animé, 'l' = animé lettre par lettre. */
  const ITEMS = [
    { id: 'bn-defaut', type: 'bn', fr: 'Ardoise', en: 'Slate', price: 0 },
    ...[
      ['peucommun', 'Peu commun', 'Uncommon', 300], ['xp', 'Expérience', 'Experience', 350], ['construction', 'Construction', 'Build mode', 400],
      ['rare', 'Rare', 'Rare', 450], ['ciel', 'Chute libre', 'Freefall', 500], ['bouclier', 'Bouclier', 'Shield', 550],
      ['potion', 'Potion de bouclier', 'Shield potion', 600], ['largage', 'Largage', 'Supply drop', 650], ['ile', "Carte de l'île", 'Island map', 700],
      ['epique', 'Épique', 'Epic', 750], ['lunette', 'Lunette de sniper', 'Sniper scope', 800], ['degats', 'Dégâts critiques', 'Critical damage', 850],
      ['elim', 'Élimination', 'Elimination', 900], ['coffre', 'Coffre doré', 'Golden chest', 1000], ['faille', 'Faille', 'Rift', 1100],
      ['tempete', 'Mur de tempête', 'Storm wall', 1200], ['lingots', 'Lingots', 'Gold bars', 1300], ['legendaire', 'Légendaire', 'Legendary', 1500],
      ['top1', 'Top 1', 'Number one', 1800], ['mythique', 'Mythique', 'Mythic', null],
    ].map(([k, fr, en, price]) => ({ id: 'bn-fn-' + k, type: 'bn', fr, en, price, set: 'fn' })),
    /* Battle royale réaliste : images img/shop/bn-NN.webp (même ordre que les fichiers) */
    ...[
      ['Tempête violette', 'Purple storm', 1400], ['Ravitaillement', 'Supply balloon', 1000], ['Coffre au trésor', 'Treasure chest', 1500],
      ['Faille céleste', 'Sky rift', 1300], ['En ligne de mire', 'In the crosshairs', 1100], ['Explosion', 'Blast', 1200],
      ['Île en zone', 'Island zone', 1300], ['Fort', 'Fort', 900], ['Couronne d’or', 'Golden crown', 2200],
      ['Butin peu commun', 'Uncommon loot', 900], ['Butin rare', 'Rare loot', 1100], ['Butin épique', 'Epic loot', 1400],
      ['Butin légendaire', 'Legendary loot', 1800], ['Butin mythique', 'Mythic loot', 2400], ['Dôme bouclier', 'Shield dome', 1200],
      ['Fiole bleue', 'Blue flask', 1000], ['Trésor d’or', 'Gold hoard', 1700], ['Bus volant', 'Flying bus', 1600],
      ['Planeur', 'Glider', 1000], ['Décollage', 'Liftoff', 1500],
    ].map(([fr, en, price], i) => ({ id: 'bn-br-' + String(i + 1).padStart(2, '0'), type: 'bn', fr, en, price, set: 'br' })),

    ...[
      ['fnXp', 600], ['fnRecolte', 650], ['fnConstruction', 700], ['fnBouclier', 750], ['fnPotion', 800], ['fnCiel', 850],
      ['fnLargage', 900], ['fnIle', 950], ['fnDegats', 1000], ['fnLunette', 1050], ['fnAtterrissage', 1100], ['fnRarete', 1200],
      ['fnLingots', 1300], ['fnFusee', 1400], ['fnCoffre', 1500], ['fnFaille', 1600], ['fnTourbillon', 1700], ['fnTempete', 1800],
      ['fnTop1', 2000], ['fnVictoire', 2200],
    ].map(([theme, price]) => ({ id: 'th-' + theme, type: 'th', theme, price, set: 'fn' })),
    ...[1800, 1600, 1700, 2400, 2000, 1500, 2200, 2100, 1800, 2000, 1900, 2300, 1700, 2000, 2100, 2200, 1600, 1900, 3000, 3200]
      .map((price, i) => { const theme = 'br' + String(i + 1).padStart(2, '0'); return { id: 'th-' + theme, type: 'th', theme, price, set: 'br' }; }),

    { id: 'ti-aucun', type: 'ti', fr: 'Aucun titre', en: 'No title', price: 0 },
    ...[
      ['bot', 'Bot', 'Bot', 200], ['campeur', 'Campeur', 'Camper', 250, 'grad'], ['rusher', 'Rusher', 'Rusher', 300],
      ['sweat', 'Sweat', 'Sweaty', 350, 'l'], ['atterri', 'Premier atterri', 'First to land', 400, 'l'], ['planeur', 'As du planeur', 'Glider ace', 450, 'l'],
      ['coffres', 'Chasseur de coffres', 'Chest hunter', 500, 'l'], ['bouclier', 'Bouclier max', 'Full shield', 550], ['batisseur', 'Bâtisseur fou', 'Mad builder', 600, 'l'],
      ['90', 'Pro du 90', '90s pro', 650, 'l'], ['butin', 'Roi du butin', 'Loot king', 700], ['or', "Collecteur d'or", 'Gold collector', 750, 'grad'],
      ['sniper', "Sniper d'élite", 'Elite sniper', 800, 'grad'], ['elim', 'Élimination', 'Eliminated', 850], ['faille', 'Maître des failles', 'Rift master', 900],
      ['zone', 'Roi de la zone', 'Zone king', 950], ['ile', "Légende de l'île", 'Island legend', 1000, 'grad'], ['tempete', 'Survivant de la tempête', 'Storm survivor', 1100, 'grad'],
      ['dernier', 'Dernier debout', 'Last one standing', 1200], ['top1', 'Top 1', 'Number one', null, 'grad'],
    ].map(([k, fr, en, price, fx]) => ({ id: 'ti-fn-' + k, type: 'ti', fr, en, price, fx, set: 'fn' })),
  ];
  const BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  /* Les objets de palier ne s'achètent pas. */
  MILESTONES.forEach(m => { BY_ID[m.item].price = null; });
  const FREE = ITEMS.filter(i => i.price === 0).map(i => i.id);

  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shift = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };

  const num = x => Math.max(0, Math.round(+x) || 0);
  const numMap = m => { const o = {}; if (m && typeof m === 'object') Object.keys(m).forEach(k => { const n = num(m[k]); if (n) o[k] = n; }); return o; };
  const sum = m => Object.keys(m).reduce((a, k) => a + m[k], 0);
  /* Achats d'objets retirés de la boutique : on les oublie, donc les éclats sont rendus. */
  const known = m => { Object.keys(m).forEach(k => { if (!BY_ID[k]) delete m[k]; }); return m; };
  const balance = rw => Math.max(0, rw.p0 + sum(rw.c) + sum(rw.g) - sum(rw.bo));

  function norm(rw) {
    rw = rw && typeof rw === 'object' ? rw : {};
    const v2 = rw.v === 2;
    const o = {
      v: 2,
      p0: v2 ? num(rw.p0) : num(rw.p),
      c: v2 ? numMap(rw.c) : {}, g: v2 ? numMap(rw.g) : {}, bo: v2 ? known(numMap(rw.bo)) : {},
      s: num(rw.s), b: num(rw.b), d: typeof rw.d === 'string' ? rw.d : '', t: num(rw.t),
      own: Array.isArray(rw.own) ? rw.own.filter((id, i, a) => BY_ID[id] && a.indexOf(id) === i).sort() : [],
      eq: Object.assign({ bn: 'bn-defaut', ti: 'ti-aucun' }, rw.eq && typeof rw.eq === 'object' ? rw.eq : {}),
      et: num(rw.et),
    };
    if (!BY_ID[o.eq.bn]) o.eq.bn = 'bn-defaut';
    if (!BY_ID[o.eq.ti]) o.eq.ti = 'ti-aucun';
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
