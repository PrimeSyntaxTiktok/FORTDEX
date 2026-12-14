/* FortDex — le Pokédex des esprits Fortnite (partagé Windows / Android / Web). */
(function () {
  'use strict';

  const REMOTE_BASE = 'https://raw.githubusercontent.com/PrimeSyntaxTiktok/FORTDEX/main/app/';
  const LS = { data: 'fortdex.data', coll: 'fortdex.collection', prefs: 'fortdex.prefs', filters: 'fortdex.filters.v2', owner: 'fortdex.collOwner' };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
  const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  const ICON = {
    chk: '<svg viewBox="0 0 24 24" class="chk-svg"><circle cx="12" cy="12" r="10"/><path d="M7.2 12.4l3.2 3.2 6.6-7"/></svg>',
    crown: '<svg viewBox="0 0 24 24"><path d="M2.5 7.5 7 11.2 12 4l5 7.2 4.5-3.7L19.6 18H4.4zM4.5 19.5h15V21h-15z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M11 4h2v9l3.5-3.5 1.4 1.4L12 16.8 6.1 10.9l1.4-1.4L11 13zM5 18h14v2H5z"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M11 20h2v-9l3.5 3.5 1.4-1.4L12 7.2l-5.9 5.9 1.4 1.4L11 11zM5 4h14v2H5z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M17.7 6.3A8 8 0 1 0 20 12h-2a6 6 0 1 1-1.8-4.2L13 11h7V4z"/></svg>',
    windows: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10 4.5v7H3zm8-1.1L21 3v8.5H11zM3 12.5h7v7l-7-1zm8 0h10V21l-10-1.4z"/></svg>',
    android: '<svg viewBox="0 0 24 24"><path d="M17.6 9.5 19.4 6.4l-.9-.5-1.8 3.1A10.8 10.8 0 0 0 12 8a10.8 10.8 0 0 0-4.7 1L5.5 5.9l-.9.5 1.8 3.1A9.9 9.9 0 0 0 2 17h20a9.9 9.9 0 0 0-4.4-7.5zM7 14.3a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3zm10 0a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.4 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-9 2.2-9 5.5V22h18v-2.5c0-3.3-4.6-5.5-9-5.5z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h8V8a4 4 0 0 0-8 0z"/></svg>',
    logout: '<svg viewBox="0 0 24 24"><path d="M10 17v-3H3v-4h7V7l5 5zm2-15h7a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-7v-2h7V4h-7z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z"/></svg>',
    qr: '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zm2 2h2v2h-2zm-6 2h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zm2 2h2v2h-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5 5-1.4 1.4-5-5A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M3 17.2V21h3.8l11-11-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8z"/></svg>',
  };
  const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="rgba(255,255,255,.22)" d="M50 12c18 0 30 13 30 30v40l-8-5-7 5-8-5-7 5-8-5-7 5-8-5-7 5V42c0-17 12-30 30-30z"/><text x="50" y="58" font-size="30" font-family="Arial" font-weight="900" text-anchor="middle" fill="rgba(255,255,255,.55)">?</text></svg>');

  /* ───────────── Préférences & langue ───────────── */
  /* Page Carte retirée (1.9.7) : on efface la carte gardée sur l'appareil. */
  ['fr', 'en'].forEach(l => { try { localStorage.removeItem('fortdex.map.' + l); } catch (e) { /* rien */ } });
  const SYNCED = ['lang', 'showEn', 'theme', 'motion', 'xmasAuto', 'rw', 'pt'];
  const savedPrefs = store.get(LS.prefs, {});
  let PREFS = Object.assign({ showEn: true, motion: true, theme: 'nuit', xmasAuto: true, autoUpdate: true, langChosen: false, lang: /^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en' }, savedPrefs);
  if ('reduceMotion' in savedPrefs && !('motion' in savedPrefs)) PREFS.motion = !savedPrefs.reduceMotion;
  delete PREFS.reduceMotion; delete PREFS.stats;
  const EN = () => PREFS.lang === 'en';
  const L = (fr, en) => (EN() ? en : fr);
  const LOC = () => (EN() ? 'en-GB' : 'fr-FR');
  const fmtNum = n => n == null ? '—' : Number(n).toLocaleString(LOC());
  const RW = () => (PREFS.rw = Rewards.norm(PREFS.rw));
  /* Chaque réglage synchronisé garde la date de sa dernière modification (PREFS.pt), pour la fusion entre appareils. */
  function savePrefs(syncKey) {
    if (syncKey && SYNCED.includes(syncKey)) {
      const now = Date.now();
      if (syncKey !== 'rw') { PREFS.pt = Object.assign({}, PREFS.pt); PREFS.pt[syncKey] = now; if (syncKey === 'theme') PREFS.pt.xmasAuto = now; }
      COLL.updatedMs = now; store.set(LS.coll, COLL);
    }
    store.set(LS.prefs, PREFS);
    if (syncKey && SYNCED.includes(syncKey)) { if (syncKey === 'rw') Cloud.pushNow(); else Cloud.queueSave(); }
  }
  /* Fonds à débloquer : un fond verrouillé non possédé retombe sur Nuit. */
  const themeOwned = id => { const th = FX.THEMES.find(x => x.id === id); return !!th && (!th.lock || Rewards.owns(RW(), 'th-' + id)); };
  const effectiveTheme = () => (PREFS.xmasAuto && FX.isDecember()) ? 'noel' : (themeOwned(PREFS.theme) ? PREFS.theme : 'nuit');
  const applyTheme = () => FX.apply(effectiveTheme(), PREFS.motion);

  /* ───────────── Données ───────────── */
  let DB = null;
  const IDX = { season: {}, rarity: {}, variant: {}, sprite: {} };
  function indexData(d) {
    DB = d;
    IDX.season = {}; IDX.rarity = {}; IDX.variant = {}; IDX.sprite = {};
    d.seasons.forEach((s, i) => { s.order = i; IDX.season[s.id] = s; });
    d.rarities.forEach((r, i) => { r.order = i; IDX.rarity[r.id] = r; });
    d.variants.forEach(v => { IDX.variant[v.id] = v; });
    d.sprites.forEach(sp => {
      IDX.sprite[sp.id] = sp;
      sp._search = norm([sp.name, sp.name_en, sp.ability, sp.effect, sp.effect_en, sp.variants.map(v => (v.name_en || '') + ' ' + (v.name || '')).join(' '), sp.variants.map(v => IDX.variant[v.id] ? IDX.variant[v.id].name + ' ' + IDX.variant[v.id].name_en : '').join(' '), (sp.tags || []).join(' '), (IDX.season[sp.season] || {}).name, (IDX.season[sp.season] || {}).name_en, IDX.rarity[sp.rarity] && IDX.rarity[sp.rarity].name].join(' '));
    });
    d.seasons.forEach(s => { s.sprites = d.sprites.filter(sp => sp.season === s.id); s.available = d.sprites.filter(sp => sp.seasons.includes(s.id)); });
  }
  const chapName = s => EN() ? s.chapter.replace('Chapitre', 'Chapter').replace('Infinité', 'Infinite') : s.chapter;
  const seasonLbl = s => EN() ? s.label.replace('Mini-saison', 'Mini Season').replace('Saison', 'Season') : s.label;
  const seasonNm = s => (EN() ? s.name_en : s.name) || s.name;
  const seasonTitle = s => { const n = seasonNm(s); return (n === chapName(s) || /^(Chapitre|Chapter) /.test(n)) ? seasonLbl(s) : `${seasonLbl(s)} — ${n}`; };
  const seasonShort = id => { const s = IDX.season[id]; return s ? `${chapName(s).replace(/^(Chapitre|Chapter) /, 'Ch. ')} · ${seasonLbl(s)}` : id; };
  const rarityName = id => { const r = IDX.rarity[id] || {}; return (EN() ? ({ rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic', world: 'World' }[id]) : r.name) || r.name || '—'; };
  const isLive = sp => !sp.vaulted && sp.seasons.includes(DB.current);
  const spriteSeasons = () => DB.seasons.filter(s => s.available.length);
  const latestSeason = () => { const l = spriteSeasons(); return l.some(s => s.id === DB.current) ? DB.current : (l.length ? l[l.length - 1].id : 'all'); };

  async function loadData() {
    let bundled = null;
    try { const r = await fetch('data/esprits.json', { cache: 'no-cache' }); bundled = await r.json(); } catch (e) { console.warn('données locales indisponibles', e); }
    const cached = store.get(LS.data, null);
    let d = bundled;
    if (cached && cached.schema === 1 && (!bundled || String(cached.dataVersion) > String(bundled.dataVersion))) d = cached;
    if (!d) d = await fetchRemoteData();
    indexData(d);
  }
  async function fetchRemoteData() {
    const r = await fetch(REMOTE_BASE + 'data/esprits.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function refreshRemote(manual) {
    try {
      const d = await fetchRemoteData();
      if (!d || d.schema !== 1 || !Array.isArray(d.sprites)) throw new Error('format inattendu');
      if (String(d.dataVersion) > String(DB.dataVersion)) {
        const before = new Set(DB.sprites.map(s => s.id));
        store.set(LS.data, d);
        indexData(d);
        const added = d.sprites.filter(s => !before.has(s.id)).length;
        toast(added ? L(`${added} nouvel${added > 1 ? 's' : ''} esprit${added > 1 ? 's' : ''} !`, `${added} new sprite${added > 1 ? 's' : ''}!`) : L('Base des esprits mise à jour.', 'Sprite database updated.'), 'ok');
        render(true);
      } else if (manual) toast(L('La base est déjà à jour.', 'Already up to date.'), 'ok');
    } catch (e) { if (manual) toast(L('Actualisation impossible.', 'Could not refresh.'), 'err'); }
  }

  /* ───────────── Collection : obtenu (coche verte) + maîtrisé (couronne), par variante ───────────── */
  function migrateColl(c) {
    c = c && typeof c === 'object' ? c : {};
    const sprites = c.sprites && typeof c.sprites === 'object' ? c.sprites : {};
    Object.keys(sprites).forEach(id => {
      const e = sprites[id] || {};
      e.forms = e.forms || {}; e.mforms = e.mforms || {}; e.u = e.u && typeof e.u === 'object' ? e.u : {};
      if (e.mastered) {
        const sp = IDX.sprite[id];
        const owned = Object.keys(e.forms).filter(k => e.forms[k]);
        const list = owned.length ? owned : [sp ? sp.variants[0].id : 'base'];
        list.forEach(v => { e.forms[v] = true; e.mforms[v] = true; });
      }
      delete e.mastered;
      sprites[id] = e;
    });
    let ms = c.updatedMs || 0;
    if (!ms && c.updated) ms = Date.parse(c.updated) || 0;
    return { v: 2, sprites, updatedMs: ms };
  }
  let COLL = { v: 2, sprites: {}, updatedMs: 0 };
  const saveColl = () => { COLL.updatedMs = Date.now(); store.set(LS.coll, COLL); Cloud.queueSave(); };
  const entry = id => COLL.sprites[id] || { forms: {}, mforms: {} };
  const ensure = id => { const e = COLL.sprites[id] = COLL.sprites[id] || {}; e.forms = e.forms || {}; e.mforms = e.mforms || {}; e.u = e.u || {}; return e; };
  /* Date de modification d'une variante : sert à fusionner les appareils, même pour une variante retirée. */
  const stamp = (id, vs) => { const e = ensure(id), now = Date.now(); vs.forEach(v => { e.u[v] = now; }); };
  const variantKeys = e => e ? Object.keys(Object.assign({}, e.forms, e.mforms, e.u)) : [];
  const hasF = (id, v) => !!(entry(id).forms || {})[v];
  const hasM = (id, v) => !!(entry(id).mforms || {})[v];
  const ownedForms = sp => sp.variants.filter(v => hasF(sp.id, v.id)).length;
  const masteredForms = sp => sp.variants.filter(v => hasM(sp.id, v.id)).length;
  const isOwned = sp => ownedForms(sp) > 0;
  const isComplete = sp => ownedForms(sp) === sp.variants.length;
  const isMastered = sp => masteredForms(sp) === sp.variants.length;
  function setForm(id, v, on) { const e = ensure(id); stamp(id, [v]); if (on) e.forms[v] = true; else { delete e.forms[v]; delete e.mforms[v]; } }
  function setMaster(id, v, on) { const e = ensure(id); stamp(id, [v]); if (on) { e.mforms[v] = true; e.forms[v] = true; } else delete e.mforms[v]; }
  const snapshot = id => JSON.parse(JSON.stringify(entry(id)));
  const restore = (id, snap) => { const keys = variantKeys(COLL.sprites[id]).concat(variantKeys(snap)); COLL.sprites[id] = snap; stamp(id, keys); saveColl(); afterChange(id); };

  function stats(list) {
    list = list || DB.sprites;
    let forms = 0, ownedF = 0, mastF = 0;
    list.forEach(sp => { forms += sp.variants.length; ownedF += ownedForms(sp); mastF += masteredForms(sp); });
    const owned = list.filter(isOwned).length;
    return { total: list.length, owned, forms, ownedF, mastF, complete: list.filter(isComplete).length, mastered: list.filter(isMastered).length, p: pct(owned, list.length), pf: pct(ownedF, forms), pm: pct(mastF, forms) };
  }

  /* ───────────── Rendu commun ───────────── */
  const imgSrc = key => key ? `img/sprites/${key}.webp` : PLACEHOLDER;
  window.__fdImgFail = function (img) {
    const key = img.getAttribute('data-key');
    if (key && !img.dataset.remote) { img.dataset.remote = '1'; img.src = REMOTE_BASE + `img/sprites/${key}.webp`; return; }
    img.onerror = null; img.src = PLACEHOLDER;
  };
  const spName = sp => (EN() ? sp.name_en : sp.name) || sp.name;
  const spAlt = sp => (EN() ? sp.name : sp.name_en);
  const spEffect = sp => (EN() ? sp.effect_en : sp.effect) || sp.effect;
  function art(sp, key, cls = '') {
    key = key || sp.img;
    return `<div class="art rc-${sp.rarity} ${cls}"><img loading="lazy" decoding="async" alt="${esc(spName(sp))}" src="${imgSrc(key)}" data-key="${esc(key || '')}" onerror="__fdImgFail(this)"></div>`;
  }
  const rarityPill = id => `<span class="pill r-${id}">${esc(rarityName(id))}</span>`;
  const numStr = n => '#' + String(n).padStart(3, '0');
  const spNum = sp => sp.code ? numStr(sp.code) : '';
  const vName = id => { const v = IDX.variant[id] || {}; return (EN() ? v.name_en : v.name) || id; };
  const vLabel = (sp, v) => EN() ? (v.name_en || `${(IDX.variant[v.id] || {}).name_en || v.id} ${sp.name_en}`) : (v.name || vName(v.id));
  const vBonus = v => (EN() && v.bonus_en) || (IDX.variant[v.id] || {}).effect || '';

  const chkTitle = on => on ? L('Obtenue · toucher pour retirer', 'Owned · tap to remove') : L('Marquer comme obtenue', 'Mark as owned');
  const crTitle = on => on ? L('Maîtrisée · toucher pour retirer', 'Mastered · tap to remove') : L('Marquer comme maîtrisée (niveau 5)', 'Mark as mastered (level 5)');
  const chkBtn = (sp, v, cls = '') => { const on = hasF(sp.id, v.id); return `<button class="vchk ${cls} ${on ? 'on' : ''}" data-chk="${sp.id}" data-v="${v.id}" aria-pressed="${on}" title="${chkTitle(on)}">${ICON.chk}</button>`; };
  const vcrBtn = (sp, v, cls = '') => { const on = hasM(sp.id, v.id); return `<button class="vcrown ${cls} ${on ? 'on' : ''}" data-vcrown="${sp.id}" data-v="${v.id}" aria-pressed="${on}" title="${crTitle(on)}">${ICON.crown}</button>`; };
  function vtile(sp, v) {
    const on = hasF(sp.id, v.id), m = hasM(sp.id, v.id);
    return `<div class="vtile ${on ? 'on' : ''} ${m ? 'm' : ''}" data-tile="${sp.id}|${v.id}">
      <button class="vt-art" data-open="${sp.id}" data-ov="${v.id}" title="${esc(spName(sp))} · ${esc(vLabel(sp, v))}">${art(sp, v.img || sp.img)}</button>
      <span class="vt-name ${EN() ? 'long' : ''}">${esc(vLabel(sp, v))}</span>${chkBtn(sp, v)}${vcrBtn(sp, v)}</div>`;
  }
  function rowChk(sp) {
    const of = ownedForms(sp), tot = sp.variants.length;
    const st = of === tot ? 'on' : of ? 'part' : '';
    return `<button class="rchk ${st}" data-allchk="${sp.id}" title="${of === tot ? L('Tout retirer', 'Remove all') : L('Toutes obtenues', 'Mark all owned')}">${ICON.chk}<span><b>${of}</b>/${tot}</span></button>`;
  }
  function rowCrown(sp, cls = '') {
    const m = masteredForms(sp), tot = sp.variants.length;
    const st = m === tot ? 'on' : m ? 'part' : '';
    return `<button class="crown ${cls} ${st}" data-crown="${sp.id}" title="${m === tot ? L('Tout démaîtriser', 'Unmaster all') : L('Tout maîtriser', 'Master all')}">${ICON.crown}${tot > 1 && !cls ? `<span>${m}/${tot}</span>` : ''}</button>`;
  }
  function spriteRow(sp, i) {
    const live = isLive(sp);
    return `<article class="srow ${isComplete(sp) ? 'done' : ''}" data-sid="${sp.id}" style="--rcol: var(--${sp.rarity}); --i:${Math.min(i || 0, 14)}">
      <div class="srow-info" data-open="${sp.id}">
        ${art(sp)}
        <div class="srow-txt">
          <div class="srow-top"><span class="num">${spNum(sp)}</span>${rarityPill(sp.rarity)}${live ? `<span class="pill live">${L('En jeu', 'Live')}</span>` : ''}</div>
          <h3>${esc(spName(sp))}</h3>
          <p>${esc(spEffect(sp))}</p>
        </div>
        <div class="srow-side">${rowChk(sp)}${rowCrown(sp)}</div>
      </div>
      <div class="vstrip">${sp.variants.map(v => vtile(sp, v)).join('')}</div>
    </article>`;
  }
  let GROUPS = {};
  const groupProg = s => `<span class="gm" title="${L('Variantes maîtrisées', 'Mastered variants')}">${ICON.crown} ${s.mastF}/${s.forms}</span><span class="go" title="${L('Variantes obtenues', 'Owned variants')}">${ICON.chk} ${s.ownedF}/${s.forms}</span><div class="track"><i style="width:${s.pf}%"></i><b style="width:${s.pm}%"></b></div>`;
  function rowsSection(key, title, list, extra = '') {
    GROUPS[key] = list.map(s => s.id);
    return `<section class="sgroup">
      <header class="sgroup-head"><h2 class="h-display">${title}</h2>${extra}<div class="gprog" data-gprog="${key}">${groupProg(stats(list))}</div></header>
      <div class="srows">${list.map(spriteRow).join('')}</div></section>`;
  }
  function syncSprite(id) {
    const sp = IDX.sprite[id]; if (!sp) return;
    $$(`.srow[data-sid="${id}"]`).forEach(row => {
      sp.variants.forEach(v => {
        const tile = row.querySelector(`[data-tile="${id}|${v.id}"]`); if (!tile) return;
        const on = hasF(id, v.id), m = hasM(id, v.id);
        tile.classList.toggle('on', on); tile.classList.toggle('m', m);
        const c = tile.querySelector('.vchk'); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); c.title = chkTitle(on);
        const k = tile.querySelector('.vcrown'); k.classList.toggle('on', m); k.setAttribute('aria-pressed', m); k.title = crTitle(m);
      });
      row.classList.toggle('done', isComplete(sp));
      const rc = row.querySelector('.rchk'); if (rc) rc.outerHTML = rowChk(sp);
      const cr = row.querySelector('.srow-side .crown'); if (cr) cr.outerHTML = rowCrown(sp);
    });
  }
  function syncGroups() {
    $$('[data-gprog]').forEach(el => { const l = (GROUPS[el.dataset.gprog] || []).map(i => IDX.sprite[i]).filter(Boolean); el.innerHTML = groupProg(stats(l)); });
    const hs = $('#headStat'); if (hs) hs.innerHTML = headStat(stats());
  }
  const headStat = s => `<b>${s.ownedF}<small>/${s.forms}</small></b><span>${L('variantes', 'variants')} · <i class="crown-inline">${ICON.crown}</i> ${s.mastF} ${L(s.mastF > 1 ? 'maîtrisées' : 'maîtrisée', 'mastered')}</span>`;
  function pop(el) { if (!el || !PREFS.motion) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

  /* ───────────── Vues ───────────── */
  const views = {};
  const pageHead = (title, extra = '') => `<div class="page-head"><h1 class="h-display">${title}</h1>${extra}</div>`;

  /* Esprits (page par défaut) */
  const DEF_F = { q: '', season: 'all', rarity: [], status: 'all', sort: 'season' };
  let F = Object.assign({}, DEF_F, store.get(LS.filters, {}));
  if (!Array.isArray(F.rarity)) F.rarity = [];
  function filtered() {
    const q = norm(F.q).trim();
    const terms = q ? q.split(/\s+/) : [];
    const list = DB.sprites.filter(sp => {
      if (terms.length && !terms.every(t => sp._search.includes(t) || spNum(sp).includes(t))) return false;
      if (F.season !== 'all' && !sp.seasons.includes(F.season)) return false;
      if (F.rarity.length && !F.rarity.includes(sp.rarity)) return false;
      switch (F.status) {
        case 'live': if (!isLive(sp)) return false; break;
        case 'missing': if (isComplete(sp)) return false; break;
        case 'complete': if (!isComplete(sp)) return false; break;
        case 'mastered': if (!isMastered(sp)) return false; break;
        case 'unmastered': if (isMastered(sp)) return false; break;
      }
      return true;
    });
    const R = id => (IDX.rarity[id] || {}).order || 0;
    const sorts = {
      season: (a, b) => IDX.season[b.season].order - IDX.season[a.season].order || a.num - b.num,
      num: (a, b) => a.num - b.num,
      name: (a, b) => spName(a).localeCompare(spName(b), LOC()),
      rarity: (a, b) => R(b.rarity) - R(a.rarity) || a.num - b.num,
      progress: (a, b) => (ownedForms(a) / a.variants.length) - (ownedForms(b) / b.variants.length) || a.num - b.num,
    };
    return list.sort(sorts[F.sort] || sorts.season);
  }
  views.esprits = function (_, params) {
    if (params) {
      Object.assign(F, DEF_F, { rarity: [], q: F.q });
      if (params.get('season')) F.season = params.get('season');
      if (params.has('q')) F.q = params.get('q');
      if (params.get('status')) F.status = params.get('status');
      if (params.get('rarity')) F.rarity = [params.get('rarity')];
      saveFilters();
    }
    const chip = (key, val, label) => `<button class="chip ${F[key] === val ? 'on' : ''}" data-f="${key}" data-v="${val}">${esc(label)}</button>`;
    return `${pageHead(L('Esprits', 'Sprites'), `<div class="head-stat" id="headStat">${headStat(stats())}</div>`)}
    <div class="filters" id="filters">
      <div class="filter-row">
        ${chip('status', 'all', L('Tous', 'All'))}${chip('status', 'live', L('En jeu', 'Live'))}${chip('status', 'missing', L('À compléter', 'Incomplete'))}${chip('status', 'complete', L('Complets', 'Complete'))}${chip('status', 'mastered', L('Maîtrisés', 'Mastered'))}${chip('status', 'unmastered', L('Non maîtrisés', 'Not mastered'))}
      </div>
      <div class="filter-row">
        ${DB.rarities.filter(r => DB.sprites.some(s => s.rarity === r.id)).map(r => `<button class="chip ${F.rarity.includes(r.id) ? 'on' : ''}" data-rar="${r.id}" style="--c:${r.color}"><i class="sw"></i>${esc(rarityName(r.id))}</button>`).join('')}
      </div>
      <div class="filter-row">
        <select class="select" data-fsel="season"><option value="all">${L('Toutes les saisons', 'All seasons')}</option>${spriteSeasons().slice().reverse().map(s => `<option value="${s.id}" ${F.season === s.id ? 'selected' : ''}>${esc(seasonShort(s.id))} — ${esc(seasonNm(s))}</option>`).join('')}</select>
        <select class="select" data-fsel="sort">
          ${[['season', L('Par saison', 'By season')], ['num', L('Numéro', 'Number')], ['name', L('Nom (A → Z)', 'Name (A → Z)')], ['rarity', L('Rareté', 'Rarity')], ['progress', L('Moins complétés', 'Least complete')]].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <button class="btn sm ghost" data-reset-filters>${L('Réinitialiser', 'Reset')}</button>
        <span class="result-count" id="resultCount"></span>
      </div>
    </div>
    <div id="dexResults"></div>`;
  };
  function renderDexResults() {
    const box = $('#dexResults'); if (!box) return;
    const list = filtered();
    GROUPS = {};
    $('#resultCount').textContent = `${list.length} ${L(list.length > 1 ? 'esprits' : 'esprit', list.length > 1 ? 'sprites' : 'sprite')}`;
    if (!list.length) { box.innerHTML = `<div class="empty"><b>${L('Aucun esprit trouvé', 'No sprite found')}</b></div>`; VIEW_LIST = []; return; }
    if (F.sort === 'season') {
      /* Esprits d'anciennes saisons remis en jeu : affichés aussi sous la saison en cours */
      const back = list.filter(sp => sp.season !== DB.current && sp.seasons.includes(DB.current));
      const by = {};
      list.forEach(sp => { if (!(F.season === DB.current && back.includes(sp))) (by[sp.season] = by[sp.season] || []).push(sp); });
      const order = DB.seasons.slice().reverse().filter(s => by[s.id] || (s.id === DB.current && back.length));
      const cur = IDX.season[DB.current];
      box.innerHTML = order.map(s => {
        let h = by[s.id] ? rowsSection(s.id, `<small class="chap">${esc(chapName(s))}</small>${esc(seasonTitle(s))}`, by[s.id], s.id === DB.current ? `<span class="pill live">${L('En cours', 'Current')}</span>` : '') : '';
        if (s.id === DB.current && back.length) h += rowsSection('back', `<small class="chap">${esc(chapName(cur))} · ${esc(seasonTitle(cur))}</small>${L('De retour', 'Back in the game')}`, back, `<span class="pill live">${L('En cours', 'Current')}</span>`);
        return h;
      }).join('');
      VIEW_LIST = [...new Set(order.flatMap(s => (GROUPS[s.id] || []).concat(s.id === DB.current ? GROUPS.back || [] : [])))];
    } else {
      box.innerHTML = rowsSection('all', L('Résultats', 'Results'), list);
      VIEW_LIST = list.map(s => s.id);
    }
  }

  /* Saisons : uniquement celles avec des esprits, de la plus récente à la plus ancienne */
  views.saisons = function () {
    let html = `${pageHead(L('Saisons', 'Seasons'))}<div class="timeline">`;
    let chapter = '';
    spriteSeasons().slice().reverse().forEach((s, i) => {
      if (s.chapter !== chapter) { chapter = s.chapter; html += `<div class="chapter-label">${esc(chapName(s))}</div>`; }
      const list = s.available, st = stats(list), isCur = s.id === DB.current;
      html += `<div class="panel season has ${isCur ? 'current-s' : ''}" data-href="#/saison/${s.id}" style="--i:${i}">
        <div class="season-top">
          <h3 class="h-display">${esc(seasonTitle(s))}</h3>
          ${isCur ? `<span class="pill live">${L('En cours', 'Current')}</span>` : ''}
          <span class="meta">${fmtDate(s.start)} → ${fmtDate(s.end)}</span>
          <span class="count">${s.sprites.length ? `${s.sprites.length}<small>${L(s.sprites.length > 1 ? 'nouveaux' : 'nouveau', 'new')}</small>` : `${list.length}<small>${L('disponibles', 'available')}</small>`}</span>
        </div>
        <div class="season-faces">${list.slice(0, 18).map(sp => art(sp)).join('')}${list.length > 18 ? `<span class="pill">+${list.length - 18}</span>` : ''}</div>
        <div class="sfoot"><span class="go">${ICON.chk} ${st.ownedF}/${st.forms}</span><span class="gm">${ICON.crown} ${st.mastF}/${st.forms}</span><div class="track"><i style="width:${st.pf}%"></i></div></div>
      </div>`;
    });
    return html + '</div>';
  };

  views.saison = function (id) {
    const s = IDX.season[id];
    if (!s || !s.available.length) return notFound();
    const list = s.available;
    const ss = spriteSeasons();
    const i = ss.indexOf(s);
    const prev = ss[i - 1], next = ss[i + 1];
    const vids = [...new Set(s.sprites.flatMap(sp => sp.variants.map(v => v.id)))].filter(v => v !== 'base');
    const returning = list.filter(sp => sp.season !== s.id);
    let html = `<section class="season-hero">
      <div class="crumbs"><a href="#/saisons">${L('Saisons', 'Seasons')}</a> › ${esc(chapName(s))}</div>
      <h1 class="h-display">${esc(seasonTitle(s))}</h1>
      ${!EN() && s.summary ? `<p>${esc(s.summary)}</p>` : ''}
      <div class="facts">
        ${s.id === DB.current ? `<span class="pill live">${L('En cours', 'Current')}</span>` : ''}
        <span class="pill">${fmtDate(s.start)} → ${fmtDate(s.end)}</span>
        <span class="pill">${esc(s.version)}</span>
      </div>
      <div class="season-nav">
        ${prev ? `<a class="btn sm" href="#/saison/${prev.id}">${ICON.left} ${esc(seasonShort(prev.id))}</a>` : ''}
        ${next ? `<a class="btn sm" href="#/saison/${next.id}">${esc(seasonShort(next.id))} ${ICON.right}</a>` : ''}
      </div>
    </section>`;
    if (vids.length) html += `<div class="variants-strip">${vids.map(v => `<div class="vchip"><b>${esc(vName(v))}</b>${!EN() ? `<span>${esc(IDX.variant[v].effect)}</span>` : ''}</div>`).join('')}</div>`;
    GROUPS = {};
    const R = x => (IDX.rarity[x] || {}).order || 0;
    const fresh = s.sprites.slice().sort((x, y) => R(y.rarity) - R(x.rarity) || x.num - y.num);
    if (fresh.length) html += rowsSection('new', `${L('Nouveaux esprits', 'New sprites')} <span class="dim small">(${fresh.length})</span>`, fresh);
    const unvaulted = returning.length && returning.every(sp => sp.tags.includes('Retour'));
    if (returning.length) html += rowsSection('back', `${unvaulted ? L('De retour', 'Back in the game') : L('Toujours disponibles', 'Still available')} <span class="dim small">(${returning.length})</span>`, returning);
    VIEW_LIST = fresh.concat(returning).map(x => x.id);
    return html;
  };

  views.collection = function () {
    const st = stats();
    const C = 2 * Math.PI * 80;
    const seasonRows = spriteSeasons().filter(s => s.sprites.length).slice().reverse().map(s => { const x = stats(s.sprites); return `<div class="bar-row" data-href="#/esprits?season=${s.id}"><span class="lbl">${esc(seasonShort(s.id))}<small>${esc(seasonNm(s))}</small></span><div class="track"><i style="width:${x.pf}%"></i><b style="width:${x.pm}%"></b></div><span class="v">${x.ownedF}/${x.forms}</span></div>`; }).join('');
    const rarRows = DB.rarities.map(r => { const l = DB.sprites.filter(s => s.rarity === r.id); if (!l.length) return ''; const x = stats(l); return `<div class="bar-row" data-href="#/esprits?rarity=${r.id}"><span class="lbl">${esc(rarityName(r.id))}</span><div class="track"><i style="width:${x.pf}%;background:${r.color}"></i></div><span class="v">${x.ownedF}/${x.forms}</span></div>`; }).join('');
    const varRows = DB.variants.map(v => {
      const l = DB.sprites.filter(s => s.variants.some(x => x.id === v.id)); if (!l.length) return '';
      const own = l.filter(s => hasF(s.id, v.id)).length;
      return `<div class="bar-row"><span class="lbl">${esc(vName(v.id))}</span><div class="track"><i style="width:${pct(own, l.length)}%"></i></div><span class="v">${own}/${l.length}</span></div>`;
    }).join('');
    const cur = IDX.season[DB.current];
    const missingCur = cur ? cur.available.filter(s => !isComplete(s)) : [];
    GROUPS = {};
    return `${pageHead(L('Collection', 'Collection'))}
    <div class="coll-top">
      <div class="panel ring-card">
        <div class="ring"><svg viewBox="0 0 190 190"><circle class="bg" cx="95" cy="95" r="80"/><circle class="fg" cx="95" cy="95" r="80" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - st.pf / 100)}"/><circle class="fm" cx="95" cy="95" r="66" stroke-dasharray="${2 * Math.PI * 66}" stroke-dashoffset="${2 * Math.PI * 66 * (1 - st.pm / 100)}"/></svg>
          <div class="val"><b>${st.pf}%</b><span>${st.ownedF} / ${st.forms}</span></div></div>
        <div class="facts-grid">
          <div class="fact"><small>${L('Variantes obtenues', 'Owned variants')}</small><b class="t-ok">${st.ownedF}</b></div>
          <div class="fact"><small>${L('Variantes maîtrisées', 'Mastered variants')}</small><b class="t-gold">${st.mastF}</b></div>
          <div class="fact"><small>${L('Esprits complets', 'Complete sprites')}</small><b>${st.complete} / ${st.total}</b></div>
          <div class="fact"><small>${L('Esprits maîtrisés', 'Mastered sprites')}</small><b>${st.mastered} / ${st.total}</b></div>
        </div>
      </div>
      <div class="panel bars"><h3 class="h-display">${L('Par saison', 'By season')}</h3>${seasonRows}</div>
    </div>
    <div class="two-col section">
      <div class="panel bars"><h3 class="h-display">${L('Par rareté', 'By rarity')}</h3>${rarRows}</div>
      <div class="panel bars"><h3 class="h-display">${L('Par variante', 'By variant')}</h3>${varRows}</div>
    </div>
    ${missingCur.length ? `<div class="section">${rowsSection('todo', L('À compléter cette saison', 'To complete this season'), missingCur)}</div>` : ''}
    <section class="section"><div class="panel tools">
      <button class="btn" data-act="export">${ICON.download} ${L('Exporter', 'Export')}</button>
      <button class="btn" data-act="import">${ICON.upload} ${L('Importer', 'Import')}</button>
      <button class="btn ghost" data-act="paste">${L('Coller', 'Paste')}</button>
      <button class="btn danger" data-act="reset">${L('Tout réinitialiser', 'Reset all')}</button>
    </div></section>`;
  };

  /* Statistiques en temps réel */
  let statsUnsub = null;
  views.stats = function () {
    const me = Cloud.profile;
    return `${pageHead(L('Statistiques', 'Statistics'), `<span class="pill live">${L('En direct', 'Live')}</span>`)}
    <div class="kpis" id="kpis">${skeletonKpis()}</div>
    <div class="two-col section">
      <div class="panel chart-card"><div class="chart-head"><h3 class="h-display">${L('Connexions par jour', 'Daily connections')}</h3><div class="legend"><span class="lg-a">${L('Visiteurs', 'Visitors')}</span><span class="lg-b">${L('Connexions', 'Sessions')}</span></div></div><div id="chartDays" class="chart"><div class="chart-wait"></div></div></div>
      <div class="panel chart-card"><div class="chart-head"><h3 class="h-display">${L('Aujourd’hui, heure par heure', 'Today, hour by hour')}</h3></div><div id="chartHours" class="chart"><div class="chart-wait"></div></div></div>
    </div>
    <div class="two-col section">
      <div class="panel bars" id="platBars"><h3 class="h-display">${L('Inscrits par plateforme', 'Members by platform')}</h3><div class="chart-wait"></div></div>
      <div class="panel bars" id="records"><h3 class="h-display">${L('Records', 'Records')}</h3><div class="chart-wait"></div></div>
    </div>
    ${me && me.regNumber ? `<p class="me-rank">${L(`Tu es le ${fmtNum(me.regNumber)}${me.regNumber === 1 ? 'er' : 'e'} inscrit`, `You are member #${fmtNum(me.regNumber)}`)}</p>` : ''}`;
  };
  const skeletonKpis = () => Array.from({ length: 4 }, () => '<div class="panel kpi skel"><b>—</b><span>&nbsp;</span></div>').join('');
  function startStats() {
    stopStats();
    statsUnsub = Cloud.watchStats(S => { if (ROUTE.name === 'stats') paintStats(S); });
  }
  function stopStats() { if (statsUnsub) { statsUnsub(); statsUnsub = null; } }
  const PLAT_LBL = () => ({ web: L('Site web', 'Website'), android: 'Android', windows: L('PC (Windows)', 'PC (Windows)') });
  function paintStats(S) {
    const { day } = Cloud.nowParts();
    const today = S.days.find(d => d.id === day) || {};
    const u = S.users || {}, on = S.online || {};
    const k = $('#kpis');
    if (!k) return;
    k.innerHTML = [
      [fmtNum(u.total || 0), L('Inscrits', 'Members'), ''],
      [fmtNum(on.total || 0), L('En ligne', 'Online now'), 'live'],
      [fmtNum(today.uniques || 0), L('Visiteurs aujourd’hui', 'Visitors today'), ''],
      [fmtNum(today.sessions || 0), L('Connexions aujourd’hui', 'Sessions today'), ''],
    ].map(([v, l, c]) => `<div class="panel kpi ${c}"><b>${v}</b><span>${l}</span></div>`).join('');
    const days = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - i); const id = d.toISOString().slice(0, 10); const x = S.days.find(z => z.id === id) || {}; days.push({ id, a: x.uniques || 0, b: x.sessions || 0 }); }
    const first = !$('#chartDays svg');
    $('#chartDays').innerHTML = barChart(days.map(d => ({ label: shortDay(d.id), a: d.a, b: d.b, tip: `${longDay(d.id)} · ${d.a} ${L('visiteurs', 'visitors')} · ${d.b} ${L('connexions', 'sessions')}` })), 7);
    const hours = Array.from({ length: 24 }, (_, h) => { const id = `${day}-${String(h).padStart(2, '0')}`; const x = S.hours.find(z => z.id === id) || {}; return { label: String(h), b: x.sessions || 0, a: 0, tip: `${h} h · ${x.sessions || 0} ${L('connexions', 'sessions')}` }; });
    $('#chartHours').innerHTML = barChart(hours, 6, true);
    if (first && PREFS.motion) { $$('.chart').forEach(c => c.classList.add('anim')); setTimeout(() => $$('.chart').forEach(c => c.classList.remove('anim')), 1400); }
    const P = PLAT_LBL();
    const tot = Math.max(1, u.total || 0);
    $('#platBars').innerHTML = `<h3 class="h-display">${L('Inscrits par plateforme', 'Members by platform')}</h3>` + ['web', 'android', 'windows'].map(p => `<div class="bar-row"><span class="lbl">${p === 'web' ? ICON.globe : ICON[p]} ${P[p]}</span><div class="track"><i style="width:${pct(u[p] || 0, tot)}%"></i></div><span class="v">${fmtNum(u[p] || 0)}</span></div>`).join('') +
      `<div class="online-split">${['web', 'android', 'windows'].map(p => `<span><i class="dot-live"></i>${fmtNum(on[p] || 0)} ${P[p]}</span>`).join('')}</div>`;
    const bestDay = S.days.reduce((m, d) => (d.uniques || 0) > (m.uniques || 0) ? d : m, {});
    const bestSess = S.days.reduce((m, d) => (d.sessions || 0) > (m.sessions || 0) ? d : m, {});
    const peakHour = S.hours.reduce((m, d) => (d.sessions || 0) > (m.sessions || 0) ? d : m, {});
    const avg = S.days.length ? Math.round(S.days.reduce((a, d) => a + (d.uniques || 0), 0) / S.days.length) : 0;
    $('#records').innerHTML = `<h3 class="h-display">${L('Records', 'Records')}</h3>
      <div class="kv"><span>${L('Pic de visiteurs (30 j)', 'Visitor peak (30d)')}</span><b>${fmtNum(bestDay.uniques || 0)}${bestDay.id ? ` <small>· ${longDay(bestDay.id)}</small>` : ''}</b></div>
      <div class="kv"><span>${L('Pic de connexions (30 j)', 'Session peak (30d)')}</span><b>${fmtNum(bestSess.sessions || 0)}${bestSess.id ? ` <small>· ${longDay(bestSess.id)}</small>` : ''}</b></div>
      <div class="kv"><span>${L('Heure de pointe aujourd’hui', 'Peak hour today')}</span><b>${peakHour.id ? `${parseInt(peakHour.id.slice(-2), 10)} h <small>· ${fmtNum(peakHour.sessions)}</small>` : '—'}</b></div>
      <div class="kv"><span>${L('Moyenne / jour (30 j)', 'Average / day (30d)')}</span><b>${fmtNum(avg)}</b></div>
      <div class="kv"><span>${L('Connexions depuis le début', 'All-time sessions')}</span><b>${fmtNum((S.traffic || {}).sessions || 0)}</b></div>`;
  }
  const shortDay = id => new Date(id + 'T12:00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'numeric' });
  const longDay = id => new Date(id + 'T12:00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'short' });
  function barChart(items, labelEvery, single) {
    const max = Math.max(1, ...items.map(d => Math.max(d.a, d.b)));
    const nice = Math.max(4, Math.ceil(max / 4) * 4);
    const W = 440, H = 230, padL = 34, padB = 26, n = items.length;
    const bw = (W - padL) / n;
    let g = '';
    for (let i = 0; i <= 4; i++) { const y = (H - padB) * (1 - i / 4); g += `<line x1="${padL}" x2="${W}" y1="${y}" y2="${y}" class="grid"/><text x="${padL - 7}" y="${y + 5}" class="ax" text-anchor="end">${Math.round(nice * i / 4)}</text>`; }
    items.forEach((d, i) => {
      const x = padL + i * bw;
      const hb = (H - padB) * d.b / nice, ha = (H - padB) * d.a / nice;
      g += `<g class="bar" style="--d:${i * 18}ms"><title>${esc(d.tip)}</title><rect x="${x}" y="0" width="${bw}" height="${H - padB}" class="hit"/>`;
      g += `<rect x="${x + bw * .14}" y="${H - padB - hb}" width="${bw * .72}" height="${Math.max(0, hb)}" rx="3" class="${single ? 'ba' : 'bb'}"/>`;
      if (!single) g += `<rect x="${x + bw * .26}" y="${H - padB - ha}" width="${bw * .48}" height="${Math.max(0, ha)}" rx="2.5" class="ba"/>`;
      g += '</g>';
      if (i % labelEvery === 0 || i === n - 1) g += `<text x="${x + bw / 2}" y="${H - 5}" class="ax" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="bars-svg">${g}</svg>`;
  }

  /* Réglages */
  views.parametres = function () {
    const u = Platform.state, p = Cloud.profile || {}, user = Cloud.user || {};
    const plat = { windows: 'Windows', android: 'Android', web: L('Navigateur web', 'Web browser') }[Platform.kind];
    const lm = Gate.lockMethod();
    const initials = ((p.firstName || '')[0] || '') + ((p.lastName || '')[0] || '');
    const dec = FX.isDecember();
    return `${pageHead(L('Réglages', 'Settings'))}
    <div class="settings">
      <div class="panel setting account">
        ${playerCard({ pseudo: p.pseudo, reg: p.regNumber, photo: user.photoURL, initials: initials.toUpperCase(), sub: [p.firstName, p.lastName].filter(Boolean).join(' ') }, RW())}
        <div class="kv"><span>${L('Compte Google', 'Google account')}</span><b>${esc(user.email || '—')}</b></div>
        <div class="kv"><span>${L('Ville', 'City')}</span><b>${esc([p.city, p.country].filter(Boolean).join(', ') || '—')}</b></div>
        <div class="btns"><button class="btn" data-act="edit-profile">${ICON.edit} ${L('Modifier', 'Edit')}</button><button class="btn danger" data-act="signout">${ICON.logout} ${L('Se déconnecter', 'Sign out')}</button></div>
      </div>
      <div class="panel setting">
        <h3 class="h-display">${L('Langue', 'Language')}</h3>
        <div class="switch"><span>${L('Langue du jeu', 'Game language')}</span>
          <div class="seg lang-seg"><button data-lang="fr" class="${!EN() ? 'on' : ''}">Français</button><button data-lang="en" class="${EN() ? 'on' : ''}">English</button></div></div>
        <label class="switch"><span>${L('Afficher aussi le nom anglais', 'Also show the French name')}</span><input type="checkbox" data-pref="showEn" ${PREFS.showEn ? 'checked' : ''}></label>
        <h3 class="h-display sub">${L('Sécurité', 'Security')}</h3>
        <div class="kv"><span>${L('Verrouillage', 'App lock')}</span><b>${lm === 'bio' ? esc(Gate.bioLabel()) : lm === 'pin' ? L('Code PIN', 'PIN code') : L('Aucun', 'None')}</b></div>
        <div class="btns"><button class="btn" data-act="lock-setup">${ICON.lock} ${L('Changer', 'Change')}</button></div>
      </div>
      <div class="panel setting wide">
        <h3 class="h-display">${L('Thème', 'Theme')}</h3>
        <div class="themes">${FX.THEMES.filter(t => themeOwned(t.id)).map(t => `<button class="theme-opt ${effectiveTheme() === t.id ? 'on' : ''}" data-theme="${t.id}" style="--a:${t.sw[0]};--b:${t.sw[1]}"><i></i><span>${esc(EN() ? t.en : t.fr)}</span></button>`).join('')}</div>
        <label class="switch"><span>${L('Animations', 'Animations')}</span><input type="checkbox" data-pref="motion" ${PREFS.motion ? 'checked' : ''}></label>
        <label class="switch"><span>${L('Noël automatique en décembre', 'Christmas theme in December')}</span><input type="checkbox" data-pref="xmasAuto" ${PREFS.xmasAuto ? 'checked' : ''}></label>
        ${dec && PREFS.xmasAuto ? '' : ''}
      </div>
      <div class="panel setting">
        <h3 class="h-display">${L('Application', 'App')}</h3>
        <div class="kv"><span>Version</span><b>${esc(Platform.version)}</b></div>
        <div class="kv"><span>${L('Plateforme', 'Platform')}</span><b>${plat}</b></div>
        <div class="kv"><span>${L('Mises à jour', 'Updates')}</span><b id="updState">${updText(u)}</b></div>
        ${Platform.kind === 'android' ? `<label class="switch"><span>${L('Vérifier au démarrage', 'Check on launch')}</span><input type="checkbox" data-pref="autoUpdate" ${PREFS.autoUpdate ? 'checked' : ''}></label>` : ''}
        <div class="btns">${Platform.kind !== 'web' ? `<button class="btn" data-act="check-update">${ICON.refresh} ${L('Vérifier', 'Check')}</button>` : ''}
          ${(u.status === 'available' || u.status === 'ready') ? `<button class="btn primary" data-act="install-update">${u.status === 'ready' ? L('Redémarrer et installer', 'Restart and install') : L('Installer', 'Install')}</button>` : ''}</div>
      </div>
      <div class="panel setting">
        <h3 class="h-display">${L('Données', 'Data')}</h3>
        <div class="kv"><span>${L('Esprits', 'Sprites')}</span><b>${DB.sprites.length}</b></div>
        <div class="kv"><span>${L('Version des données', 'Data version')}</span><b>${esc(DB.dataVersion)}</b></div>
        <div class="kv"><span>${L('Synchronisation', 'Sync')}</span><b id="syncState">${navigator.onLine === false ? L('Hors ligne', 'Offline') : L('Active', 'On')}</b></div>
        <div class="btns"><button class="btn" data-act="refresh-data">${ICON.refresh} ${L('Actualiser', 'Refresh')}</button></div>
      </div>
      <div class="panel setting wide">
        <h3 class="h-display">${L('Télécharger', 'Download')}</h3>
        <div class="downloads">
          <button class="btn" data-dl="exe">${ICON.windows} Windows</button>
          <button class="btn" data-dl="apk">${ICON.android} Android</button>
          <button class="btn" data-link="https://primesyntaxtiktok.github.io/FORTDEX/">${ICON.globe} Web</button>
          <button class="btn ghost" data-link="https://github.com/${Platform.repo}">${ICON.github} GitHub</button>
        </div>
        <p class="legal">${L('Application de fan non officielle, non affiliée à Epic Games. Fortnite et les esprits sont des marques et créations d’Epic Games, Inc.', 'Unofficial fan app, not affiliated with Epic Games. Fortnite and Sprites are trademarks and creations of Epic Games, Inc.')}</p>
      </div>
    </div>`;
  };

  /* ───────────── Amis & mode duo ───────────── */
  const INVITE_BASE = 'https://primesyntaxtiktok.github.io/FORTDEX/#/amis/';
  let FR = { friends: [], incoming: [], outgoing: [], ready: false };
  const FCOLL = new Map();
  let frUnsub = null, frResults = null, frQuery = '';
  let DUO = Object.assign({ filter: 'ineed', mode: 'f' }, store.get('fortdex.duo', {}), { season: null });
  const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const avatar = (m, cls = '') => `<span class="fr-av ${cls}" style="--h:${hue(m.uid || m.pseudo)}">${esc(String(m.pseudo || '?').slice(0, 1).toUpperCase())}</span>`;
  const regStr = n => n ? `#${fmtNum(n)}` : '';
  function mockColl(uid) {
    let seed = hue(uid) * 7919 + 13;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const out = {};
    DB.sprites.forEach(sp => sp.variants.forEach(v => { if (rnd() < 0.55) { const e = out[sp.id] = out[sp.id] || { forms: {}, mforms: {} }; e.forms[v.id] = true; if (rnd() < 0.35) e.mforms[v.id] = true; } }));
    return out;
  }
  function startFriends() {
    if (frUnsub) frUnsub();
    frUnsub = Cloud.watchFriends(d => {
      const wasReady = FR.ready, prevIn = new Set(FR.incoming.map(x => x.uid)), prevFriends = new Set(FR.friends.map(x => x.uid));
      FR = d;
      if (wasReady) {
        d.incoming.filter(x => !prevIn.has(x.uid)).forEach(x => toast(L(`${x.pseudo} t’a envoyé une demande d’ami`, `${x.pseudo} sent you a friend request`), '', { label: L('Voir', 'View'), fn: () => { location.hash = '#/amis'; } }));
        d.friends.filter(x => !prevFriends.has(x.uid) && FR.friends.length).forEach(x => { if (!prevIn.has(x.uid)) toast(L(`${x.pseudo} a accepté ta demande`, `${x.pseudo} accepted your request`), 'ok', { label: 'Duo', fn: () => { location.hash = '#/duo/' + x.uid; } }); });
      }
      const ids = new Set(d.friends.map(f => f.uid));
      for (const [uid, w] of FCOLL) if (!ids.has(uid)) { if (w.unsub) w.unsub(); FCOLL.delete(uid); }
      d.friends.slice(0, 50).forEach(f => {
        if (FCOLL.has(f.uid)) return;
        const w = { coll: null, error: null };
        FCOLL.set(f.uid, w);
        w.unsub = Cloud.watchMemberColl(f.uid, r => {
          w.error = r.error || null;
          w.coll = r.error ? null : (r.mock ? mockColl(f.uid) : migrateColl({ sprites: r.coll || {} }).sprites);
          onFriendData(f.uid);
        });
      });
      paintFriendBadge();
      if (ROUTE.name === 'amis') { paintFriends(); paintResults(); paintInvite(); }
      if (ROUTE.name === 'duo') render(true);
    });
  }
  function paintFriendBadge() {
    const b = $('#navFriendCount'); if (!b) return;
    const n = FR.incoming.length;
    b.textContent = n; b.hidden = !n;
  }
  function onFriendData(uid) {
    if (ROUTE.name === 'amis') paintFriends();
    if (ROUTE.name === 'duo' && ROUTE.arg === uid) paintDuo();
  }
  const relation = uid => {
    if (Cloud.user && uid === Cloud.user.uid) return 'me';
    if (FR.friends.some(x => x.uid === uid)) return 'friend';
    if (FR.incoming.some(x => x.uid === uid)) return 'incoming';
    if (FR.outgoing.some(x => x.uid === uid)) return 'outgoing';
    return 'none';
  };
  function relBtns(m) {
    switch (relation(m.uid)) {
      case 'me': return `<span class="pill">${L('C’est toi', 'That’s you')}</span>`;
      case 'friend': return `<a class="btn sm primary" href="#/duo/${esc(m.uid)}">Duo ${ICON.right}</a>`;
      case 'incoming': return `<button class="btn sm primary" data-fr-add="${esc(m.uid)}">${L('Accepter', 'Accept')}</button><button class="btn sm ghost" data-fr-remove="${esc(m.uid)}">${L('Refuser', 'Decline')}</button>`;
      case 'outgoing': return `<span class="pill">${L('Envoyée', 'Sent')}</span><button class="btn sm ghost" data-fr-remove="${esc(m.uid)}">${L('Annuler', 'Cancel')}</button>`;
      default: return `<button class="btn sm primary" data-fr-add="${esc(m.uid)}">${ICON.plus} ${L('Ajouter', 'Add')}</button>`;
    }
  }
  const memberRow = (m, extra = '') => `<div class="fr-row">${avatar(m)}<div class="fr-id"><b>${esc(m.pseudo)}</b><small>${regStr(m.regNumber)}</small>${extra}</div><div class="fr-act">${relBtns(m)}</div></div>`;

  /* Comparaison de deux collections */
  const fHas = (c, id, v, mode) => !!((((c || {})[id] || {})[mode === 'm' ? 'mforms' : 'forms']) || {})[v];
  const meHas = (id, v, mode) => (mode === 'm' ? hasM(id, v) : hasF(id, v));
  const duoKind = (a, b) => (a && b ? 'both' : a ? 'heneeds' : b ? 'ineed' : 'none');
  const duoTxt = (k, n, name, num = x => x) => {
    const one = n <= 1, nm = esc(name);
    if (k === 'heneeds') return L(`Tu as ${num(n)} esprit${one ? '' : 's'} manquant${one ? '' : 's'} à ${nm}`, `You have ${num(n)} sprite${one ? '' : 's'} ${nm} is missing`);
    if (k === 'none') return L(`Il vous manque ${num(n)} esprit${one ? '' : 's'} à vous deux`, `You're both missing ${num(n)} sprite${one ? '' : 's'}`);
    return L(`${nm} a ${num(n)} esprit${one ? '' : 's'} qui te manque${one ? '' : 'nt'}`, `${nm} has ${num(n)} sprite${one ? '' : 's'} you're missing`);
  };
  const saveDuo = () => store.set('fortdex.duo', { filter: DUO.filter, mode: DUO.mode });
  function duoCounts(c, mode, season) {
    const n = { total: 0, mine: 0, his: 0, both: 0, heneeds: 0, ineed: 0, none: 0 };
    DB.sprites.forEach(sp => (!season || season === 'all' || sp.season === season) && sp.variants.forEach(v => {
      const a = meHas(sp.id, v.id, mode), b = fHas(c, sp.id, v.id, mode);
      n.total++; if (a) n.mine++; if (b) n.his++; n[duoKind(a, b)]++;
    }));
    return n;
  }

  views.amis = function (arg) {
    const code = Cloud.myCode();
    return `${pageHead(L('Amis', 'Friends'))}
    <div class="fr-top">
      <div class="panel fr-code">
        <div><small>${L('Ton code ami', 'Your friend code')}</small><b>${code ? '#' + esc(code) : '—'}</b></div>
        <div class="fr-code-btns"><button class="btn primary" data-act="fr-share" ${code ? '' : 'disabled'}>${ICON.share} ${L('Partager mon lien', 'Share my link')}</button><button class="btn" data-act="fr-copy" ${code ? '' : 'disabled'}>${L('Copier', 'Copy')}</button><button class="btn" data-act="fr-qr" ${code ? '' : 'disabled'}>${ICON.qr} QR</button></div>
      </div>
      <div class="panel fr-search">
        <label class="search fr-input">${ICON.search}<input type="search" data-frsearch autocomplete="off" spellcheck="false" maxlength="40" placeholder="${L('Pseudo ou #numéro', 'Username or #number')}" value="${esc(frQuery)}"></label>
        <div id="frResults"></div>
      </div>
    </div>
    ${arg ? `<div id="frInvite" class="section" data-reg="${esc(arg)}"></div>` : ''}
    <div id="frLists"></div>`;
  };
  function paintResults() {
    const box = $('#frResults'); if (!box) return;
    if (frResults === null) { box.innerHTML = ''; return; }
    if (frResults === 'wait') { box.innerHTML = '<div class="chart-wait fr-wait"></div>'; return; }
    if (frResults === 'err') { box.innerHTML = `<p class="muted fr-note">${L('Recherche impossible pour le moment.', 'Search unavailable right now.')}</p>`; return; }
    box.innerHTML = frResults.length ? frResults.map(m => memberRow(m)).join('') : `<p class="muted fr-note">${L('Aucun membre trouvé', 'No member found')}</p>`;
  }
  let frSeq = 0;
  async function runSearch(q) {
    frQuery = q;
    const t = q.trim();
    if (!t || (t.length < 2 && !/^#?\d+$/.test(t))) { frResults = null; paintResults(); return; }
    const seq = ++frSeq;
    frResults = 'wait'; paintResults();
    try { const r = await Cloud.searchMembers(t); if (seq === frSeq) { frResults = r; paintResults(); } } catch (e) { if (seq === frSeq) { frResults = 'err'; paintResults(); } }
  }
  async function paintInvite() {
    const box = $('#frInvite'); if (!box) return;
    if (!box.dataset.done) {
      box.dataset.done = '1';
      box.innerHTML = '<div class="panel"><div class="chart-wait fr-wait"></div></div>';
      try { const r = await Cloud.searchMembers('#' + box.dataset.reg); box._m = r[0] || (Cloud.profile && String(Cloud.profile.regNumber) === box.dataset.reg ? Object.assign({ uid: Cloud.user.uid }, { pseudo: Cloud.profile.pseudo, regNumber: Cloud.profile.regNumber }) : null); } catch (e) { box._m = null; }
    }
    if (!$('#frInvite')) return;
    box.innerHTML = box._m ? `<div class="panel fr-invite"><h3 class="h-display">${L('Invitation', 'Invite')}</h3>${memberRow(box._m)}</div>` : `<div class="panel fr-invite"><p class="muted">${L('Ce code ami n’existe pas.', 'This friend code does not exist.')}</p></div>`;
  }
  function paintFriends() {
    const box = $('#frLists'); if (!box) return;
    if (!FR.ready) { box.innerHTML = '<div class="panel"><div class="chart-wait fr-wait"></div></div>'; return; }
    const quick = f => {
      const w = FCOLL.get(f.uid);
      if (!w || (!w.coll && !w.error)) return '<small class="fr-q dim">…</small>';
      if (w.error) return `<small class="fr-q dim">${L('Collection indisponible', 'Collection unavailable')}</small>`;
      const n = duoCounts(w.coll, 'f');
      return `<small class="fr-q"><span class="fr-his">${duoTxt('heneeds', n.heneeds, f.pseudo)}</span><span class="t-ok">${duoTxt('ineed', n.ineed, f.pseudo)}</span></small>`;
    };
    let html = '';
    if (FR.incoming.length) html += `<section class="panel fr-list section"><h3 class="h-display">${L('Demandes reçues', 'Requests')} <span class="pill">${FR.incoming.length}</span></h3>${FR.incoming.map(m => memberRow(m)).join('')}</section>`;
    html += `<section class="panel fr-list section"><h3 class="h-display">${L('Mes amis', 'My friends')} <span class="dim small">${FR.friends.length || ''}</span></h3>${FR.friends.length ? FR.friends.map(f => `<a class="fr-row link" href="#/duo/${esc(f.uid)}">${avatar(f)}<div class="fr-id"><b>${esc(f.pseudo)}</b><small>${regStr(f.regNumber)}</small>${quick(f)}</div><span class="fr-go">Duo ${ICON.right}</span></a>`).join('') : `<p class="muted fr-note">${L('Aucun ami pour l’instant', 'No friends yet')}</p>`}</section>`;
    if (FR.outgoing.length) html += `<section class="panel fr-list section"><h3 class="h-display">${L('Demandes envoyées', 'Sent requests')}</h3>${FR.outgoing.map(m => memberRow(m)).join('')}</section>`;
    if (FR.error) html += `<p class="muted fr-note">${L('Amis indisponibles pour le moment.', 'Friends unavailable right now.')}</p>`;
    box.innerHTML = html;
  }

  views.duo = function (uid) {
    if (!FR.ready) return `<div class="panel"><div class="chart-wait fr-wait"></div></div>`;
    const f = FR.friends.find(x => x.uid === uid);
    if (!f) return `<div class="empty"><b>${L('Cet ami n’est pas dans ta liste', 'This friend is not in your list')}</b><a class="btn" href="#/amis">${L('Amis', 'Friends')}</a></div>`;
    return `<div class="crumbs duo-crumbs"><a href="#/amis">${L('Amis', 'Friends')}</a> › Duo</div>
    <div class="page-head duo-head"><div class="duo-vs">${avatar(Cloud.profile ? { uid: Cloud.user.uid, pseudo: Cloud.profile.pseudo } : { uid: 'me', pseudo: '?' })}<span class="vs">VS</span>${avatar(f)}</div><h1 class="h-display">${esc(f.pseudo)}</h1><small class="dim">${regStr(f.regNumber)}</small><button class="btn sm ghost duo-rm" data-act="fr-unfriend" data-uid="${esc(f.uid)}">${L('Retirer', 'Remove')}</button></div>
    <div id="duoBody"></div>`;
  };
  function paintDuo() {
    const box = $('#duoBody'); if (!box) return;
    const uid = ROUTE.arg, f = FR.friends.find(x => x.uid === uid), w = FCOLL.get(uid);
    if (!f) return;
    if (!w || (!w.coll && !w.error)) { box.innerHTML = '<div class="panel"><div class="chart-wait fr-wait"></div></div>'; return; }
    if (w.error) { box.innerHTML = `<div class="empty"><b>${L('Collection indisponible', 'Collection unavailable')}</b></div>`; return; }
    if (!DUO.season) DUO.season = latestSeason();
    const c = w.coll, mode = DUO.mode, season = DUO.season, n = duoCounts(c, mode, season);
    const me = (Cloud.profile && Cloud.profile.pseudo) || L('Toi', 'You');
    if (!['ineed', 'heneeds', 'none'].includes(DUO.filter)) DUO.filter = 'heneeds';
    const card = (k, cls) => `<button class="panel kpi duo-k ${cls} ${DUO.filter === k ? 'on' : ''}" data-duof="${k}"><span class="duo-txt">${duoTxt(k, n[k], f.pseudo, x => `<b>${x}</b>`)}</span></button>`;
    const meP = Cloud.profile || {};
    let html = `<div class="duo-cards">${playerCard({ pseudo: meP.pseudo || me, reg: meP.regNumber }, RW(), true)}${playerCard({ pseudo: f.pseudo, reg: f.regNumber }, Rewards.norm(w.rw), true)}</div>
      <div class="duo-bars panel">
        <div class="duo-bar"><span class="lbl">${esc(me)}</span><div class="track"><i style="width:${pct(n.mine, n.total)}%"></i></div><span class="v">${n.mine}/${n.total}</span></div>
        <div class="duo-bar his"><span class="lbl">${esc(f.pseudo)}</span><div class="track"><i style="width:${pct(n.his, n.total)}%"></i></div><span class="v">${n.his}/${n.total}</span></div>
        <div class="duo-tools"><select class="select" data-duos><option value="all">${L('Toutes les saisons', 'All seasons')}</option>${spriteSeasons().slice().reverse().map(s => `<option value="${s.id}" ${season === s.id ? 'selected' : ''}>${esc(seasonShort(s.id))} — ${esc(seasonNm(s))}</option>`).join('')}</select><div class="seg duo-mode"><button class="${mode === 'f' ? 'on' : ''}" data-duom="f">${ICON.chk} ${L('Obtenues', 'Owned')}</button><button class="${mode === 'm' ? 'on' : ''}" data-duom="m">${ICON.crown} ${L('Maîtrisées', 'Mastered')}</button></div></div>
      </div>
      <div class="kpis duo-kpis">${card('heneeds', 'k-his')}${card('ineed', 'k-me')}${card('none', 'k-none')}</div>`;
    const by = {};
    DB.sprites.forEach(sp => {
      if (season !== 'all' && sp.season !== season) return;
      const vs = sp.variants.filter(v => duoKind(meHas(sp.id, v.id, mode), fHas(c, sp.id, v.id, mode)) === DUO.filter);
      if (vs.length) (by[sp.season] = by[sp.season] || []).push({ sp, vs });
    });
    const seasons = DB.seasons.slice().reverse().filter(s => by[s.id]);
    const ini = String(f.pseudo || '?').slice(0, 1).toUpperCase(), mi = String(me).slice(0, 1).toUpperCase();
    html += seasons.length ? seasons.map(s => `<section class="sgroup duo-group"><header class="sgroup-head"><h2 class="h-display"><small class="chap">${esc(chapName(s))}</small>${esc(seasonTitle(s))}</h2><span class="dim small">${by[s.id].reduce((a, x) => a + x.vs.length, 0)}</span></header>
      <div class="duo-list">${by[s.id].map(({ sp, vs }) => `<div class="duo-sp" style="--rcol: var(--${sp.rarity})"><div class="duo-name" data-open="${sp.id}">${art(sp)}<b>${esc(spName(sp))}</b></div><div class="duo-vs-list">${vs.map(v => {
        const a = meHas(sp.id, v.id, mode), b = fHas(c, sp.id, v.id, mode);
        return `<button class="duo-v" data-open="${sp.id}" data-ov="${v.id}" title="${esc(spName(sp))} · ${esc(vLabel(sp, v))}">${art(sp, v.img || sp.img)}<span class="dv-name">${esc(vLabel(sp, v))}</span><span class="dv-marks"><i class="dv-m ${a ? 'on' : ''}" title="${esc(me)}">${esc(mi)}</i><i class="dv-h ${b ? 'on' : ''}" title="${esc(f.pseudo)}">${esc(ini)}</i></span></button>`;
      }).join('')}</div></div>`).join('')}</div></section>`).join('')
      : `<div class="empty"><b>${L('Rien ici', 'Nothing here')}</b></div>`;
    box.innerHTML = html;
  }
  async function shareInvite(copyOnly) {
    const code = Cloud.myCode(); if (!code) return;
    const url = INVITE_BASE + code;
    const text = L(`Rejoins-moi sur FortDex ! Mon code d’invitation : #${code}`, `Join me on FortDex! My invite code: #${code}`);
    if (!copyOnly && navigator.share && Platform.kind !== 'windows') { try { await navigator.share({ title: 'FortDex', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); } catch (e) { const t = document.createElement('textarea'); t.value = `${text}\n${url}`; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast(L('Lien copié.', 'Link copied.'), 'ok');
  }
  async function friendAct(kind, uid) {
    try {
      if (kind === 'add') {
        const r = await Cloud.addFriend(uid);
        const m = await Cloud.getMember(uid) || { pseudo: '' };
        if (r === 'sent') toast(L(`Demande envoyée à ${m.pseudo}.`, `Request sent to ${m.pseudo}.`), 'ok');
        else if (r === 'accepted') toast(L(`${m.pseudo} est maintenant ton ami.`, `${m.pseudo} is now your friend.`), 'ok', { label: 'Duo', fn: () => { location.hash = '#/duo/' + uid; } });
      } else await Cloud.removeFriend(uid);
    } catch (e) { toast(e && e.code === 'permission-denied' ? L('Action refusée par le serveur.', 'Action denied by the server.') : L('Impossible pour le moment. Réessaie.', 'Not possible right now. Try again.'), 'err'); }
    if (ROUTE.name === 'amis') { paintResults(); paintInvite(); }
  }

  function notFound() { return `<div class="empty"><b>${L('Page introuvable', 'Page not found')}</b><a class="btn" href="#/esprits">${L('Esprits', 'Sprites')}</a></div>`; }
  function fmtDate(iso) { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' }); }

  /* ───────────── Fiche détaillée ───────────── */
  let VIEW_LIST = [];
  let openId = null, selVariant = null;
  function detailHtml(sp) {
    const v = sp.variants.find(x => x.id === selVariant) || sp.variants[0];
    const rel = sp.related && IDX.sprite[sp.related];
    const live = isLive(sp);
    const avail = sp.seasons.map(id => `<a class="pill" href="#/saison/${id}" data-closeafter>${esc(seasonShort(id))}</a>`).join('');
    const list = VIEW_LIST.length ? VIEW_LIST : DB.sprites.map(s => s.id);
    const i = list.indexOf(sp.id);
    const prev = i > 0 ? IDX.sprite[list[i - 1]] : null, next = i >= 0 && i < list.length - 1 ? IDX.sprite[list[i + 1]] : null;
    const obtain = EN() ? (sp.location_en ? [sp.location_en] : []) : (sp.obtain || []);
    return `<button class="icon-btn modal-close" data-close title="${L('Fermer', 'Close')}">${ICON.close}</button>
    <div class="detail">
      <div class="detail-art">
        ${art(sp, v.img || sp.img)}
        <div class="vsel"><span class="vname">${esc(vLabel(sp, v))}</span><span class="vsel-btns">${vcrBtn(sp, v, 'big')}${chkBtn(sp, v, 'big')}</span></div>
        ${sp.variants.length > 1 ? `<div class="vthumbs">${sp.variants.map(x => `<button class="vthumb ${x.id === v.id ? 'sel' : ''} ${hasF(sp.id, x.id) ? 'on' : ''} ${hasM(sp.id, x.id) ? 'm' : ''}" data-variant="${x.id}" title="${esc(vLabel(sp, x))}">${art(sp, x.img || sp.img)}<span class="tk">${ICON.chk}</span><span class="tc">${ICON.crown}</span></button>`).join('')}</div>` : ''}
        ${sp.variants.length > 1 && v.id !== 'base' && vBonus(v) ? `<div class="vchip"><b>${esc(vLabel(sp, v))}</b><span>${esc(vBonus(v))}</span></div>` : ''}
      </div>
      <div class="detail-info">
        <div class="detail-head">
          <div><div class="num">${spNum(sp)}</div><h2 class="h-display">${esc(spName(sp))}</h2>${PREFS.showEn && spAlt(sp) && spAlt(sp) !== spName(sp) ? `<div class="en">${esc(spAlt(sp))}</div>` : ''}</div>
        </div>
        <div class="tags">${rarityPill(sp.rarity)}${live ? `<span class="pill live">${L('Disponible en jeu', 'Available in game')}</span>` : `<span class="pill">${L('Retiré', 'Vaulted')}</span>`}</div>
        <div class="block"><h4>${L('Effet', 'Effect')}</h4>${sp.ability && !EN() ? `<p class="ability">${esc(sp.ability)}</p>` : ''}<p>${esc(spEffect(sp))}</p></div>
        ${obtain.length ? `<div class="block"><h4>${L('Comment l’obtenir', 'How to get it')}</h4><ul>${obtain.map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
        <div class="facts-grid">
          <div class="fact"><small>${L('Apparition', 'Debut')}</small><b>${esc(seasonShort(sp.season))}</b></div>
          <div class="fact"><small>${L('Variantes', 'Variants')}</small><b>${sp.variants.length}</b></div>
          <div class="fact"><small>${L('Obtenues', 'Owned')}</small><b class="t-ok">${ownedForms(sp)}/${sp.variants.length}</b></div>
          <div class="fact"><small>${L('Maîtrisées', 'Mastered')}</small><b class="t-gold">${masteredForms(sp)}/${sp.variants.length}</b></div>
        </div>
        <div class="block"><h4>${L('Disponible pendant', 'Available during')}</h4><div class="tags">${avail}</div></div>
        ${rel ? `<div class="block"><h4>${L('Autre version', 'Other version')}</h4><button class="btn sm" data-open="${rel.id}">${esc(spName(rel))} · ${esc(seasonShort(rel.season))} ${ICON.right}</button></div>` : ''}
        <div class="collect-box">
          <div class="forms">${sp.variants.map(x => `<div class="form-row ${hasF(sp.id, x.id) ? 'on' : ''}"><span>${esc(vLabel(sp, x))}</span>${vcrBtn(sp, x)}${chkBtn(sp, x)}</div>`).join('')}</div>
          ${sp.variants.length > 1 ? `<div class="collect-actions"><button class="btn sm" data-act="all-forms">${ICON.chk} ${L('Tout obtenu', 'All owned')}</button><button class="btn sm" data-act="all-master">${ICON.crown} ${L('Tout maîtrisé', 'All mastered')}</button><button class="btn sm ghost" data-act="no-forms">${L('Tout retirer', 'Clear')}</button></div>` : ''}
        </div>
        <div class="detail-nav">
          ${prev ? `<button class="btn sm ghost" data-open="${prev.id}">${ICON.left} ${esc(spName(prev))}</button>` : '<span></span>'}
          ${next ? `<button class="btn sm ghost" data-open="${next.id}">${esc(spName(next))} ${ICON.right}</button>` : '<span></span>'}
        </div>
      </div>
    </div>`;
  }
  function openDetail(id, keepVariant, variant) {
    const sp = IDX.sprite[id]; if (!sp) return;
    if (openId !== id || !keepVariant) selVariant = sp.variants[0].id;
    if (variant && sp.variants.some(v => v.id === variant)) selVariant = variant;
    openId = id;
    const panel = $('#modalPanel');
    const st = panel.scrollTop;
    panel.innerHTML = detailHtml(sp);
    panel.scrollTop = keepVariant ? st : 0;
    $('#modal').classList.remove('compact');
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; openId = null; $('#modalPanel').innerHTML = ''; refreshViewSoft(); }
  function refreshViewSoft() {
    if (['esprits', 'saison', 'collection'].includes(ROUTE.name) && $('.srow')) { $$('.srow').forEach(r => syncSprite(r.dataset.sid)); syncGroups(); }
    if (['collection', 'saisons'].includes(ROUTE.name)) render(true);
    if (ROUTE.name === 'duo') paintDuo();
    if (ROUTE.name === 'amis') paintFriends();
  }
  /* Téléphone : la barre du bas défile pour montrer l'onglet actif. */
  function navCenter(smooth) {
    const sb = $('#sidebar'), act = $('#nav a.active');
    if (!sb || !act || sb.scrollWidth <= sb.clientWidth + 2) return;
    const sr = sb.getBoundingClientRect(), ar = act.getBoundingClientRect();
    sb.scrollTo({ left: sb.scrollLeft + (ar.left - sr.left) - (sr.width - ar.width) / 2, behavior: smooth ? 'smooth' : 'auto' });
  }
  if (window.ResizeObserver) new ResizeObserver(() => navCenter(false)).observe($('#sidebar'));
  function dialog(html) { openId = null; $('#modalPanel').innerHTML = `<button class="icon-btn modal-close" data-close>${ICON.close}</button><div class="dialog">${html}</div>`; $('#modal').classList.toggle('compact', html.includes('rw-dlg')); $('#modal').hidden = false; }

  /* ───────────── Routeur ───────────── */
  let ROUTE = { name: 'esprits' };
  const ALIAS = { '': 'esprits', home: 'esprits', guide: 'esprits', leaks: 'esprits' };
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    const name = parts[0] || '';
    return { name: ALIAS[name] != null ? ALIAS[name] : name, arg: parts[1] ? decodeURIComponent(parts[1]) : null, params: new URLSearchParams(qs || '') };
  }
  function render(keepScroll) {
    const r = parseHash();
    if (r.name === 'esprit') { if (!ROUTE.rendered) { ROUTE = { name: 'esprits', rendered: true }; draw('esprits'); } openDetail(r.arg); return; }
    const same = ROUTE.name === r.name && ROUTE.arg === r.arg;
    if (r.name === 'duo' && !same) DUO.season = null;
    if (r.name === 'esprits' && (!same || !ROUTE.rendered) && ![...r.params.keys()].length && !F.q.trim()) { F.season = latestSeason(); saveFilters(); }
    ROUTE = Object.assign(r, { rendered: true });
    draw(r.name, r.arg, r.params, keepScroll || false, !same && !keepScroll);
  }
  function draw(name, arg, params, keepScroll, animate) {
    const view = $('#view');
    const fn = views[name] || notFound;
    const st = view.scrollTop;
    if (name !== 'stats') stopStats();
    view.innerHTML = fn(arg, params && [...params.keys()].length ? params : null);
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === (name === 'saison' ? 'saisons' : name === 'duo' ? 'amis' : name)));
    navCenter(true);
    if (name === 'esprits') { renderDexResults(); const gs = $('#globalSearch'); if (document.activeElement !== gs) gs.value = F.q; }
    else if (name !== 'saison') VIEW_LIST = [];
    if (name === 'stats') startStats();
    if (name === 'amis') { paintFriends(); paintResults(); paintInvite(); }
    if (name === 'duo') paintDuo();
    if (name === 'admin') paintAdmin();
    view.scrollTop = keepScroll ? st : 0;
    if (animate && PREFS.motion) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
  }
  function applyLang() {
    document.documentElement.lang = EN() ? 'en' : 'fr';
    const names = { esprits: L('Esprits', 'Sprites'), saisons: L('Saisons', 'Seasons'), collection: L('Collection', 'Collection'), amis: L('Amis', 'Friends'), stats: L('Stats', 'Stats'), parametres: L('Réglages', 'Settings'), recompenses: L('Récompenses', 'Rewards'), admin: L('Membres', 'Members') };
    $$('#nav a').forEach(a => { const s = a.querySelector('span'); if (s && names[a.dataset.route]) s.textContent = names[a.dataset.route]; });
    $('#globalSearch').placeholder = L('Rechercher un esprit, un effet, une variante…', 'Search a sprite, an effect, a variant…');
    $('#sidebarFoot').innerHTML = `<b>FortDex ${esc(Platform.version)}</b><br>${L('Application de fan non officielle.', 'Unofficial fan app.')}`;
  }
  function setLang(lang) { PREFS.lang = lang === 'en' ? 'en' : 'fr'; savePrefs('lang'); applyLang(); }

  /* ───────────── Événements ───────────── */
  function afterChange(id) {
    if (openId === id) openDetail(id, true);
    syncSprite(id); syncGroups();
  }
  function onClick(ev) {
    const t = ev.target;
    const chk = t.closest('[data-chk]');
    if (chk) {
      ev.preventDefault();
      const id = chk.dataset.chk, v = chk.dataset.v, on = !hasF(id, v);
      setForm(id, v, on); saveColl();
      if (openId === id) selVariant = v;
      afterChange(id);
      if (on) { pop((openId === id && $('#modalPanel .vchk.big')) || $(`[data-tile="${id}|${v}"] .vchk`)); celebrate(id); }
      return;
    }
    const vc = t.closest('[data-vcrown]');
    if (vc) {
      ev.preventDefault();
      const id = vc.dataset.vcrown, v = vc.dataset.v, on = !hasM(id, v);
      setMaster(id, v, on); saveColl();
      if (openId === id) selVariant = v;
      afterChange(id);
      if (on) { pop((openId === id && $('#modalPanel .vcrown.big')) || $(`[data-tile="${id}|${v}"] .vcrown`)); const sp = IDX.sprite[id]; if (isMastered(sp)) toast(L(`${spName(sp)} entièrement maîtrisé !`, `${spName(sp)} fully mastered!`), 'ok'); }
      return;
    }
    const all = t.closest('[data-allchk]');
    if (all) {
      ev.preventDefault();
      const id = all.dataset.allchk, sp = IDX.sprite[id], snap = snapshot(id);
      const full = isComplete(sp);
      sp.variants.forEach(v => setForm(id, v.id, !full)); saveColl(); afterChange(id);
      if (full) toast(L(`${spName(sp)} : variantes retirées.`, `${spName(sp)}: variants cleared.`), '', { label: L('Annuler', 'Undo'), fn: () => restore(id, snap) });
      else { pop($(`.srow[data-sid="${id}"] .rchk`)); celebrate(id); }
      return;
    }
    const crown = t.closest('[data-crown]');
    if (crown) {
      ev.preventDefault();
      const id = crown.dataset.crown, sp = IDX.sprite[id], snap = snapshot(id);
      const full = isMastered(sp);
      sp.variants.forEach(v => setMaster(id, v.id, !full)); saveColl(); afterChange(id);
      if (full) toast(L(`${spName(sp)} : maîtrise retirée.`, `${spName(sp)}: mastery cleared.`), '', { label: L('Annuler', 'Undo'), fn: () => restore(id, snap) });
      else { pop($(`.srow[data-sid="${id}"] .srow-side .crown`)); toast(L(`${spName(sp)} entièrement maîtrisé !`, `${spName(sp)} fully mastered!`), 'ok'); }
      return;
    }
    const fa = t.closest('[data-fr-add]');
    if (fa) { ev.preventDefault(); fa.disabled = true; friendAct('add', fa.dataset.frAdd); return; }
    const fr = t.closest('[data-fr-remove]');
    if (fr) { ev.preventDefault(); fr.disabled = true; friendAct('remove', fr.dataset.frRemove); return; }
    const df = t.closest('[data-duof]');
    if (df) { DUO.filter = df.dataset.duof; saveDuo(); paintDuo(); return; }
    const dm = t.closest('[data-duom]');
    if (dm) { DUO.mode = dm.dataset.duom; saveDuo(); paintDuo(); return; }
    const open = t.closest('[data-open]');
    if (open) { ev.preventDefault(); openDetail(open.dataset.open, false, open.dataset.ov); return; }
    const lg = t.closest('[data-lang]');
    if (lg) { setLang(lg.dataset.lang); render(true); return; }
    const th = t.closest('[data-theme]');
    if (th && th.classList.contains('theme-opt')) {
      const id = th.dataset.theme;
      PREFS.theme = id;
      if (id !== 'noel' && PREFS.xmasAuto && FX.isDecember()) { PREFS.xmasAuto = false; }
      savePrefs('theme'); applyTheme(); render(true); return;
    }
    const rwc = t.closest('[data-rw-claim]');
    if (rwc) { ev.preventDefault(); rwClaim(); return; }
    const rwb = t.closest('[data-rw-buy]');
    if (rwb) { ev.preventDefault(); rwBuy(rwb.dataset.rwBuy); return; }
    const rwe = t.closest('[data-rw-eq]');
    if (rwe) { ev.preventDefault(); rwEquip(rwe.dataset.rwEq); return; }
    const rwt = t.closest('[data-rw-tab]');
    if (rwt) { RWTAB = rwt.dataset.rwTab; render(true); return; }
    const href = t.closest('[data-href]');
    if (href && !t.closest('a')) { location.hash = href.dataset.href; return; }
    const link = t.closest('[data-link]');
    if (link) { ev.preventDefault(); Platform.openExternal(link.dataset.link); return; }
    const ag = t.closest('[data-adm-give]');
    if (ag) { admGive(ag.dataset.admGive, ag); return; }
    const aq = t.closest('[data-adm-quick]');
    if (aq) { const i = $('#admAmt'); if (i) i.value = aq.dataset.admQuick; return; }
    if (t.closest('[data-adm-refresh]')) { ADM.list = null; ADM.sel = {}; admLoad(true); paintAdmin(); return; }
    if (t.closest('[data-close]')) { closeModal(); return; }
    if (t.closest('[data-closeafter]')) { closeModal(); return; }
    const f = t.closest('[data-f]');
    if (f) { F[f.dataset.f] = f.dataset.v; saveFilters(); $$(`[data-f="${f.dataset.f}"]`).forEach(b => b.classList.toggle('on', b === f)); renderDexResults(); return; }
    const rar = t.closest('[data-rar]');
    if (rar) { const id = rar.dataset.rar; F.rarity = F.rarity.includes(id) ? F.rarity.filter(x => x !== id) : F.rarity.concat(id); rar.classList.toggle('on'); saveFilters(); renderDexResults(); return; }
    if (t.closest('[data-reset-filters]')) { F = Object.assign({}, DEF_F, { rarity: [], season: latestSeason() }); saveFilters(); $('#globalSearch').value = ''; draw('esprits'); return; }
    const vt = t.closest('[data-variant]');
    if (vt) { selVariant = vt.dataset.variant; openDetail(openId, true); return; }
    const act = t.closest('[data-act]');
    if (act) { action(act.dataset.act); return; }
    const dl = t.closest('[data-dl]');
    if (dl) { download(dl.dataset.dl); return; }
    const ta = t.closest('[data-toast-act]');
    if (ta) { const fn = TOAST_ACTS.get(ta.dataset.toastAct); if (fn) fn(); const el = ta.closest('.toast'); if (el) el.remove(); }
  }
  function celebrate(id) {
    const sp = IDX.sprite[id];
    if (sp && isComplete(sp) && sp.variants.length > 1) toast(L(`${spName(sp)} complet !`, `${spName(sp)} complete!`), 'ok');
  }
  function saveFilters() { store.set(LS.filters, F); }

  async function action(a) {
    switch (a) {
      case 'all-forms': { const sp = IDX.sprite[openId]; sp.variants.forEach(v => setForm(openId, v.id, true)); saveColl(); afterChange(openId); celebrate(openId); break; }
      case 'all-master': { const sp = IDX.sprite[openId]; sp.variants.forEach(v => setMaster(openId, v.id, true)); saveColl(); afterChange(openId); break; }
      case 'no-forms': { const id = openId, snap = snapshot(id); const sp = IDX.sprite[id]; sp.variants.forEach(v => setForm(id, v.id, false)); saveColl(); afterChange(id); toast(L('Variantes retirées.', 'Variants cleared.'), '', { label: L('Annuler', 'Undo'), fn: () => restore(id, snap) }); break; }
      case 'fr-share': shareInvite(false); break;
      case 'fr-copy': shareInvite(true); break;
      case 'fr-qr': inviteDialog(); break;
      case 'fr-unfriend': { const uid = (document.querySelector('[data-act="fr-unfriend"]') || {}).dataset.uid; const f = FR.friends.find(x => x.uid === uid); if (!f) break; dialog(`<h2 class="h-display">${L(`Retirer ${esc(f.pseudo)} ?`, `Remove ${esc(f.pseudo)}?`)}</h2><p class="muted">${L('Vous ne verrez plus vos collections.', 'You will no longer see each other’s collections.')}</p><div class="row-btns"><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn danger" data-act="fr-unfriend-ok" data-uid="${esc(uid)}">${L('Retirer', 'Remove')}</button></div>`); break; }
      case 'fr-unfriend-ok': { const uid = (document.querySelector('[data-act="fr-unfriend-ok"]') || {}).dataset.uid; closeModal(); if (uid) { await friendAct('remove', uid); location.hash = '#/amis'; } break; }
      case 'export': exportColl(); break;
      case 'import': $('#importFile').click(); break;
      case 'paste': dialog(`<h2 class="h-display">${L('Coller une sauvegarde', 'Paste a backup')}</h2><textarea class="json" id="pasteBox" placeholder='{"app":"FortDex",...}'></textarea><div class="row-btns"><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="paste-ok">${L('Importer', 'Import')}</button></div>`); break;
      case 'paste-ok': importColl($('#pasteBox').value); break;
      case 'copy-export': try { await navigator.clipboard.writeText($('#exportBox').value); toast(L('Copié.', 'Copied.'), 'ok'); } catch (e) { $('#exportBox').select(); document.execCommand('copy'); toast(L('Copié.', 'Copied.'), 'ok'); } break;
      case 'reset': dialog(`<h2 class="h-display">${L('Tout réinitialiser ?', 'Reset everything?')}</h2><p class="muted">${L('Toutes tes variantes obtenues et maîtrisées seront effacées, sur tous tes appareils.', 'All your owned and mastered variants will be erased, on all your devices.')}</p><div class="row-btns"><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn danger" data-act="reset-ok">${L('Effacer', 'Erase')}</button></div>`); break;
      case 'reset-ok': Object.keys(COLL.sprites).forEach(id => { const keys = variantKeys(COLL.sprites[id]); COLL.sprites[id] = { forms: {}, mforms: {}, u: {} }; stamp(id, keys); }); saveColl(); closeModal(); render(); toast(L('Collection réinitialisée.', 'Collection reset.')); break;
      case 'check-update': Platform.check(true); break;
      case 'install-update': Cloud.flush().then(() => Platform.install()); break;
      case 'update-later': closeModal(); break;
      case 'refresh-data': refreshRemote(true); break;
      case 'edit-profile': { const p = await Gate.editProfile(); if (p) toast(L('Profil enregistré.', 'Profile saved.'), 'ok'); render(true); break; }
      case 'lock-setup': await Gate.setupLock(); render(true); break;
      case 'signout': dialog(`<h2 class="h-display">${L('Se déconnecter ?', 'Sign out?')}</h2><p class="muted">${L('Ta collection reste enregistrée sur ton compte Google.', 'Your collection stays saved on your Google account.')}</p><div class="row-btns"><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn danger" data-act="signout-ok">${L('Se déconnecter', 'Sign out')}</button></div>`); break;
      case 'signout-ok': Cloud.pushNow(); Gate.clearLock(); await Cloud.signOut(); location.hash = '#/esprits'; location.reload(); break;
    }
  }

  function exportPayload() { return JSON.stringify({ app: 'FortDex', format: 2, exported: new Date().toISOString(), collection: COLL }, null, 1); }
  function exportColl() {
    const txt = exportPayload();
    if (Platform.kind === 'android') {
      dialog(`<h2 class="h-display">${L('Exporter', 'Export')}</h2><textarea class="json" id="exportBox" readonly>${esc(txt)}</textarea><div class="row-btns"><button class="btn primary" data-act="copy-export">${L('Copier', 'Copy')}</button></div>`);
      return;
    }
    const blob = new Blob([txt], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fortdex-collection-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(L('Sauvegarde exportée.', 'Backup exported.'), 'ok');
  }
  function importColl(text) {
    try {
      const d = JSON.parse(text);
      const c = d.collection || d;
      if (!c || typeof c.sprites !== 'object') throw new Error('format');
      const known = Object.keys(c.sprites).filter(id => IDX.sprite[id]).length;
      const old = COLL.sprites, imp = migrateColl(c).sprites;
      COLL.sprites = imp;
      new Set(Object.keys(old).concat(Object.keys(imp))).forEach(id => stamp(id, variantKeys(old[id]).concat(variantKeys(imp[id]))));
      saveColl(); closeModal(); render();
      toast(L(`Collection importée (${known} esprits).`, `Collection imported (${known} sprites).`), 'ok');
    } catch (e) { toast(L('Fichier de sauvegarde invalide.', 'Invalid backup file.'), 'err'); }
  }
  async function download(kind) {
    try {
      const rel = await Platform.latestRelease();
      Platform.openExternal(Platform.assetUrl(rel, kind === 'apk' ? /\.apk$/i : /\.exe$/i) || rel.html_url);
    } catch (e) { Platform.openExternal(`https://github.com/${Platform.repo}/releases/latest`); }
  }

  const TOAST_ACTS = new Map();
  function toast(msg, kind = '', actionBtn) {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    const span = document.createElement('span'); span.textContent = msg; el.appendChild(span);
    if (actionBtn) {
      const key = 't' + Math.random().toString(36).slice(2);
      TOAST_ACTS.set(key, actionBtn.fn);
      const b = document.createElement('button'); b.className = 'toast-act'; b.dataset.toastAct = key; b.textContent = actionBtn.label; el.appendChild(b);
      setTimeout(() => TOAST_ACTS.delete(key), 8000);
    }
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, actionBtn ? 6500 : 3600);
  }

  /* ───────────── Mises à jour (UI) ───────────── */
  function updText(u) {
    switch (u.status) {
      case 'checking': return L('Recherche…', 'Checking…');
      case 'available': return L(`Version ${esc(u.version)} disponible`, `Version ${esc(u.version)} available`);
      case 'downloading': return L(`Téléchargement… ${u.percent || 0} %`, `Downloading… ${u.percent || 0}%`);
      case 'ready': return L(`Version ${esc(u.version)} prête`, `Version ${esc(u.version)} ready`);
      case 'installing': return L('Installation…', 'Installing…');
      case 'permission': return L('Autorisation requise', 'Permission required');
      case 'uptodate': return L('À jour ✓', 'Up to date ✓');
      case 'error': return L('Erreur', 'Error');
      default: return Platform.kind === 'web' ? L('Toujours à jour', 'Always up to date') : L('Automatiques', 'Automatic');
    }
  }
  let lastAndroidPrompt = null;
  function onUpdate(u) {
    const b = $('#updateBanner');
    const dot = $('#navUpdateDot');
    const s = $('#updState'); if (s) s.textContent = updText(u).replace(/&[^;]+;/g, '');
    dot.hidden = !['available', 'ready', 'downloading'].includes(u.status);
    if (u.status === 'downloading') {
      b.hidden = false;
      b.innerHTML = `<span>${L('Mise à jour de FortDex…', 'Updating FortDex…')}</span><div class="bar"><i style="width:${u.percent || 0}%"></i></div><span>${u.percent || 0} %</span>`;
      const p = $('#dlProgress'); if (p) p.style.width = (u.percent || 0) + '%';
    } else if (u.status === 'ready') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} ${L('est prêt.', 'is ready.')}</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">${L('Redémarrer', 'Restart')}</button>`;
    } else if (u.status === 'available' && Platform.kind === 'android') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} ${L('est disponible.', 'is available.')}</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">${L('Mettre à jour', 'Update')}</button>`;
      if (lastAndroidPrompt !== u.version && $('#modal').hidden && !Gate.open) {
        lastAndroidPrompt = u.version;
        dialog(`<h2 class="h-display">${L('Mise à jour', 'Update')} <span class="grad-text">${esc(u.version)}</span></h2>${u.notes ? `<div class="notes">${esc(u.notes)}</div>` : ''}<div class="progress"><i id="dlProgress"></i></div><div class="row-btns"><button class="btn" data-act="update-later">${L('Plus tard', 'Later')}</button><button class="btn primary" data-act="install-update">${ICON.download} ${L('Mettre à jour', 'Update')}</button></div>`);
      }
    } else if (u.status === 'permission') {
      b.hidden = false;
      b.innerHTML = `<span>${L('Autorise FortDex à installer des applications, puis réessaie.', 'Allow FortDex to install apps, then try again.')}</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">${L('Réessayer', 'Retry')}</button>`;
    } else if (u.status === 'installing') {
      b.hidden = false; b.innerHTML = `<span>${L('Ouverture de l’installateur…', 'Opening the installer…')}</span>`;
    } else {
      b.hidden = true;
      if (u.manual && u.status === 'uptodate') toast(L(`FortDex est à jour (${Platform.version}).`, `FortDex is up to date (${Platform.version}).`), 'ok');
      if (u.manual && u.status === 'error') toast(u.message || L('Erreur de mise à jour.', 'Update error.'), 'err');
    }
  }

  /* ───────────── Synchronisation avec le compte ───────────── */
  function adoptOwner(uid) {
    const owner = store.get(LS.owner, null);
    if (owner && owner !== uid) { COLL = { v: 2, sprites: {}, updatedMs: 0 }; store.set(LS.coll, COLL); }
    store.set(LS.owner, uid);
  }
  function syncedPrefs() { const o = {}; SYNCED.forEach(k => { if (PREFS[k] !== undefined) o[k] = PREFS[k]; }); return o; }
  /* Fusion avec le compte, appelée à chaque changement venu d'un autre appareil (et avant chaque envoi).
     Esprits : variante par variante, la modification la plus récente gagne (une variante retirée garde sa date).
     Réglages : réglage par réglage, idem. Éclats : fusion sans perte (voir rewards.js).
     Renvoie true si l'appareil a quelque chose que le compte n'a pas encore (à envoyer). */
  function mergeColl(a, b) {
    const out = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach(id => {
      const x = a[id] || {}, y = b[id] || {};
      const xf = x.forms || {}, xm = x.mforms || {}, xu = x.u || {}, yf = y.forms || {}, ym = y.mforms || {}, yu = y.u || {};
      const e = { forms: {}, mforms: {}, u: {} };
      new Set([xf, xm, xu, yf, ym, yu].flatMap(Object.keys)).forEach(v => {
        const tx = +xu[v] || 0, ty = +yu[v] || 0;
        const f = tx > ty ? !!xf[v] : ty > tx ? !!yf[v] : !!(xf[v] || yf[v]);
        const m = tx > ty ? !!xm[v] : ty > tx ? !!ym[v] : !!(xm[v] || ym[v]);
        if (f || m) e.forms[v] = true;
        if (m) e.mforms[v] = true;
        const t = Math.max(tx, ty); if (t) e.u[v] = t;
      });
      out[id] = e;
    });
    return out;
  }
  function canon(x) {
    if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
    return JSON.stringify(x);
  }
  const syncCanon = (coll, prefs) => canon({ coll, prefs });
  function mergeRemote(d) {
    const rPrefs = d.prefs && typeof d.prefs === 'object' ? d.prefs : {};
    const rColl = d.coll && typeof d.coll === 'object' ? d.coll : {};
    const rMs = d.updatedAtMs || 0, lMs = COLL.updatedMs || 0;
    const before = syncCanon(COLL.sprites, syncedPrefs());
    const langBefore = PREFS.lang, themeBefore = effectiveTheme(), motionBefore = PREFS.motion;
    /* Collection */
    COLL = migrateColl({ sprites: mergeColl(COLL.sprites, migrateColl({ sprites: JSON.parse(JSON.stringify(rColl)) }).sprites), updatedMs: Math.max(lMs, rMs) });
    /* Réglages */
    const lt = PREFS.pt = Object.assign({}, PREFS.pt), rt = rPrefs.pt && typeof rPrefs.pt === 'object' ? rPrefs.pt : {};
    SYNCED.forEach(k => {
      if (k === 'rw' || rPrefs[k] === undefined) return;
      const tr = +rt[k] || 0, tl = +lt[k] || 0;
      const takeRemote = tr > tl || (tr === tl && (rMs > lMs || (rMs === lMs && canon(rPrefs[k]) > canon(PREFS[k]))));
      if (takeRemote) { PREFS[k] = rPrefs[k]; if (tr) lt[k] = tr; }
    });
    /* Éclats */
    PREFS.rw = Rewards.merge(PREFS.rw, rPrefs.rw);
    const after = syncCanon(COLL.sprites, syncedPrefs());
    if (after !== before) {
      store.set(LS.coll, COLL); store.set(LS.prefs, PREFS);
      if (PREFS.lang !== langBefore) applyLang();
      if (effectiveTheme() !== themeBefore || PREFS.motion !== motionBefore) applyTheme();
      paintRwChip();
      if (!Gate.open) { if (openId) openDetail(openId, true); render(true); }
    }
    return after !== syncCanon(migrateColl({ sprites: JSON.parse(JSON.stringify(rColl)) }).sprites, rPrefs);
  }
  /* Cadeau reçu : ajouté à l'état local (une seule fois par cadeau), puis enregistré avec le compte. */
  function addGift(id, n) {
    const rw = RW(), ok = Rewards.gift(rw, id, n);
    if (ok) { store.set(LS.prefs, PREFS); paintRwChip(); if (['recompenses', 'parametres'].includes(ROUTE.name)) render(true); }
    return ok || !!rw.g[id];
  }

  /* ───────────── Récompenses de connexion ───────────── */
  const RWICON = {
    flame: '<svg viewBox="0 0 24 24" class="rw-flame"><path d="M13.5 1.7s.7 2.6.7 4.7c0 2-1.3 3.7-3.4 3.7S7.4 8.5 7.4 6.4l.1-.4A10 10 0 0 0 4 13.6 8 8 0 0 0 12 21.6a8 8 0 0 0 8-8c0-5.4-2.6-10.2-6.5-11.9zM11.7 18.6a2.8 2.8 0 0 1-2.9-2.8c0-1.4.9-2.4 2.4-2.7 1.5-.3 3.1-1 3.9-2.2.4 1.2.6 2.5.6 3.8a3.9 3.9 0 0 1-4 3.9z"/></svg>',
    shard: '<svg viewBox="0 0 24 24" class="rw-shard"><path d="M12 2 4 9l8 13 8-13zm0 3.2L16.8 9H7.2z"/></svg>',
    chest: '<svg viewBox="0 0 24 24"><path d="M4 9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v1H4zm0 3h7v2h2v-2h7v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h8V8a4 4 0 0 0-8 0z"/></svg>',
  };
  let RWTAB = 'bn', rwShownDay = '', rwConfirm = null;
  const itemName = it => {
    if (!it) return '';
    if (it.type === 'th') { const th = FX.THEMES.find(x => x.id === it.theme); return th ? L(th.fr, th.en) : it.theme; }
    return L(it.fr, it.en);
  };
  /* Titre animé : <em class="tt ti-…"> ; « lettre par lettre » = un span par lettre. */
  function titleHtml(it, cls) {
    const n = itemName(it);
    /* Lettre par lettre : chaque mot reste d'un bloc pour ne jamais être coupé au milieu. */
    let k = 0;
    const inner = it.fx === 'l' ? n.split(' ').map(w => `<b class="w">${[...w].map(c => `<span style="--i:${k++}">${esc(c)}</span>`).join('')}</b>`).join(' ') : esc(n);
    return `<em class="${cls || ''} tt ${it.id} ${it.fx === 'grad' ? 'grad' : ''}">${inner}</em>`;
  }
  const shardTxt = n => `${RWICON.shard}<b>${fmtNum(n)}</b>`;
  function playerCard(info, rw, compact) {
    const bn = Rewards.shown(rw, 'bn'), tid = Rewards.shown(rw, 'ti');
    const ti = tid !== 'ti-aucun' ? Rewards.BY_ID[tid] : null;
    const ini = (info.initials || String(info.pseudo || '?').slice(0, 1)).toUpperCase();
    const st = Rewards.liveStreak(rw);
    const sub = [info.sub, info.reg ? `${L('Inscrit n°', 'Member #')}${fmtNum(info.reg)}` : ''].filter(Boolean).join(' · ');
    return `<div class="pcard bn ${bn} ${compact ? 'compact' : ''}">
      <div class="pc-av">${info.photo ? `<img src="${esc(info.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>${esc(ini)}</span></div>
      <div class="pc-txt"><b>${esc(info.pseudo || '')}</b>${ti ? titleHtml(ti, 'pc-title') : ''}${sub ? `<small>${esc(sub)}</small>` : ''}</div>
      <div class="pc-streak ${st ? 'on' : ''}" title="${L('Série de connexions', 'Login streak')}">${RWICON.flame}<b>${st}</b></div>
    </div>`;
  }
  function stepTrack(rw, claimedToday) {
    const cur = Rewards.nextStep(rw);
    return `<div class="rw-track">${Rewards.STEPS.map((g, i) => {
      const n = i + 1, done = n < cur || (n === cur && claimedToday), today = n === cur;
      return `<div class="rw-step ${done ? 'done' : ''} ${today ? 'today' : ''} ${n === 7 ? 'big' : ''}"><span class="rw-day">${L('Jour', 'Day')} ${n}</span><i>${n === 7 ? RWICON.chest : RWICON.shard}</i><b>+${g}</b>${done ? `<em>${ICON.chk}</em>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function untilMidnight() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.round((m - n) / 60000));
    return `${Math.floor(s / 60)} h ${String(s % 60).padStart(2, '0')}`;
  }
  function itemPreview(it) {
    if (it.type === 'bn') return `<div class="bn ${it.id} rw-prev"></div>`;
    if (it.type === 'th') { const th = FX.THEMES.find(x => x.id === it.theme); return `<div class="rw-prev th-prev" style="--a:${th.sw[0]}"><canvas data-fx="${it.theme}" aria-hidden="true"></canvas></div>`; }
    return `<div class="rw-prev ti-prev">${titleHtml(it)}</div>`;
  }
  new MutationObserver(() => document.querySelectorAll('canvas[data-fx]:not([data-fx-on])').forEach(c => FX.preview(c, c.dataset.fx)))
    .observe(document.body, { childList: true, subtree: true });
  function isEquipped(rw, it) {
    if (it.type === 'th') return effectiveTheme() === it.theme;
    return Rewards.shown(rw, it.type) === it.id;
  }
  views.recompenses = function () {
    const rw = RW(), today = Rewards.dayKey(), can = Rewards.canClaim(rw, today), st = Rewards.liveStreak(rw, today);
    const nm = Rewards.nextMilestone(rw, today), p = Cloud.profile || {}, user = Cloud.user || {};
    const tabs = [['bn', L('Bannières', 'Banners')], ['th', L('Fonds', 'Backgrounds')], ['ti', L('Titres', 'Titles')]];
    const items = Rewards.ITEMS.filter(it => it.type === RWTAB);
    const ms = Rewards.MILESTONES;
    return `${pageHead(L('Récompenses', 'Rewards'), `<div class="rw-wallet">${shardTxt(rw.p)}</div>`)}
    <div class="rw-top">
      ${playerCard({ pseudo: p.pseudo, reg: p.regNumber, photo: user.photoURL }, rw)}
      <div class="panel rw-streak">
        <div class="rw-sh">
          <div class="rw-big ${st ? 'on' : ''}">${RWICON.flame}<b>${st}</b><span>${L(st > 1 ? 'jours' : 'jour', st > 1 ? 'days' : 'day')}</span></div>
          <div class="rw-kv"><span>${L('Record', 'Best')}</span><b>${rw.b}</b></div>
          <div class="rw-kv"><span>${L('Total', 'Total')}</span><b>${rw.t}</b></div>
          ${can ? `<button class="btn primary rw-claim" data-rw-claim>${L('Récupérer', 'Claim')} +${Rewards.STEPS[Rewards.nextStep(rw, today) - 1]}</button>` : `<span class="pill rw-wait">${L('Prochaine dans', 'Next in')} ${untilMidnight()}</span>`}
        </div>
        ${stepTrack(rw, !can)}
        ${nm ? `<div class="rw-next"><span>${RWICON.lock} ${nm.days} ${L('jours', 'days')} · ${esc(itemName(Rewards.BY_ID[nm.item]))}</span><div class="track"><i style="width:${Math.min(100, Math.round(st / nm.days * 100))}%"></i></div></div>` : ''}
      </div>
    </div>
    ${refPanel()}
    <section class="sgroup">
      <header class="sgroup-head"><h2 class="h-display">${L('Paliers', 'Milestones')}</h2></header>
      <div class="rw-miles">${ms.map(m => { const it = Rewards.BY_ID[m.item], got = rw.own.includes(m.item); return `<div class="rw-mile ${got ? 'got' : ''}">${itemPreview(it)}<b>${m.days} ${L('j', 'd')}</b><span>${esc(itemName(it))}</span>${got ? `<em>${ICON.chk}</em>` : `<em class="lk">${RWICON.lock}</em>`}</div>`; }).join('')}</div>
    </section>
    <section class="sgroup">
      <header class="sgroup-head"><h2 class="h-display">${L('Boutique', 'Shop')}</h2><div class="seg rw-tabs">${tabs.map(([k, l]) => `<button class="${RWTAB === k ? 'on' : ''}" data-rw-tab="${k}">${l}</button>`).join('')}</div></header>
      ${[['', 'br']].map(order => { const name = 'Battle royale', list = order.flatMap(set => items.filter(it => (it.set || '') === set)); return list.length ? `<h3 class="rw-set">${name}</h3><div class="rw-shop">${list.map(it => {
        const own = Rewards.owns(rw, it.id), eq = own && isEquipped(rw, it);
        let btn;
        if (eq) btn = `<button class="btn sm on" disabled>${ICON.chk} ${L('Équipé', 'Equipped')}</button>`;
        else if (own) btn = `<button class="btn sm" data-rw-eq="${it.id}">${L('Équiper', 'Equip')}</button>`;
        else if (it.price == null) btn = `<span class="pill">${RWICON.lock} ${L('Palier', 'Milestone')}</span>`;
        else btn = `<button class="btn sm ${rwConfirm === it.id ? 'primary' : ''} rw-buy" data-rw-buy="${it.id}" ${rw.p < it.price ? 'disabled' : ''}>${rwConfirm === it.id ? L('Confirmer', 'Confirm') : shardTxt(it.price)}</button>`;
        return `<div class="rw-item ${own ? 'own' : ''} ${eq ? 'eq' : ''}">${itemPreview(it)}<div class="rw-it"><b>${esc(itemName(it))}</b>${btn}</div></div>`;
      }).join('')}</div>` : ''; }).join('')}
    </section>`;
  };
  function paintRwChip() {
    if (!DB || document.body.classList.contains('gated')) return;
    const rw = RW(), can = Rewards.canClaim(rw), st = Rewards.liveStreak(rw);
    const box = $('#topbarActions');
    if (box) box.innerHTML = `<a class="rw-chip ${can ? 'ready' : ''} ${st ? 'on' : ''}" href="#/recompenses" title="${L('Récompenses', 'Rewards')}">${RWICON.flame}<b>${st}</b><span class="sep"></span>${shardTxt(rw.p)}</a>`;
    const d = $('#navRwDot'); if (d) d.hidden = !can;
  }
  function rwDialog(res) {
    const rw = RW();
    if (res) {
      const un = res.unlocked.map(id => Rewards.BY_ID[id]);
      dialog(`<div class="rw-dlg done">
        <div class="rw-burst">${res.step === 7 ? RWICON.chest : RWICON.shard}</div>
        <h2 class="h-display">+${res.gain} ${L('éclats', 'shards')}</h2>
        <div class="rw-big on">${RWICON.flame}<b>${res.streak}</b><span>${L(res.streak > 1 ? 'jours' : 'jour', res.streak > 1 ? 'days' : 'day')}</span></div>
        ${stepTrack(rw, true)}
        ${un.length ? `<div class="rw-unlock">${un.map(it => `<div class="rw-mile got">${itemPreview(it)}<span>${esc(itemName(it))}</span></div>`).join('')}</div>` : ''}
        <div class="row-btns"><button class="btn" data-close>${L('Fermer', 'Close')}</button><a class="btn primary" href="#/recompenses" data-closeafter>${L('Boutique', 'Shop')}</a></div>
      </div>`);
      return;
    }
    const lost = Rewards.lostStreak(rw), step = Rewards.nextStep(rw);
    dialog(`<div class="rw-dlg">
      <h2 class="h-display">${L('Connexion du jour', 'Daily login')}</h2>
      ${lost ? `<span class="pill rw-lost">${RWICON.flame} ${L(`Série perdue : ${lost} jours`, `Streak lost: ${lost} days`)}</span>` : ''}
      ${stepTrack(rw, false)}
      <div class="row-btns"><button class="btn primary rw-claim" data-rw-claim>${L('Récupérer', 'Claim')} +${Rewards.STEPS[step - 1]}</button></div>
    </div>`);
  }
  function rwClaim() {
    const res = Rewards.claim(RW());
    if (!res) { paintRwChip(); return; }
    rwShownDay = Rewards.dayKey();
    savePrefs('rw'); paintRwChip();
    if (['recompenses', 'parametres', 'duo'].includes(ROUTE.name)) render(true);
    rwDialog(res);
  }
  function rwBuy(id) {
    const it = Rewards.BY_ID[id], rw = RW();
    if (rwConfirm !== id) { rwConfirm = id; render(true); clearTimeout(rwBuy.t); rwBuy.t = setTimeout(() => { if (rwConfirm === id) { rwConfirm = null; if (ROUTE.name === 'recompenses') render(true); } }, 4000); return; }
    rwConfirm = null;
    if (!Rewards.buy(rw, id)) { toast(L('Pas assez d’éclats.', 'Not enough shards.'), 'err'); render(true); return; }
    savePrefs('rw'); rwEquip(id);
    toast(L(`${itemName(it)} débloqué !`, `${itemName(it)} unlocked!`), 'ok');
  }
  function rwEquip(id) {
    const it = Rewards.BY_ID[id], rw = RW();
    if (!it || !Rewards.owns(rw, id)) return;
    if (it.type === 'th') {
      PREFS.theme = it.theme;
      if (PREFS.xmasAuto && FX.isDecember()) PREFS.xmasAuto = false;
      savePrefs('theme'); applyTheme();
    } else { Rewards.equip(rw, it.type, id); savePrefs('rw'); }
    paintRwChip(); render(true);
  }
  function rwMaybeOffer() {
    paintRwChip();
    const today = Rewards.dayKey();
    if (Gate.open || !Rewards.canClaim(RW(), today) || rwShownDay === today) return;
    if (!$('#modal').hidden) { setTimeout(rwMaybeOffer, 5000); return; }
    rwShownDay = today; rwDialog();
  }
  let giftUnsub = null;
  function rwReady() {
    RW(); paintRwChip();
    if (giftUnsub) giftUnsub();
    giftUnsub = Cloud.watchGifts(rwGift);
    startReferrals();
    initAdmin();
    if (rwReady.done) return;
    rwReady.done = true;
    setTimeout(rwMaybeOffer, 600);
    setInterval(() => { if (!document.hidden) rwMaybeOffer(); }, 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(rwMaybeOffer, 1500); });
  }

  /* ───────────── Parrainage ───────────── */
  let REFN = null, refUnsub = null;
  function qrSvg(text) {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), m = 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b0d14"/></svg>`;
  }
  const inviteUrl = () => { const c = Cloud.myCode(); return c ? INVITE_BASE + c : ''; };
  function refPanel() {
    const code = Cloud.myCode();
    if (!code) return '';
    const n = REFN || 0;
    return `<section class="section"><header class="sgroup-head"><h2 class="h-display">${L('Parrainage', 'Referrals')}</h2></header>
      <div class="panel rw-ref">
        <button class="rw-ref-qr" data-act="fr-qr" title="QR">${qrSvg(inviteUrl())}</button>
        <div class="rw-ref-main">
          <small>${L('Ton code d’invitation', 'Your invite code')}</small>
          <b class="rw-ref-code">#${esc(code)}</b>
          <span class="rw-ref-gain">${shardTxt(Cloud.REF_GIFT)} ${L('par ami inscrit avec ton code', 'per friend who joins with your code')}</span>
          <div class="row-btns"><button class="btn primary" data-act="fr-share">${ICON.share} ${L('Partager', 'Share')}</button><button class="btn" data-act="fr-copy">${L('Copier', 'Copy')}</button><button class="btn" data-act="fr-qr">${ICON.qr} QR</button></div>
        </div>
        <div class="rw-ref-stats"><div class="rw-kv"><span>${L('Filleuls', 'Referrals')}</span><b>${REFN == null ? '—' : fmtNum(n)}</b></div><div class="rw-kv"><span>${L('Gagnés', 'Earned')}</span><b>${REFN == null ? '—' : fmtNum(n * Cloud.REF_GIFT)}</b></div></div>
      </div></section>`;
  }
  function inviteDialog() {
    const code = Cloud.myCode(); if (!code) return;
    dialog(`<div class="rw-dlg ref-dlg">
      <h2 class="h-display">${L('Invite tes amis', 'Invite your friends')}</h2>
      <div class="ref-qr-big">${qrSvg(inviteUrl())}</div>
      <b class="rw-ref-code">#${esc(code)}</b>
      <span class="rw-ref-gain">${shardTxt(Cloud.REF_GIFT)} ${L('par ami inscrit', 'per friend who joins')}</span>
      <div class="row-btns"><button class="btn primary" data-act="fr-share">${ICON.share} ${L('Partager', 'Share')}</button><button class="btn" data-act="fr-copy">${L('Copier', 'Copy')}</button></div>
    </div>`);
  }
  function startReferrals() {
    if (refUnsub) refUnsub();
    refUnsub = Cloud.watchReferrals(n => { REFN = n; if (ROUTE.name === 'recompenses') render(true); });
    Cloud.retryReferral();
  }

  /* ───────────── Membres (accès réservé) ───────────── */
  let ADMIN = false;
  const ADM = { list: null, err: null, loading: false, q: '', sel: {}, season: null };
  async function initAdmin() {
    ADMIN = await Cloud.checkAdmin();
    const a = $('#navAdmin'); if (a) a.hidden = !ADMIN;
    if (ROUTE.name === 'admin') render(true);
  }
  function admLoad(force) {
    if (!ADMIN || ADM.loading || (ADM.list && !force)) return;
    ADM.loading = true; ADM.err = null;
    Cloud.adminMembers().then(l => { ADM.list = l; }).catch(e => { ADM.err = (e && e.code) || 'error'; })
      .finally(() => { ADM.loading = false; if (ROUTE.name === 'admin') paintAdmin(); });
  }
  function admDetail(uid, force) {
    if (ADM.sel[uid] && !force) return;
    ADM.sel[uid] = { loading: true };
    Cloud.adminMember(uid).then(d => { ADM.sel[uid] = d; }).catch(e => { ADM.sel[uid] = { error: (e && e.code) || 'error' }; })
      .finally(() => { if (ROUTE.name === 'admin' && ROUTE.arg === uid) paintAdmin(); });
  }
  const msDate = ms => ms ? new Date(ms).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const ageOf = iso => { const d = new Date(iso + 'T12:00:00'); if (isNaN(d)) return null; const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
  const PLAT_NAME = { web: 'Web', android: 'Android', windows: 'Windows' };
  views.admin = function () {
    if (!ADMIN) return notFound();
    return '<div id="admBody"></div>';
  };
  function admRows() {
    const q = norm(ADM.q.trim()), num = ADM.q.trim().match(/^#?(\d+)$/);
    const l = (ADM.list || []).filter(m => !q || (num ? String(m.regNumber) === num[1] : norm([m.pseudo, m.firstName, m.lastName, m.city, m.country].join(' ')).includes(q)));
    if (!l.length) return `<p class="muted fr-note">${L('Aucun membre', 'No members')}</p>`;
    return l.map(m => `<a class="fr-row link adm-row" href="#/admin/${esc(m.uid)}">${avatar(m)}<div class="fr-id"><b>${esc(m.pseudo || '?')}</b><small>${regStr(m.regNumber)} · ${esc([m.firstName, m.lastName].filter(Boolean).join(' '))}</small></div><span class="adm-meta">${esc([m.city, m.country].filter(Boolean).join(', '))}</span><span class="adm-meta dim">${msDate(m.createdAt)}</span><span class="fr-go">${ICON.right}</span></a>`).join('');
  }
  function paintAdmin() {
    const box = $('#admBody'); if (!box || !ADMIN) return;
    const uid = ROUTE.arg;
    if (!uid) {
      admLoad();
      const n = ADM.list ? ADM.list.length : null;
      box.innerHTML = `${pageHead(L('Membres', 'Members'), `<div class="adm-head">${n != null ? `<span class="pill">${fmtNum(n)}</span>` : ''}<button class="btn sm" data-adm-refresh>${L('Actualiser', 'Refresh')}</button></div>`)}
      <label class="search adm-search">${ICON.search || ''}<input type="search" data-admq value="${esc(ADM.q)}" placeholder="${L('Pseudo, nom, ville, #numéro…', 'Nickname, name, city, #number…')}"></label>
      <section class="panel fr-list" id="admList">${ADM.err ? `<p class="muted fr-note">${L('Accès refusé', 'Access denied')} (${esc(ADM.err)})</p>` : ADM.list ? admRows() : '<div class="chart-wait fr-wait"></div>'}</section>`;
      return;
    }
    if (!ADM.list) admLoad();
    admDetail(uid);
    const meUid = Cloud.user && Cloud.user.uid;
    const m = (ADM.list || []).find(x => x.uid === uid) || (uid === meUid ? Object.assign({ uid }, Cloud.profile) : { uid, pseudo: '…' });
    const d = ADM.sel[uid] || { loading: true };
    const crumbs = `<div class="crumbs duo-crumbs"><a href="#/admin">${L('Membres', 'Members')}</a> › ${esc(m.pseudo || '?')}</div>`;
    if (d.loading) { box.innerHTML = `${crumbs}<div class="panel"><div class="chart-wait fr-wait"></div></div>`; return; }
    if (d.error) { box.innerHTML = `${crumbs}<div class="empty"><b>${L('Accès refusé', 'Access denied')}</b><small class="dim">${esc(d.error)}</small></div>`; return; }
    const mine = uid === meUid;
    const rw = Rewards.norm(mine ? RW() : d.rw);
    const c = mine ? COLL.sprites : d.mock ? mockColl(uid) : migrateColl({ sprites: d.coll || {} }).sprites;
    const ini = String(m.pseudo || '?').slice(0, 1).toUpperCase();
    const age = m.birthDate ? ageOf(m.birthDate) : null;
    const kv = (k, v) => `<div class="adm-kv"><span>${k}</span><b>${v}</b></div>`;
    const plats = (d.platforms || []).map(p => PLAT_NAME[p] || p).join(', ') || (PLAT_NAME[m.firstPlatform] || '—');
    if (!ADM.season) ADM.season = latestSeason();
    const inSeason = sp => ADM.season === 'all' || sp.season === ADM.season;
    let vt = 0, vf = 0, vm = 0, full = 0, spn = 0;
    DB.sprites.forEach(sp => { let a = 0; sp.variants.forEach(v => { vt++; if (fHas(c, sp.id, v.id, 'f')) { vf++; a++; } if (fHas(c, sp.id, v.id, 'm')) vm++; }); spn++; if (a && a === sp.variants.length) full++; });
    const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
    const rows = DB.sprites.filter(inSeason).map(sp => {
      const got = sp.variants.filter(v => fHas(c, sp.id, v.id, 'f')).length;
      return `<div class="adm-sp"><div class="adm-spn"><b style="color:var(--${esc(sp.rarity)}, var(--text))">${esc(spName(sp))}</b><small class="dim">${got}/${sp.variants.length}</small></div><div class="adm-vs">${sp.variants.map(v => { const f = fHas(c, sp.id, v.id, 'f'), mm = fHas(c, sp.id, v.id, 'm'); return `<span class="adm-v ${f ? 'f' : ''} ${mm ? 'm' : ''}">${esc(vName(v.id))}</span>`; }).join('')}</div></div>`;
    }).join('');
    box.innerHTML = `${crumbs}
    <div class="adm-top">
      ${playerCard({ pseudo: m.pseudo || '?', reg: m.regNumber, initials: ini, sub: [m.firstName, m.lastName].filter(Boolean).join(' ') }, rw)}
      <div class="panel adm-gift">
        <div class="adm-gift-h"><span class="rw-wallet">${shardTxt(rw.p)}</span><div class="adm-st"><span>${RWICON.flame}<b>${Rewards.liveStreak(rw)}</b></span><small class="dim">${L('Record', 'Best')} ${rw.b} · ${L('Total', 'Total')} ${rw.t} · ${L('Dernière', 'Last')} ${rw.d ? fmtDate(rw.d) : '—'}</small></div></div>
        <div class="adm-give">
          <input class="adm-amt" type="number" min="1" max="1000000" step="1" id="admAmt" value="100" inputmode="numeric">
          ${[50, 100, 500, 1000].map(n => `<button class="btn sm" data-adm-quick="${n}">${n}</button>`).join('')}
          <button class="btn primary" data-adm-give="${esc(uid)}">${RWICON.shard} ${L('Donner', 'Give')}</button>
        </div>
      </div>
    </div>
    <div class="adm-grid">
      <div class="panel adm-info">
        ${kv(L('Prénom / nom', 'Name'), esc([m.firstName, m.lastName].filter(Boolean).join(' ') || '—'))}
        ${kv(L('Naissance', 'Born'), m.birthDate ? `${fmtDate(m.birthDate)}${age != null ? ` · ${age} ${L('ans', 'y/o')}` : ''}` : '—')}
        ${kv(L('Genre', 'Gender'), m.gender === 'f' ? L('Femme', 'Female') : m.gender === 'm' ? L('Homme', 'Male') : '—')}
        ${kv(L('Lieu', 'Location'), esc([m.city, m.country].filter(Boolean).join(', ') || '—'))}
        ${kv(L('Inscrit le', 'Joined'), msDate(m.createdAt))}
        ${kv(L('Plateformes', 'Platforms'), esc(plats))}
        ${kv(L('Dernière synchro', 'Last sync'), d.updatedAtMs ? new Date(d.updatedAtMs).toLocaleString(LOC(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')}
        ${kv(L('Objets', 'Items'), `${rw.own.filter(id => Rewards.BY_ID[id]).length}`)}
      </div>
      <div class="panel adm-kpis">
        <div class="adm-k"><b>${vf}<small>/${vt}</small></b><span>${L('Variantes obtenues', 'Variants owned')}</span><i class="track"><i style="width:${pct(vf, vt)}%"></i></i></div>
        <div class="adm-k"><b>${vm}<small>/${vt}</small></b><span>${L('Maîtrisées', 'Mastered')}</span><i class="track gold"><i style="width:${pct(vm, vt)}%"></i></i></div>
        <div class="adm-k"><b>${full}<small>/${spn}</small></b><span>${L('Esprits complets', 'Complete sprites')}</span><i class="track"><i style="width:${pct(full, spn)}%"></i></i></div>
      </div>
    </div>
    <section class="section">
      <div class="sgroup-head"><h2 class="h-display">${L('Collection', 'Collection')}</h2><select class="select" data-adms><option value="all" ${ADM.season === 'all' ? 'selected' : ''}>${L('Toutes les saisons', 'All seasons')}</option>${spriteSeasons().slice().reverse().map(s => `<option value="${s.id}" ${ADM.season === s.id ? 'selected' : ''}>${esc(seasonShort(s.id))}</option>`).join('')}</select></div>
      <div class="panel adm-coll">${rows || `<p class="muted fr-note">—</p>`}</div>
    </section>`;
  }
  async function admGive(uid, btn) {
    const inp = $('#admAmt'), n = Math.round(+(inp && inp.value));
    if (!(n >= 1 && n <= 1000000)) { toast(L('Montant invalide', 'Invalid amount'), 'err'); return; }
    const m = (ADM.list || []).find(x => x.uid === uid) || {};
    btn.disabled = true;
    try { await Cloud.giveShards(uid, n); toast(L(`+${fmtNum(n)} éclats envoyés à ${m.pseudo || '?'}`, `+${fmtNum(n)} shards sent to ${m.pseudo || '?'}`), 'ok'); }
    catch (e) { toast(L('Envoi refusé', 'Sending refused') + ` (${(e && e.code) || 'error'})`, 'err'); }
    btn.disabled = false;
  }
  /* Affichage d'un cadeau déjà ajouté et enregistré (voir addGift). */
  async function rwGift(n, ref) {
    const who = ref ? await Cloud.getMember(ref) : null;
    const nm = who ? who.pseudo : L('Un ami', 'A friend');
    if (!$('#modal').hidden || Gate.open) { toast(ref ? L(`${nm} a rejoint FortDex grâce à toi : +${fmtNum(n)} éclats`, `${nm} joined FortDex thanks to you: +${fmtNum(n)} shards`) : L(`Cadeau : +${fmtNum(n)} éclats`, `Gift: +${fmtNum(n)} shards`), 'ok'); return; }
    dialog(`<div class="rw-dlg done"><div class="rw-burst">${RWICON.chest}</div><h2 class="h-display">${ref ? L('Parrainage', 'Referral') : L('Cadeau', 'Gift')}</h2>${ref ? `<span class="muted">${L(`${esc(nm)} a rejoint FortDex grâce à toi`, `${esc(nm)} joined FortDex thanks to you`)}</span>` : ''}<span class="rw-wallet">+${shardTxt(n)}</span><div class="row-btns"><button class="btn" data-close>${L('Fermer', 'Close')}</button><a class="btn primary" href="#/recompenses" data-closeafter>${L('Boutique', 'Shop')}</a></div></div>`);
  }

  /* ───────────── Démarrage ───────────── */
  function bindUi() {
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', () => { if (!$('#modal').hidden && !location.hash.startsWith('#/esprit/')) { $('#modal').hidden = true; openId = null; } render(); });
    const gs = $('#globalSearch');
    let deb;
    gs.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        if (gs.value.trim() && !F.q.trim()) { F.season = 'all'; const ss = $('[data-fsel="season"]'); if (ss) ss.value = 'all'; }
        F.q = gs.value; saveFilters(); if (ROUTE.name !== 'esprits') location.hash = '#/esprits'; else renderDexResults(); }, 120);
    });
    let frDeb;
    document.addEventListener('input', e => {
      const aq = e.target.closest('[data-admq]');
      if (aq) { ADM.q = aq.value; const l = $('#admList'); if (l && ADM.list) l.innerHTML = admRows(); return; }
      const fi = e.target.closest('[data-frsearch]');
      if (fi) { clearTimeout(frDeb); frQuery = fi.value; frDeb = setTimeout(() => runSearch(fi.value), 280); }
    });
    gs.addEventListener('keydown', e => { if (e.key === 'Enter') { const l = filtered(); if (l.length === 1) openDetail(l[0].id); } });
    document.addEventListener('change', e => {
      const sel = e.target.closest('[data-fsel]');
      if (sel) { F[sel.dataset.fsel] = sel.value; saveFilters(); renderDexResults(); return; }
      const ds = e.target.closest('[data-duos]');
      if (ds) { DUO.season = ds.value; paintDuo(); return; }
      const as = e.target.closest('[data-adms]');
      if (as) { ADM.season = as.value; paintAdmin(); return; }
      const pref = e.target.closest('[data-pref]');
      if (pref) {
        const k = pref.dataset.pref;
        PREFS[k] = pref.checked; savePrefs(k);
        if (k === 'motion' || k === 'xmasAuto') { applyTheme(); render(true); }
        if (k === 'showEn') render(true);
      }
    });
    $('#importFile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) importColl(await f.text()); e.target.value = ''; });
    document.addEventListener('keydown', e => {
      if (Gate.open) return;
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); gs.focus(); gs.select(); return; }
      if ($('#modal').hidden) return;
      if (e.key === 'Escape') closeModal();
      if (!openId || typing) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const list = VIEW_LIST.length ? VIEW_LIST : DB.sprites.map(s => s.id);
        const i = list.indexOf(openId) + (e.key === 'ArrowRight' ? 1 : -1);
        if (list[i]) openDetail(list[i]);
      }
    });
    if (Platform.kind === 'android' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', () => {
        if (Gate.open) { window.Capacitor.Plugins.App.exitApp(); return; }
        if (!$('#modal').hidden) closeModal();
        else if (location.hash && !/^#\/?(esprits)?$/.test(location.hash)) history.back();
        else window.Capacitor.Plugins.App.exitApp();
      });
    }
    /* Verrouillage au retour après une absence */
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); Cloud.pushNow(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 90 * 1000) { Gate.lockNow(); Cloud.trackSession(); }
    });
    window.addEventListener('online', () => { const s = $('#syncState'); if (s) s.textContent = L('Active', 'On'); });
    window.addEventListener('offline', () => { const s = $('#syncState'); if (s) s.textContent = L('Hors ligne', 'Offline'); });
  }

  async function init() {
    applyTheme();
    const splash = FX.splash({ snow: FX.isDecember(), motion: PREFS.motion });
    Cloud.init();
    let dataErr = null;
    const dataP = loadData().catch(e => { dataErr = e; });
    await Promise.all([dataP, splash.minTime]);
    COLL = migrateColl(store.get(LS.coll, {}));
    applyLang();
    splash.hide();
    if (dataErr || !DB) { document.body.classList.remove('gated'); $('#view').innerHTML = `<div class="empty"><b>${L('Impossible de charger les esprits', 'Could not load sprites')}</b></div>`; return; }
    bindUi();
    window.FD = { L, EN, PREFS, savePrefs, setLang, toast, ICON };
    const { user } = await Gate.run(window.FD);
    applyLang();
    adoptOwner(user.uid);
    COLL = migrateColl(store.get(LS.coll, {}));
    Cloud.startSync({ get: () => ({ coll: COLL.sprites, prefs: syncedPrefs(), updatedAtMs: COLL.updatedMs || 0 }), merge: mergeRemote, addGift, ready: rwReady });
    Cloud.ensurePlatform();
    Cloud.trackSession();
    Cloud.startPresence();
    Cloud.ensurePublic();
    startFriends();
    document.body.classList.remove('gated');
    render();
    Platform.onUpdate(onUpdate);
    setTimeout(() => refreshRemote(false), 2500);
    setInterval(() => refreshRemote(false), 3 * 3600 * 1000);
    if (Platform.kind === 'android' && PREFS.autoUpdate) { setTimeout(() => Platform.check(false), 3000); setInterval(() => Platform.check(false), 6 * 3600 * 1000); }
  }
  init();
})();
