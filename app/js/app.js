/* FortDex — application principale (partagée Windows / Android / Web). */
(function () {
  'use strict';

  const REMOTE_BASE = 'https://raw.githubusercontent.com/PrimeSyntaxTiktok/FORTDEX/main/app/';
  const RELAY_URL = 'https://fortdex-relay.fortdex-relay.workers.dev';
  const LS = { data: 'fortdex.data', coll: 'fortdex.collection', prefs: 'fortdex.prefs', filters: 'fortdex.filters.v2' };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
  const fmtNum = n => n == null ? '—' : Number(n).toLocaleString('fr-FR');
  const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  const ICON = {
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 17.3 6.2 3.7-1.6-7 5.4-4.7-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z"/></svg>',
    starO: '<svg viewBox="0 0 24 24"><path d="m22 9.2-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7L12 17.3l6.2 3.7-1.6-7zM12 15.4l-3.8 2.3 1-4.3-3.3-2.9 4.4-.4L12 6.1l1.7 4 4.4.4-3.3 2.9 1 4.3z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M3 5h4v4H3zm6 1h12v2H9zM3 10h4v4H3zm6 1h12v2H9zm-6 4h4v4H3zm6 1h12v2H9z"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M11 4h2v9l3.5-3.5 1.4 1.4L12 16.8 6.1 10.9l1.4-1.4L11 13zM5 18h14v2H5z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M17.7 6.3A8 8 0 1 0 20 12h-2a6 6 0 1 1-1.8-4.2L13 11h7V4z"/></svg>',
    windows: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10 4.5v7H3zm8-1.1L21 3v8.5H11zM3 12.5h7v7l-7-1zm8 0h10V21l-10-1.4z"/></svg>',
    android: '<svg viewBox="0 0 24 24"><path d="M17.6 9.5 19.4 6.4l-.9-.5-1.8 3.1A10.8 10.8 0 0 0 12 8a10.8 10.8 0 0 0-4.7 1L5.5 5.9l-.9.5 1.8 3.1A9.9 9.9 0 0 0 2 17h20a9.9 9.9 0 0 0-4.4-7.5zM7 14.3a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3zm10 0a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.4 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
    crown: '<svg viewBox="0 0 24 24"><path d="M2.5 7.5 7 11.2 12 4l5 7.2 4.5-3.7L19.6 18H4.4zM4.5 19.5h15V21h-15z"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M12 5C6.5 5 2.7 8.6 1 12c1.7 3.4 5.5 7 11 7s9.3-3.6 11-7c-1.7-3.4-5.5-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M11 20h2v-9l3.5 3.5 1.4-1.4L12 7.2l-5.9 5.9 1.4 1.4L11 11zM5 4h14v2H5z"/></svg>',
  };
  const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="rgba(255,255,255,.22)" d="M50 12c18 0 30 13 30 30v40l-8-5-7 5-8-5-7 5-8-5-7 5-8-5-7 5V42c0-17 12-30 30-30z"/><text x="50" y="58" font-size="30" font-family="Arial" font-weight="900" text-anchor="middle" fill="rgba(255,255,255,.55)">?</text></svg>');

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
      sp._search = norm([sp.name, sp.name_en, sp.effect, sp.effect_en, sp.variants.map(v => v.name_en || '').join(' '), sp.variants.map(v => IDX.variant[v.id] ? IDX.variant[v.id].name_en : '').join(' '), (sp.obtain || []).join(' '), (sp.tags || []).join(' '), sp.variants.map(v => IDX.variant[v.id] ? IDX.variant[v.id].name : '').join(' '), seasonName(sp.season), IDX.rarity[sp.rarity] && IDX.rarity[sp.rarity].name].join(' '));
    });
    d.seasons.forEach(s => { s.sprites = d.sprites.filter(sp => sp.season === s.id); s.available = d.sprites.filter(sp => sp.seasons.includes(s.id)); });
  }
  const seasonName = id => { const s = IDX.season[id]; return s ? s.name : id; };
  const seasonShort = id => { const s = IDX.season[id]; return s ? `${s.chapter.replace('Chapitre ', 'Ch. ')} · ${s.label}` : id; };
  const seasonTitle = s => s.name.startsWith(s.chapter) || s.name.startsWith('Infinite') ? s.name : `${s.label} — ${s.name}`;
  const rarityName = id => (IDX.rarity[id] || {}).name || '—';
  const isLive = sp => !sp.vaulted && sp.seasons.includes(DB.current);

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
        const added = d.sprites.filter(s => !before.has(s.id));
        toast(added.length ? `Base mise à jour : ${added.length} nouvel${added.length > 1 ? 's' : ''} esprit${added.length > 1 ? 's' : ''} !` : 'Base des esprits et des leaks mise à jour.', 'ok');
        updateLeakCount();
        render();
      } else if (manual) toast('La base de données est déjà à jour.', 'ok');
    } catch (e) {
      if (manual) toast('Actualisation impossible : vérifie ta connexion.', 'err');
    }
  }

  /* ───────────── Collection & préférences ───────────── */
  let COLL = store.get(LS.coll, { v: 1, sprites: {} });
  if (!COLL.sprites) COLL = { v: 1, sprites: {} };
  let PREFS = Object.assign({ showEn: true, reduceMotion: false, view: 'grid', autoUpdate: true, stats: true, lang: /^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en' }, store.get(LS.prefs, {}));
  /* Noms affichés comme dans le jeu : en français (jeu en français) ou en anglais (jeu en anglais). */
  const EN = () => PREFS.lang === 'en';
  const spName = sp => (EN() ? sp.name_en : sp.name) || sp.name;
  const spAlt = sp => (EN() ? sp.name : sp.name_en);
  const spEffect = sp => (EN() ? sp.effect_en : sp.effect) || sp.effect;
  const saveColl = () => { COLL.updated = new Date().toISOString(); store.set(LS.coll, COLL); };
  const savePrefs = () => store.set(LS.prefs, PREFS);
  const entry = id => COLL.sprites[id] || { forms: {} };
  const ensure = id => (COLL.sprites[id] = COLL.sprites[id] || { forms: {} });
  const ownedForms = sp => sp.variants.filter(v => entry(sp.id).forms[v.id]).length;
  const isOwned = sp => ownedForms(sp) > 0;
  const isComplete = sp => ownedForms(sp) === sp.variants.length;
  const isMastered = sp => !!entry(sp.id).mastered;
  function toggleForm(id, vid) { const e = ensure(id); e.forms[vid] = !e.forms[vid]; if (!e.forms[vid]) delete e.forms[vid]; saveColl(); }
  function setAllForms(id, on) { const sp = IDX.sprite[id]; const e = ensure(id); e.forms = {}; if (on) sp.variants.forEach(v => { e.forms[v.id] = true; }); saveColl(); }

  function stats(list) {
    list = list || DB.sprites;
    const forms = list.reduce((a, sp) => a + sp.variants.length, 0);
    const ownedF = list.reduce((a, sp) => a + ownedForms(sp), 0);
    const owned = list.filter(isOwned).length;
    return { total: list.length, owned, forms, ownedF, complete: list.filter(isComplete).length, mastered: list.filter(isMastered).length, p: pct(owned, list.length), pf: pct(ownedF, forms) };
  }

  /* ───────────── Rendu commun ───────────── */
  const imgSrc = key => key ? `img/sprites/${key}.webp` : PLACEHOLDER;
  window.__fdImgFail = function (img) {
    const key = img.getAttribute('data-key');
    if (key && !img.dataset.remote) { img.dataset.remote = '1'; img.src = REMOTE_BASE + `img/sprites/${key}.webp`; return; }
    img.onerror = null; img.src = PLACEHOLDER;
  };
  function art(sp, key, cls = '') {
    key = key || sp.img;
    return `<div class="art rc-${sp.rarity} ${cls}"><img loading="lazy" decoding="async" alt="${esc(spName(sp))}" src="${imgSrc(key)}" data-key="${esc(key || '')}" onerror="__fdImgFail(this)"></div>`;
  }
  const rarityPill = id => `<span class="pill r-${id}">${esc(rarityName(id))}</span>`;
  const numStr = n => '#' + String(n).padStart(3, '0');

  /* Une ligne = un esprit + toutes ses variantes. L'étoile d'une variante = « obtenue ». */
  const vName = id => (IDX.variant[id] || {}).name || id;
  /* Nom d'une variante : en anglais, le nom exact du jeu (« Gold Duck Sprite ») ; en français, le type de variante. */
  const vLabel = (sp, v) => EN() ? (v.name_en || `${(IDX.variant[v.id] || {}).name_en || v.id} ${sp.name_en}`) : vName(v.id);
  const vBonus = v => (EN() && v.bonus_en) || (IDX.variant[v.id] || {}).effect || '';
  function starBtn(sp, v, on, cls = '') {
    return `<button class="vstar ${cls} ${on ? 'on' : ''}" data-star="${sp.id}" data-v="${v.id}" aria-pressed="${on}" title="${on ? 'Obtenue · toucher pour retirer' : 'Marquer comme obtenue'}">${on ? ICON.star : ICON.starO}</button>`;
  }
  function vtile(sp, v) {
    const on = !!entry(sp.id).forms[v.id];
    return `<div class="vtile ${on ? 'on' : ''}" data-tile="${sp.id}|${v.id}">
      <button class="vt-art" data-open="${sp.id}" data-ov="${v.id}" title="${esc(spName(sp))} · ${esc(vLabel(sp, v))}">${art(sp, v.img || sp.img)}</button>
      <span class="vt-name ${EN() ? 'long' : ''}">${esc(vLabel(sp, v))}</span>${starBtn(sp, v, on)}</div>`;
  }
  function crownBtn(sp, cls = '') {
    const on = isMastered(sp);
    return `<button class="crown ${cls} ${on ? 'on' : ''}" data-crown="${sp.id}" aria-pressed="${on}" title="${on ? 'Maîtrisé (niveau 5) · toucher pour retirer' : 'Marquer comme maîtrisé (niveau 5)'}">${ICON.crown}</button>`;
  }
  function progHtml(sp) {
    const of = ownedForms(sp), tot = sp.variants.length;
    return `<span class="sprog ${of === tot ? 'full' : of ? 'part' : ''}" title="Variantes obtenues">${ICON.star}<b>${of}</b>/${tot}</span>`;
  }
  function spriteRow(sp) {
    const live = isLive(sp);
    return `<article class="srow" data-sid="${sp.id}" style="--rcol: var(--${sp.rarity})">
      <div class="srow-info" data-open="${sp.id}">
        ${art(sp)}
        <div class="srow-txt">
          <div class="srow-top"><span class="num">${numStr(sp.num)}</span>${rarityPill(sp.rarity)}${live ? '<span class="pill live">En jeu</span>' : ''}</div>
          <h3>${esc(spName(sp))}</h3>
          <small>${esc(seasonShort(sp.season))}${PREFS.showEn && spAlt(sp) && spAlt(sp) !== spName(sp) ? ' · ' + esc(spAlt(sp)) : ''}</small>
          <p>${esc(spEffect(sp))}</p>
        </div>
        <div class="srow-side">${progHtml(sp)}${crownBtn(sp)}</div>
      </div>
      <div class="vstrip">${sp.variants.map(v => vtile(sp, v)).join('')}</div>
    </article>`;
  }
  let GROUPS = {};
  const groupProg = s => `<span class="gm">${ICON.crown} ${s.mastered}/${s.total}</span><span>${ICON.star} ${s.ownedF}/${s.forms}</span><div class="track"><i style="width:${s.pf}%"></i></div>`;
  function rowsSection(key, title, sub, list, extra = '') {
    GROUPS[key] = list.map(s => s.id);
    return `<section class="sgroup">
      <header class="sgroup-head"><div><h2 class="h-display">${title}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${extra}<div class="gprog" data-gprog="${key}">${groupProg(stats(list))}</div></header>
      <div class="srows">${list.map(spriteRow).join('')}</div></section>`;
  }
  function syncSprite(id) {
    const sp = IDX.sprite[id]; if (!sp) return;
    const e = entry(id);
    $$(`.srow[data-sid="${id}"]`).forEach(row => {
      sp.variants.forEach(v => {
        const tile = row.querySelector(`[data-tile="${id}|${v.id}"]`); if (!tile) return;
        const on = !!e.forms[v.id];
        tile.classList.toggle('on', on);
        const b = tile.querySelector('.vstar');
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        b.innerHTML = on ? ICON.star : ICON.starO;
        b.title = on ? 'Obtenue · toucher pour retirer' : 'Marquer comme obtenue';
      });
      const p = row.querySelector('.sprog'); if (p) p.outerHTML = progHtml(sp);
      const c = row.querySelector('.crown'); if (c) c.outerHTML = crownBtn(sp);
    });
    $$(`.mini[data-open="${id}"] .mcrown`).forEach(m => { m.hidden = !isMastered(sp); });
  }
  function syncGroups() {
    $$('[data-gprog]').forEach(el => { const l = (GROUPS[el.dataset.gprog] || []).map(i => IDX.sprite[i]).filter(Boolean); el.innerHTML = groupProg(stats(l)); });
    const hs = $('#headStat'); if (hs) { const s = stats(); hs.innerHTML = headStat(s); }
  }
  const headStat = s => `<b>${s.ownedF}<small>/${s.forms}</small></b><span>variantes obtenues · <i class="crown-inline">${ICON.crown}</i> ${s.mastered} maîtrisé${s.mastered > 1 ? 's' : ''}</span>`;
  function mini(sp) {
    const of = ownedForms(sp), tot = sp.variants.length;
    return `<div class="mini" data-open="${sp.id}">${art(sp)}<span class="mbadge ${of === tot ? 'full' : of ? 'part' : ''}">${ICON.star}${of}/${tot}</span><span class="mcrown" ${isMastered(sp) ? '' : 'hidden'} title="Maîtrisé">${ICON.crown}</span><span class="mname">${esc(spName(sp))}</span></div>`;
  }

  /* Leaks */
  const CONF = { epic: ['Officiel', 'ok'], files: ['Dans les fichiers', 'cyan'], encrypted: ['Chiffré', 'epic'], rumor: ['Rumeur', 'warn'], debunked: ['Contredit', 'danger'] };
  const CONF_HELP = { epic: "annoncé par Epic ou par le partenaire", files: 'repéré par les dataminers dans les fichiers du jeu', encrypted: 'présent mais chiffré : nom ou contenu partiellement connu', rumor: 'une seule source, sans preuve dans les fichiers', debunked: 'démenti par les faits' };
  const allLeaks = () => DB.leaks || [];
  const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const daysTo = iso => Math.round((new Date(iso + 'T00:00:00') - day0()) / 86400000);
  const byEta = (a, b) => String(a.eta || '9999').localeCompare(String(b.eta || '9999'));
  const upcomingLeaks = () => allLeaks().filter(l => l.status === 'upcoming').sort(byEta);
  function countdown(l) {
    if (l.status !== 'upcoming' || !l.eta) return '';
    const n = daysTo(l.eta);
    if (n > 1) return `Dans ${n} jours`;
    if (n === 1) return 'Demain';
    if (n === 0) return "Aujourd'hui";
    if (l.eta_end && daysTo(l.eta_end) >= 0) return 'En cours';
    return 'Date dépassée';
  }
  function whenText(l) {
    const v = l.version ? ` · ${esc(l.version)}` : '';
    if (l.status === 'released') return `sorti${l.eta ? ' le ' + fmtDate(l.eta) : ''}${v}`;
    if (l.eta) return `${fmtDate(l.eta)}${l.eta_end ? ' → ' + fmtDate(l.eta_end) : ''}${v}`;
    return esc(l.eta_label || 'inconnue') + v;
  }
  function dateBox(l) {
    if (!l.eta) return `<div class="ldate unk"><b>?</b><span>date</span><small>inconnue</small></div>`;
    const d = new Date(l.eta + 'T12:00:00');
    return `<div class="ldate"><b>${d.getDate()}</b><span>${esc(d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''))}</span><small>${d.getFullYear()}</small></div>`;
  }
  const confBadge = l => { const c = CONF[l.confidence] || ['?', '']; return `<span class="conf c-${c[1]}" title="${esc(CONF_HELP[l.confidence] || '')}">${c[0]}</span>`; };
  function leakMini(l) {
    return `<a class="lmini" href="#/leaks">${dateBox(l)}<div><b>${esc(l.title)}</b><small>${esc(countdown(l) || l.eta_label || '')}</small></div>${confBadge(l)}</a>`;
  }
  function leakCard(l) {
    const sprites = (l.sprites || []).map(id => IDX.sprite[id]).filter(Boolean);
    const cd = countdown(l);
    return `<article class="panel leak st-${l.status}">
      ${dateBox(l)}
      <div class="leak-body">
        <div class="tags"><span class="pill">${esc(l.category)}</span>${confBadge(l)}${cd ? `<span class="pill cd">${esc(cd)}</span>` : ''}</div>
        <h3>${esc(l.title)}</h3>
        <p>${esc(l.summary)}</p>
        ${(l.details || []).length ? `<ul>${l.details.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="leak-when"><b>${l.status === 'released' ? 'Sortie' : l.status === 'scrapped' ? 'Statut' : 'Sortie probable'} :</b> ${whenText(l)}</div>
        ${sprites.length ? `<div class="leak-sprites">${sprites.map(sp => `<button class="lsp" data-open="${sp.id}">${art(sp)}<span>${esc(spName(sp))}</span></button>`).join('')}</div>` : ''}
        <div class="leak-foot"><span>Leak : ${esc((l.leakers || []).join(', '))} · ${fmtDate(l.leaked)}</span>${(l.links || []).map(x => `<a href="#" data-link="${esc(x.url)}">${esc(x.label)} ↗</a>`).join('')}</div>
      </div>
    </article>`;
  }

  /* ───────────── Vues ───────────── */
  const views = {};

  views.home = function () {
    const st = stats();
    const cur = IDX.season[DB.current];
    const cs = cur ? stats(cur.available) : null;
    const end = cur ? new Date(cur.end + 'T08:00:00') : null;
    const days = end ? Math.max(0, Math.ceil((end - Date.now()) / 86400000)) : 0;
    const d = new Date(); const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    const daily = DB.sprites[(seed * 7919) % DB.sprites.length];
    const up = upcomingLeaks();
    return `
    <section class="home-hero">
      <img class="home-logo" src="img/brand/logo-full.webp" alt="FortDex — Explore. Découvre. Collectionne.">
      <div class="home-hero-txt">
        ${cur ? `<span class="pill live">${esc(cur.chapter)} · ${esc(cur.label)} en cours</span>
        <h1 class="h-display">${esc(cur.name)}</h1>
        <p>${esc(cur.summary)}</p>` : ''}
        <div class="hero-actions">
          <a class="btn primary" href="#/esprits">Tous les esprits</a>
          ${cur ? `<a class="btn" href="#/esprits?status=live">Disponibles en jeu</a>` : ''}
          <a class="btn ghost" href="#/leaks">${ICON.eye} Leaks</a>
        </div>
      </div>
      ${cur ? `<div class="home-count"><b>${days}</b><span>jour${days > 1 ? 's' : ''} restant${days > 1 ? 's' : ''}</span></div>` : ''}
    </section>
    <div class="stats">
      <a class="panel stat" href="#/collection"><b class="grad-text">${st.owned}<small>/${st.total}</small></b><span>esprits obtenus</span></a>
      <a class="panel stat" href="#/collection"><b>${st.ownedF}<small>/${st.forms}</small></b><span>variantes obtenues</span></a>
      ${cs ? `<a class="panel stat" href="#/esprits?status=live"><b>${cs.ownedF}<small>/${cs.forms}</small></b><span>variantes de la saison en cours</span></a>` : ''}
      <a class="panel stat" href="#/leaks"><b>${up.length}</b><span>leaks à venir</span></a>
    </div>
    ${cur ? `<section class="section">
      <div class="section-title"><h2 class="h-display">En jeu maintenant</h2><a href="#/esprits?status=live">Cocher mes variantes →</a></div>
      <div class="panel now-grid">${cur.available.map(mini).join('')}</div>
    </section>` : ''}
    <div class="two-col section">
      <section>
        <div class="section-title"><h2 class="h-display">Prochainement</h2><a href="#/leaks">Tous les leaks →</a></div>
        <div class="panel lmini-list">${up.slice(0, 4).map(leakMini).join('') || '<p class="muted">Aucun leak à venir pour le moment.</p>'}</div>
      </section>
      <section>
        <div class="section-title"><h2 class="h-display">Esprit du jour</h2></div>
        <div class="panel daily" data-open="${daily.id}">
          ${art(daily)}
          <div>
            <div class="tags">${rarityPill(daily.rarity)}<span class="pill">${esc(seasonShort(daily.season))}</span>${isLive(daily) ? '<span class="pill live">En jeu</span>' : ''}</div>
            <h3 class="h-display">${esc(spName(daily))}</h3>
            <p>${esc(spEffect(daily))}</p>
            ${progHtml(daily)}
          </div>
        </div>
      </section>
    </div>`;
  };

  views.saisons = function () {
    let html = `<div class="page-head"><div><h1 class="h-display">Les <span class="grad-text">saisons</span></h1>
      <p>Chronologie complète depuis l'apparition des esprits. Clique sur une saison pour voir ses esprits, ses formes spéciales et ta progression.</p></div></div><div class="timeline">`;
    let chapter = '';
    DB.seasons.slice().reverse().forEach(s => {
      if (s.chapter !== chapter) { chapter = s.chapter; html += `<div class="chapter-label">${esc(chapter)}</div>`; }
      const list = s.available;
      const isCur = s.id === DB.current;
      if (!s.sprites.length && !list.length) {
        html += `<div class="panel season none"><div class="season-top"><h3 class="h-display" style="font-size:18px">${esc(seasonTitle(s))}</h3><span class="meta">${fmtDate(s.start)} → ${fmtDate(s.end)}</span><span class="count" style="font-size:14px;color:var(--dim)">Aucun esprit</span></div></div>`;
        return;
      }
      const st = stats(list);
      const byR = DB.rarities.map(r => ({ r, n: list.filter(x => x.rarity === r.id).length })).filter(x => x.n);
      html += `<div class="panel season has ${isCur ? 'current-s' : ''}" data-href="#/saison/${s.id}">
        <div class="season-top">
          <h3 class="h-display">${esc(seasonTitle(s))}</h3>
          ${isCur ? '<span class="pill live">En cours</span>' : ''}
          <span class="meta">${fmtDate(s.start)} → ${fmtDate(s.end)} · ${esc(s.map)} · ${esc(s.version)}</span>
          <span class="count">${s.sprites.length}<small>${s.sprites.length > 1 ? 'nouveaux' : 'nouveau'}</small></span>
        </div>
        <p>${esc(s.summary)}</p>
        <div class="season-faces">${list.slice(0, 18).map(sp => art(sp)).join('')}${list.length > 18 ? `<span class="pill" style="height:46px">+${list.length - 18}</span>` : ''}</div>
        <div class="rbar">${byR.map(x => `<i style="width:${(x.n / list.length) * 100}%;background:${x.r.color}" title="${esc(x.r.name)} : ${x.n}"></i>`).join('')}</div>
        <div class="small muted" style="margin-top:8px">${list.length} esprit${list.length > 1 ? 's' : ''} disponible${list.length > 1 ? 's' : ''} · variantes obtenues : ${st.ownedF}/${st.forms} (${st.pf} %)</div>
      </div>`;
    });
    return html + '</div>';
  };

  views.saison = function (id) {
    const s = IDX.season[id];
    if (!s) return notFound();
    const list = s.available;
    const st = stats(list);
    const i = s.order;
    const prev = DB.seasons.slice(0, i).reverse().find(x => x.available.length);
    const next = DB.seasons.slice(i + 1).find(x => x.available.length);
    const vids = [...new Set(s.sprites.flatMap(sp => sp.variants.map(v => v.id)))].filter(v => v !== 'base');
    const returning = list.filter(sp => sp.season !== s.id);
    let html = `<section class="season-hero">
      <div class="crumbs"><a href="#/saisons">Saisons</a> › ${esc(s.chapter)} › ${esc(s.label)}</div>
      <h1 class="h-display">${esc(s.name)}</h1>
      <p>${esc(s.summary)}</p>
      <div class="facts">
        ${s.id === DB.current ? '<span class="pill live">En cours</span>' : ''}
        <span class="pill">${fmtDate(s.start)} → ${fmtDate(s.end)}</span>
        <span class="pill">Carte : ${esc(s.map)}</span><span class="pill">${esc(s.version)}</span>
        <span class="pill">${s.sprites.length} nouveaux esprits</span>
        <span class="pill" style="color:var(--ok)">Collection : ${st.owned}/${st.total} · formes ${st.ownedF}/${st.forms}</span>
      </div>
      <div class="season-nav">
        ${prev ? `<a class="btn sm" href="#/saison/${prev.id}">${ICON.left} ${esc(prev.chapter.replace('Chapitre', 'Ch.'))} ${esc(prev.label)}</a>` : ''}
        ${next ? `<a class="btn sm" href="#/saison/${next.id}">${esc(next.chapter.replace('Chapitre', 'Ch.'))} ${esc(next.label)} ${ICON.right}</a>` : ''}
        <a class="btn sm ghost" href="#/esprits?season=${s.id}">Filtrer dans le Dex</a>
      </div>
    </section>`;
    if (vids.length) {
      html += `<div class="section-title"><h2 class="h-display">Formes spéciales de la saison</h2></div>
      <div class="variants-strip">${vids.map(v => `<div class="vchip"><b>${esc(IDX.variant[v].name)} <span class="dim small">· ${esc(IDX.variant[v].name_en)}</span></b><span>${esc(IDX.variant[v].effect)}</span></div>`).join('')}</div>`;
    }
    GROUPS = {};
    const R = id => (IDX.rarity[id] || {}).order || 0;
    const fresh = s.sprites.slice().sort((x, y) => R(y.rarity) - R(x.rarity) || x.num - y.num);
    if (fresh.length) html += rowsSection('new', `Nouveaux esprits <span class="dim small">(${fresh.length})</span>`, 'Arrivés pendant cette saison', fresh);
    if (returning.length) html += rowsSection('back', `Toujours disponibles <span class="dim small">(${returning.length})</span>`, 'Esprits des saisons précédentes encore obtenables', returning);
    VIEW_LIST = fresh.concat(returning).map(x => x.id);
    return html;
  };

  /* Esprits : une ligne par esprit, variantes à cocher avec l'étoile */
  const DEF_F = { q: '', season: 'all', rarity: [], status: 'all', sort: 'season' };
  let F = Object.assign({}, DEF_F, store.get(LS.filters, {}));
  function filtered() {
    const q = norm(F.q).trim();
    const terms = q ? q.split(/\s+/) : [];
    const list = DB.sprites.filter(sp => {
      if (terms.length && !terms.every(t => sp._search.includes(t) || numStr(sp.num).includes(t))) return false;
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
      name: (a, b) => a.name.localeCompare(b.name, 'fr'),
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
    return `<div class="page-head"><div><h1 class="h-display">Les <span class="grad-text">esprits</span></h1>
      <p>Une ligne par esprit avec toutes ses variantes. Touche l'<b class="star-inline">${ICON.star}</b> d'une variante dès que tu l'as obtenue, et la <b class="crown-inline">${ICON.crown}</b> quand l'esprit est maîtrisé (niveau 5). Touche une image pour ouvrir la fiche.</p></div>
      <div class="head-stat" id="headStat">${headStat(stats())}</div></div>
    <div class="panel filters" id="filters">
      <div class="filter-row">
        ${chip('status', 'all', 'Tous')}${chip('status', 'live', 'En jeu maintenant')}${chip('status', 'missing', 'À compléter')}${chip('status', 'complete', 'Complets')}${chip('status', 'mastered', 'Maîtrisés')}${chip('status', 'unmastered', 'Non maîtrisés')}
      </div>
      <div class="filter-row">
        ${DB.rarities.filter(r => DB.sprites.some(s => s.rarity === r.id)).map(r => `<button class="chip ${F.rarity.includes(r.id) ? 'on' : ''}" data-rar="${r.id}" style="--c:${r.color}"><i class="sw"></i>${esc(r.name)}</button>`).join('')}
      </div>
      <div class="filter-row">
        <select class="select" data-fsel="season"><option value="all">Toutes les saisons</option>${DB.seasons.filter(s => s.available.length).slice().reverse().map(s => `<option value="${s.id}" ${F.season === s.id ? 'selected' : ''}>${esc(seasonShort(s.id))} — ${esc(s.name)}</option>`).join('')}</select>
        <select class="select" data-fsel="sort">
          ${[['season', 'Par saison'], ['num', 'Numéro FortDex'], ['name', 'Nom (A → Z)'], ['rarity', 'Rareté'], ['progress', 'Moins complétés']].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>Tri : ${l}</option>`).join('')}
        </select>
        <button class="btn sm ghost" data-reset-filters>Réinitialiser</button>
        <span class="result-count" id="resultCount"></span>
      </div>
    </div>
    <div id="dexResults"></div>`;
  };
  function renderDexResults() {
    const box = $('#dexResults'); if (!box) return;
    const list = filtered();
    GROUPS = {};
    $('#resultCount').textContent = `${list.length} esprit${list.length > 1 ? 's' : ''}${F.q ? ` pour « ${F.q} »` : ''}`;
    if (!list.length) { box.innerHTML = `<div class="empty"><b>Aucun esprit trouvé</b>Essaie d'autres filtres ou une autre recherche.</div>`; VIEW_LIST = []; return; }
    if (F.sort === 'season') {
      const by = {};
      list.forEach(sp => (by[sp.season] = by[sp.season] || []).push(sp));
      const order = DB.seasons.slice().reverse().filter(s => by[s.id]);
      box.innerHTML = order.map(s => rowsSection(s.id, esc(seasonTitle(s)), `${fmtDate(s.start)} → ${fmtDate(s.end)} · ${esc(s.map)} · ${esc(s.version)}`, by[s.id], s.id === DB.current ? '<span class="pill live">En cours</span>' : '')).join('');
      VIEW_LIST = order.flatMap(s => GROUPS[s.id]);
    } else {
      box.innerHTML = rowsSection('all', 'Résultats', '', list);
      VIEW_LIST = list.map(s => s.id);
    }
  }

  views.collection = function () {
    const st = stats();
    const C = 2 * Math.PI * 80;
    const seasonRows = DB.seasons.filter(s => s.sprites.length).map(s => { const x = stats(s.sprites); return `<div class="bar-row" data-href="#/esprits?season=${s.id}"><span class="lbl">${esc(s.chapter.replace('Chapitre', 'Ch.'))} · ${esc(s.label)}<small>${esc(s.name)}</small></span><div class="track"><i style="width:${x.pf}%"></i></div><span class="v">${x.ownedF}/${x.forms}</span></div>`; }).join('');
    const rarRows = DB.rarities.map(r => { const l = DB.sprites.filter(s => s.rarity === r.id); if (!l.length) return ''; const x = stats(l); return `<div class="bar-row" data-href="#/esprits?rarity=${r.id}"><span class="lbl">${esc(r.name)}</span><div class="track"><i style="width:${x.pf}%;--c:${r.color};background:${r.color}"></i></div><span class="v">${x.ownedF}/${x.forms}</span></div>`; }).join('');
    const varRows = DB.variants.map(v => {
      const l = DB.sprites.filter(s => s.variants.some(x => x.id === v.id)); if (!l.length) return '';
      const own = l.filter(s => entry(s.id).forms[v.id]).length;
      return `<div class="bar-row"><span class="lbl">${esc(v.name)}</span><div class="track"><i style="width:${pct(own, l.length)}%"></i></div><span class="v">${own}/${l.length}</span></div>`;
    }).join('');
    const cur = IDX.season[DB.current];
    const missingCur = cur ? cur.available.filter(s => !isComplete(s)) : [];
    GROUPS = {};
    return `<div class="page-head"><div><h1 class="h-display">Ma <span class="grad-text">collection</span></h1><p>Chaque étoile cochée dans la page Esprits compte ici. Ta progression reste sur cet appareil : exporte-la pour la sauvegarder ou la transférer entre ton PC et ton téléphone.</p></div></div>
    <div class="coll-top">
      <div class="panel ring-card">
        <div class="ring"><svg viewBox="0 0 190 190"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34dcff"/><stop offset="1" stop-color="#1240ff"/></linearGradient></defs><circle class="bg" cx="95" cy="95" r="80"/><circle class="fg" cx="95" cy="95" r="80" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - st.p / 100)}"/></svg>
          <div class="val"><b>${st.pf}%</b><span>${st.ownedF} / ${st.forms} variantes</span></div></div>
        <div class="facts-grid" style="width:100%">
          <div class="fact"><small>Esprits obtenus</small><b>${st.owned} / ${st.total}</b></div>
          <div class="fact"><small>Maîtrisés</small><b>${st.mastered}</b></div>
          <div class="fact"><small>Esprits complets</small><b>${st.complete}</b></div>
          <div class="fact"><small>Esprits %</small><b>${st.p} %</b></div>
        </div>
      </div>
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Variantes par saison</h3>${seasonRows}</div>
    </div>
    <div class="two-col section" style="margin-top:16px">
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Variantes par rareté</h3>${rarRows}</div>
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Par type de variante</h3>${varRows}</div>
    </div>
    ${missingCur.length ? `<div class="section">${rowsSection('todo', 'À compléter cette saison', 'Esprits en jeu dont il te manque au moins une variante', missingCur)}</div>` : ''}
    <section class="section"><div class="panel tools">
      <p><b>Sauvegarde.</b> Exporte ta collection dans un fichier (ou dans le presse-papiers sur Android), puis importe-la sur un autre appareil.</p>
      <button class="btn primary" data-act="export">${ICON.download} Exporter</button>
      <button class="btn" data-act="import">${ICON.upload} Importer un fichier</button>
      <button class="btn" data-act="paste">Coller une sauvegarde</button>
      <button class="btn danger" data-act="reset" style="margin-left:auto">Tout réinitialiser</button>
    </div></section>`;
  };

  views.guide = function () {
    const g = DB.guide || {};
    const variantsBySeason = DB.seasons.filter(s => s.sprites.length).map(s => {
      const v = [...new Set(s.sprites.flatMap(sp => sp.variants.map(x => x.id)))];
      return { s, v };
    });
    return `<div class="page-head"><div><h1 class="h-display">Le <span class="grad-text">guide</span></h1><p>Tout comprendre aux esprits : leur fonctionnement selon les époques, la progression, la poussière d'esprit et les formes spéciales.</p></div></div>
    <div class="guide">
      <nav class="panel toc"><a href="#g-intro" data-anchor>Qu'est-ce qu'un esprit ?</a><a href="#g-c6" data-anchor>Chapitre 6 : sanctuaires</a><a href="#g-c7" data-anchor>Chapitre 7 : collection</a><a href="#g-xp" data-anchor>Niveaux et XP</a><a href="#g-dust" data-anchor>Poussière d'esprit</a><a href="#g-forms" data-anchor>Formes spéciales</a><a href="#g-codes" data-anchor>Codes de triche</a><a href="#g-tips" data-anchor>Astuces</a></nav>
      <div>
        <section class="panel gsec" id="g-intro"><h2 class="h-display">Qu'est-ce qu'un esprit ?</h2>
          <p>Les esprits (<i>Sprites</i> en anglais) sont de petites créatures magiques apparues sur l'île au lancement du Chapitre 6, le 1<sup>er</sup> décembre 2024. Elles errent sur la carte, se cachent dans certains contenants et offrent des effets uniques : mobilité, soins, butin, combat…</p>
          <p>Le FortDex les classe par saison d'apparition et suit leur disponibilité : un esprit « retiré » n'est plus obtenable en jeu, un esprit « disponible » l'est dans la saison en cours.</p></section>
        <section class="panel gsec" id="g-c6"><h2 class="h-display">Chapitre 6 : esprits élémentaires et sanctuaires</h2>
          <ul><li>Les esprits de <b>l'eau</b> et de <b>l'air</b> fuient quand on les approche. Une fois attrapés, ils se portent dans le dos et s'utilisent 3 fois avant de devenir des fantômes d'esprit.</li>
          <li>Les déposer dans un <b>sanctuaire d'esprit</b> les libère et donne du butin épique ainsi qu'une <b>faveur</b> liée à leur élément.</li>
          <li>L'esprit de <b>la terre</b> ne bouge pas : offre-lui une arme et il rend une arme légendaire aléatoire.</li>
          <li>Saison Super : les esprits <b>Ruée</b> (3 utilisations) et <b>Superman</b> (75 tirs laser).</li></ul></section>
        <section class="panel gsec" id="g-c7"><h2 class="h-display">Chapitre 7 et après : la collection</h2>
          <ul><li>Depuis la Saison 3 du Chapitre 7, les esprits s'<b>équipent</b> dans un emplacement dédié (ils remplacent l'accessoire de dos) et donnent un effet passif. Tu peux en porter jusqu'à 5 de plus dans l'inventaire, mais seul l'esprit équipé est actif.</li>
          <li><b>Extraction</b> : via une zone d'extraction (caisse d'extraction), un extracteur portable ou une Victoire royale. L'esprit est alors débloqué <b>définitivement</b> dans ta collection et rapporte de la poussière d'esprit.</li>
          <li>Être éliminé ou quitter la partie fait perdre les esprits non extraits et ramène l'esprit équipé au niveau 1.</li>
          <li>Badges de collection : <b>1<sup>re</sup> édition</b> (trouvé naturellement, dans un coffre, sur un boss ou un PNJ — les échanges ne comptent pas) et <b>Victoire royale</b> (gagner avec l'esprit équipé).</li>
          <li>Saisons 3 et 4 : un esprit rare de départ au choix parmi trois. Infinite : l'esprit Nox est offert à la connexion.</li></ul></section>
        <section class="panel gsec" id="g-xp"><h2 class="h-display">Niveaux et XP</h2>
          <p>Chaque esprit commence au niveau 1 et peut atteindre le niveau 5, synonyme de <b>maîtrise</b>.</p>
          <table class="table"><tr><th>Palier</th><th>XP requise</th></tr>${(g.xp || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${fmtNum(b)} XP</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${fmtNum((g.xp || []).reduce((s, x) => s + x[1], 0))} XP</b></td></tr></table>
          <table class="table" style="margin-top:14px"><tr><th>Action</th><th>Gain</th></tr>${(g.xp_sources || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></section>
        <section class="panel gsec" id="g-dust"><h2 class="h-display">Poussière d'esprit</h2>
          <p>Monnaie gagnée en extrayant des esprits (à partir de 500, selon la rareté et le niveau) et via les récompenses de maîtrise. Elle sert dans les <b>stations de poussière</b> près des zones d'extraction et à ré-invoquer depuis le salon un esprit déjà débloqué.</p>
          <table class="table"><tr><th>Service</th><th>Coût</th></tr><tr><td>Invocation tier mythique</td><td>1 000</td></tr><tr><td>Invocation tier légendaire</td><td>2 500</td></tr><tr><td>Amélioration Commun → Inhabituel</td><td>250</td></tr><tr><td>Amélioration Inhabituel → Rare</td><td>500</td></tr><tr><td>Amélioration Rare → Épique</td><td>1 000</td></tr><tr><td>Amélioration Épique → Légendaire</td><td>2 000</td></tr></table>
          <p class="small muted">Maîtriser un esprit divise par deux son coût d'invocation. Les formes spéciales coûtent plus cher à invoquer.</p></section>
        <section class="panel gsec" id="g-forms"><h2 class="h-display">Formes spéciales</h2>
          ${variantsBySeason.map(({ s, v }) => v.length > 1 ? `<h3 class="h-display" style="font-size:16px;color:var(--cyan);margin:16px 0 6px">${esc(s.chapter)} · ${esc(s.label)} — ${esc(s.name)}</h3><table class="table">${v.filter(x => x !== 'base').map(x => `<tr><td style="width:200px"><b>${esc(IDX.variant[x].name)}</b><br><span class="dim small">${esc(IDX.variant[x].name_en)}</span></td><td>${esc(IDX.variant[x].effect)}</td></tr>`).join('')}</table>` : '').join('')}</section>
        <section class="panel gsec" id="g-codes"><h2 class="h-display">Codes de triche (Chapitre 7 · Saison 4)</h2>
          <p>Pendant la saison Système hacké, certains esprits s'obtenaient en tapant un code dans le salon :</p>
          <table class="table"><tr><th>Code</th><th>Récompense</th></tr>
          ${[['JonesyIsGolden', 'Esprit Jonesy (Or)'], ['GottaGoFast', 'Esprit Sonic (Maître de la triche)'], ['IWannaFlyHigh', 'Esprit Tails (Maître de la triche)'], ['8BitBlast', 'Esprit 8-Bit (Maître de la triche)'], ['Born2Play', 'Esprit Aventure (Maître de la triche)'], ['Play4All', 'Esprit Jonesy (Maître de la triche)'], ['GatherAndCraft', 'Esprit Buisson (Maître de la triche), après les quêtes associées']].map(([c, r]) => `<tr><td><code>${c}</code></td><td>${r}</td></tr>`).join('')}</table>
          <p class="small muted">Saison terminée : ces codes ne sont plus actifs.</p></section>
        <section class="panel gsec" id="g-tips"><h2 class="h-display">Astuces</h2>
          <ul><li>Les coffres à esprits garantissent un esprit (la forme reste aléatoire). Les zones autour des points d'extraction sont plus riches.</li>
          <li>Les formes <b>Coin-coin</b> et l'esprit <b>Specks</b> partagent leur XP : idéal pour monter plusieurs esprits à la fois.</li>
          <li>Dans la page Esprits, touche la couronne d'un esprit quand il atteint le niveau 5 (maîtrise), et l'étoile de chaque variante obtenue : ta progression par saison, par rareté et par type de variante se met à jour toute seule.</li>
          <li>Raccourcis clavier (Windows) : <code>Ctrl K</code> ou <code>/</code> pour chercher, <code>←</code> <code>→</code> pour passer d'une fiche à l'autre, <code>Échap</code> pour fermer.</li></ul></section>
      </div>
    </div>`;
  };

  views.parametres = function () {
    const u = Platform.state;
    const plat = { windows: 'Windows', android: 'Android', web: 'Navigateur web' }[Platform.kind];
    return `<div class="page-head"><div><h1 class="h-display">Réglages</h1><p>Mises à jour, préférences et informations sur FortDex.</p></div></div>
    <div class="settings">
      <div class="panel setting"><h3 class="h-display">Application</h3>
        <div class="kv"><span>Version</span><b>${esc(Platform.version)}</b></div>
        <div class="kv"><span>Plateforme</span><b>${plat}</b></div>
        ${(() => { const r = store.get('fortdex.reg', {}); const n = r.install || r.visit; return n ? `<div class="kv"><span>${r.install ? 'Installation' : 'Visiteur'}</span><b>n° ${fmtNum(n)}</b></div>` : ''; })()}
        <div class="kv"><span>Mises à jour</span><b id="updState">${updText(u)}</b></div>
        <div class="btns">${Platform.kind !== 'web' ? `<button class="btn primary" data-act="check-update">${ICON.refresh} Rechercher une mise à jour</button>` : ''}
          ${(u.status === 'available' || u.status === 'ready') ? `<button class="btn" data-act="install-update">${u.status === 'ready' ? 'Redémarrer et installer' : 'Installer la mise à jour'}</button>` : ''}</div>
        <p class="small dim" style="margin-top:12px">${Platform.kind === 'windows' ? "FortDex vérifie GitHub au démarrage puis toutes les 4 h, télécharge la mise à jour en arrière-plan et l'installe au redémarrage." : Platform.kind === 'android' ? "FortDex vérifie GitHub à chaque ouverture et te propose d'installer la nouvelle version en un geste." : 'La version web est toujours à jour.'}</p>
      </div>
      <div class="panel setting"><h3 class="h-display">Base des esprits</h3>
        <div class="kv"><span>Esprits</span><b>${DB.sprites.length}</b></div>
        <div class="kv"><span>Version des données</span><b>${esc(DB.dataVersion)}</b></div>
        <div class="kv"><span>Dernière mise à jour</span><b>${fmtDate(DB.updated)}</b></div>
        <div class="btns"><button class="btn" data-act="refresh-data">${ICON.refresh} Actualiser maintenant</button></div>
        <p class="small dim" style="margin-top:12px">La liste des esprits se met à jour toute seule depuis GitHub, sans réinstaller l'application, dès qu'un nouvel esprit est ajouté.</p>
      </div>
      <div class="panel setting"><h3 class="h-display">Préférences</h3>
        <div class="switch"><span>Noms des esprits<small>Comme dans le jeu : choisis la langue de ton jeu Fortnite.</small></span>
          <div class="seg lang-seg"><button data-lang="fr" class="${!EN() ? 'on' : ''}">Français</button><button data-lang="en" class="${EN() ? 'on' : ''}">English</button></div></div>
        <label class="switch"><span>Afficher aussi l'autre nom<small>${EN() ? 'Le nom français sous le nom anglais.' : 'Le nom anglais sous le nom français.'}</small></span><input type="checkbox" data-pref="showEn" ${PREFS.showEn ? 'checked' : ''}></label>
        <label class="switch"><span>Réduire les animations<small>Interface plus sobre et plus rapide.</small></span><input type="checkbox" data-pref="reduceMotion" ${PREFS.reduceMotion ? 'checked' : ''}></label>
        <label class="switch"><span>Compteur anonyme<small>À la première ouverture, FortDex envoie un identifiant aléatoire (aucune donnée personnelle) pour compter les installations et les visites.</small></span><input type="checkbox" data-pref="stats" ${PREFS.stats ? 'checked' : ''}></label>
        ${Platform.kind === 'android' ? `<label class="switch"><span>Vérifier les mises à jour au démarrage<small>Recommandé.</small></span><input type="checkbox" data-pref="autoUpdate" ${PREFS.autoUpdate ? 'checked' : ''}></label>` : ''}
      </div>
      <div class="panel setting"><h3 class="h-display">Télécharger FortDex</h3>
        <div class="downloads">
          <button class="btn" data-dl="exe">${ICON.windows} Windows</button>
          <button class="btn" data-dl="apk">${ICON.android} Android (APK)</button>
          <button class="btn" data-link="https://primesyntaxtiktok.github.io/FORTDEX/">${ICON.globe} Version web</button>
          <button class="btn ghost" data-link="https://github.com/${Platform.repo}">${ICON.github} GitHub</button>
        </div>
      </div>
      <div class="panel setting" style="grid-column:1/-1"><h3 class="h-display">À propos</h3>
        <p class="legal">FortDex est une application de fan, gratuite et non officielle. Elle n'est ni affiliée, ni sponsorisée, ni approuvée par Epic Games. Fortnite, les esprits et leurs visuels sont des marques et créations d'Epic Games, Inc. Données compilées à partir du <a href="#" data-link="https://fortnite.weirdgloop.org/w/Sprites" style="color:var(--cyan)">Fortnite Wiki</a> (CC BY-NC-SA) et de la presse spécialisée. Police Exo 2 sous licence SIL OFL.</p>
      </div>
    </div>`;
  };

  const LF = { status: 'all', cat: 'all' };
  views.leaks = function () {
    const all = allLeaks().filter(l => (LF.status === 'all' || l.status === LF.status) && (LF.cat === 'all' || l.category === LF.cat));
    const cats = [...new Set(allLeaks().map(l => l.category))].sort((a, b) => a.localeCompare(b, 'fr'));
    const groups = [
      ['Prochainement', 'Date de sortie estimée', all.filter(l => l.status === 'upcoming' && l.eta).sort(byEta)],
      ['À venir, date inconnue', 'Trouvé ou annoncé, mais sans date', all.filter(l => l.status === 'upcoming' && !l.eta)],
      ['En suspens', 'Présent dans les fichiers depuis longtemps, jamais sorti', all.filter(l => l.status === 'waiting').sort((a, b) => String(b.leaked).localeCompare(String(a.leaked)))],
      ['Déjà sortis', 'Leaks qui se sont confirmés', all.filter(l => l.status === 'released').sort((a, b) => byEta(b, a))],
      ['Abandonnés ou contredits', '', all.filter(l => l.status === 'scrapped')],
    ];
    const chip = (val, label) => `<button class="chip ${LF.status === val ? 'on' : ''}" data-lf="${val}">${esc(label)}</button>`;
    return `<div class="page-head"><div><h1 class="h-display">Les <span class="grad-text">leaks</span></h1>
      <p>Esprits, variantes, événements et nouveautés repérés avant leur annonce, avec une date de sortie probable quand elle est connue.</p></div></div>
    <div class="panel leak-notice">
      <b>Infos non officielles.</b> Elles viennent de dataminers (HYPEX, ShiinaBR, blortzen…) qui analysent les fichiers des mises à jour. Rien n'est garanti tant qu'Epic ne l'a pas annoncé : un contenu peut changer, être repoussé ou abandonné. FortDex ne déchiffre pas le jeu lui-même : il rassemble ce qui a déjà été publié et cite chaque source. Liste mise à jour le ${fmtDate(DB.updated)}.
      <details class="legend-box"><summary>Comprendre les badges de fiabilité</summary><div class="legend">${Object.keys(CONF).map(k => `<span class="lg">${confBadge({ confidence: k })}<small>${esc(CONF_HELP[k])}</small></span>`).join('')}</div></details>
    </div>
    <div class="panel filters">
      <div class="filter-row">${chip('all', 'Tous')}${chip('upcoming', 'À venir')}${chip('waiting', 'En suspens')}${chip('released', 'Sortis')}${chip('scrapped', 'Abandonnés')}</div>
      <div class="filter-row"><select class="select" data-lsel="cat"><option value="all">Toutes les catégories</option>${cats.map(c => `<option ${LF.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><span class="result-count">${all.length} info${all.length > 1 ? 's' : ''}</span></div>
    </div>
    ${groups.filter(g => g[2].length).map(([h, sub, l]) => `<section class="lgroup"><h2 class="h-display">${esc(h)} <small>${l.length}</small></h2>${sub ? `<p class="dim small lsub">${esc(sub)}</p>` : ''}<div class="leaks">${l.map(leakCard).join('')}</div></section>`).join('') || '<div class="empty"><b>Aucun leak</b>Change de filtre.</div>'}`;
  };

  function notFound() { return `<div class="empty"><b>Page introuvable</b><a class="btn" href="#/">Retour à l'accueil</a></div>`; }
  function fmtDate(iso) { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }

  /* ───────────── Fiche détaillée ───────────── */
  let VIEW_LIST = [];
  let openId = null, selVariant = null;

  function detailHtml(sp) {
    const e = entry(sp.id);
    const v = sp.variants.find(x => x.id === selVariant) || sp.variants[0];
    const rel = sp.related && IDX.sprite[sp.related];
    const live = isLive(sp);
    const spLeaks = allLeaks().filter(l => (l.sprites || []).includes(sp.id) && l.status !== 'released');
    const avail = sp.seasons.map(id => `<a class="pill" href="#/saison/${id}" data-closeafter>${esc(seasonShort(id))}</a>`).join('');
    const list = VIEW_LIST.length ? VIEW_LIST : DB.sprites.map(s => s.id);
    const i = list.indexOf(sp.id);
    const prev = i > 0 ? IDX.sprite[list[i - 1]] : null, next = i >= 0 && i < list.length - 1 ? IDX.sprite[list[i + 1]] : null;
    return `<button class="icon-btn modal-close" data-close title="Fermer (Échap)">${ICON.close}</button>
    <div class="detail">
      <div class="detail-art">
        ${art(sp, v.img || sp.img)}
        <div class="vsel"><span class="vname">${esc(vLabel(sp, v))}${v.img ? '' : sp.variants.length > 1 ? ' <span class="dim">(visuel indisponible)</span>' : ''}</span>${starBtn(sp, v, !!e.forms[v.id], 'big')}</div>
        ${sp.variants.length > 1 ? `<div class="vthumbs">${sp.variants.map(x => `<button class="vthumb ${x.id === v.id ? 'sel' : ''}" data-variant="${x.id}" title="${esc(vLabel(sp, x))}">${e.forms[x.id] ? `<span class="tick">${ICON.star}</span>` : ''}${art(sp, x.img || sp.img)}</button>`).join('')}</div>` : ''}
        ${sp.variants.length > 1 && v.id !== 'base' ? `<div class="vchip"><b>${esc(vLabel(sp, v))}</b><span>${esc(vBonus(v))}</span>${v.cost ? `<small class="dim">${EN() ? 'Summon cost' : "Coût d'invocation"} : ${fmtNum(v.cost)}</small>` : ''}</div>` : ''}
      </div>
      <div class="detail-info">
        <div class="detail-head">
          ${crownBtn(sp, 'big')}
          <div><div class="num">${numStr(sp.num)}</div><h2 class="h-display">${esc(spName(sp))}</h2>${PREFS.showEn && spAlt(sp) && spAlt(sp) !== spName(sp) ? `<div class="en">${esc(spAlt(sp))}</div>` : ''}</div>
        </div>
        <div class="tags">${rarityPill(sp.rarity)}${live ? '<span class="pill live">Disponible en jeu</span>' : `<span class="pill">Retiré${sp.vaulted ? ' depuis ' + esc(seasonShort(sp.vaulted)) : ''}</span>`}${(sp.tags || []).map(t => `<span class="pill">${esc(t)}</span>`).join('')}</div>
        <div class="block"><h4>Effet</h4><p>${esc(spEffect(sp))}</p></div>
        <div class="block"><h4>Comment l'obtenir</h4><ul>${EN() && sp.location_en ? `<li>${esc(sp.location_en)}</li>` : ''}${(sp.obtain || []).map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>
        <div class="facts-grid">
          <div class="fact"><small>Apparition</small><b>${esc(seasonShort(sp.season))}</b></div>
          <div class="fact"><small>Ajouté</small><b>${esc(sp.date || '—')}</b></div>
          <div class="fact"><small>Coût d'invocation</small><b>${sp.cost ? fmtNum(sp.cost) + ' poussière' : '—'}</b></div>
          <div class="fact"><small>Variantes</small><b>${sp.variants.length}</b></div>
        </div>
        <div class="block"><h4>Disponible pendant</h4><div class="tags">${avail}</div></div>
        ${spLeaks.length ? `<div class="block"><h4>Leaks</h4><ul>${spLeaks.map(l => `<li><a href="#/leaks" class="lk">${esc(l.title)}</a> — ${esc(l.summary)}</li>`).join('')}</ul></div>` : ''}
        ${rel ? `<div class="block"><h4>Autre version</h4><button class="btn sm" data-open="${rel.id}">${esc(spName(rel))} · ${esc(seasonShort(rel.season))} ${ICON.right}</button></div>` : ''}
        <div class="collect-box">
          <b>Variantes obtenues</b> <span class="muted small">— ${ownedForms(sp)}/${sp.variants.length}</span>
          <div class="forms">${sp.variants.map(x => `<button class="form-toggle star ${e.forms[x.id] ? 'on' : ''}" data-form="${x.id}">${e.forms[x.id] ? ICON.star : ICON.starO}${esc(vLabel(sp, x))}</button>`).join('')}</div>
          <div class="collect-actions">
            <button class="form-toggle crownt ${e.mastered ? 'on' : ''}" data-crown="${sp.id}">${ICON.crown}${e.mastered ? 'Maîtrisé (niveau 5)' : 'Pas encore maîtrisé'}</button>
            ${sp.variants.length > 1 ? `<button class="btn sm ghost" data-act="all-forms">Toutes obtenues</button><button class="btn sm ghost" data-act="no-forms">Tout retirer</button>` : ''}
          </div>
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
    if (keepVariant) panel.scrollTop = st; else panel.scrollTop = 0;
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; openId = null; $('#modalPanel').innerHTML = ''; refreshViewSoft(); }
  function refreshViewSoft() {
    if (['esprits', 'saison'].includes(ROUTE.name)) { $$('.srow').forEach(r => syncSprite(r.dataset.sid)); syncGroups(); }
    else if (['home', 'collection', 'saisons'].includes(ROUTE.name)) render(true);
  }

  function dialog(html) { openId = null; $('#modalPanel').innerHTML = `<button class="icon-btn modal-close" data-close>${ICON.close}</button><div class="dialog">${html}</div>`; $('#modal').hidden = false; }

  /* ───────────── Routeur ───────────── */
  let ROUTE = { name: 'home' };
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'home', arg: parts[1] ? decodeURIComponent(parts[1]) : null, params: new URLSearchParams(qs || '') };
  }
  function render(keepScroll) {
    const r = parseHash();
    if (r.name === 'esprit') { if (!ROUTE.rendered) { ROUTE = { name: 'esprits', rendered: true }; draw('esprits'); } openDetail(r.arg); return; }
    ROUTE = Object.assign(r, { rendered: true });
    draw(r.name, r.arg, r.params, keepScroll);
  }
  function draw(name, arg, params, keepScroll) {
    const view = $('#view');
    const fn = views[name] || notFound;
    const st = view.scrollTop;
    view.innerHTML = fn(arg, params && [...params.keys()].length ? params : null);
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === (name === 'saison' ? 'saisons' : name)));
    if (name === 'esprits') { renderDexResults(); const gs = $('#globalSearch'); if (document.activeElement !== gs) gs.value = F.q; }
    else if (name !== 'saison') VIEW_LIST = [];
    view.scrollTop = keepScroll ? st : 0;
  }

  /* ───────────── Événements ───────────── */
  function onClick(ev) {
    const t = ev.target;
    const star = t.closest('[data-star]');
    if (star) {
      ev.preventDefault();
      const id = star.dataset.star, vid = star.dataset.v;
      toggleForm(id, vid);
      const on = !!entry(id).forms[vid];
      if (openId === id) { selVariant = vid; openDetail(id, true); }
      syncSprite(id); syncGroups();
      const b = (openId === id && $('#modalPanel .vstar.big')) || $(`[data-tile="${id}|${vid}"] .vstar`);
      if (b && on) { b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 420); }
      celebrate(id, on);
      return;
    }
    const crown = t.closest('[data-crown]');
    if (crown) {
      ev.preventDefault();
      const id = crown.dataset.crown;
      const e = ensure(id); e.mastered = !e.mastered; if (!e.mastered) delete e.mastered; saveColl();
      if (openId === id) openDetail(id, true);
      syncSprite(id); syncGroups();
      const b = (openId === id && $('#modalPanel .crown.big')) || $(`.srow[data-sid="${id}"] .crown`);
      if (b && e.mastered) { b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 420); toast(`${spName(IDX.sprite[id])} maîtrisé !`, 'ok'); }
      return;
    }
    const open = t.closest('[data-open]');
    if (open) { ev.preventDefault(); openDetail(open.dataset.open, false, open.dataset.ov); return; }
    const lg = t.closest('[data-lang]');
    if (lg) { PREFS.lang = lg.dataset.lang; savePrefs(); render(true); toast(EN() ? 'Sprite names now match the English game.' : 'Noms des esprits en français, comme dans le jeu.', 'ok'); return; }
    const lf = t.closest('[data-lf]');
    if (lf) { LF.status = lf.dataset.lf; render(true); return; }
    const href = t.closest('[data-href]');
    if (href && !t.closest('a')) { location.hash = href.dataset.href; return; }
    const link = t.closest('[data-link]');
    if (link) { ev.preventDefault(); Platform.openExternal(link.dataset.link); return; }
    const anchor = t.closest('[data-anchor]');
    if (anchor) { ev.preventDefault(); const el = document.querySelector(anchor.getAttribute('href')); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; }
    if (t.closest('[data-close]')) { closeModal(); return; }
    if (t.closest('[data-closeafter]')) { closeModal(); return; }

    // filtres
    const f = t.closest('[data-f]');
    if (f) { F[f.dataset.f] = f.dataset.v; saveFilters(); $$(`[data-f="${f.dataset.f}"]`).forEach(b => b.classList.toggle('on', b === f)); renderDexResults(); return; }
    const rar = t.closest('[data-rar]');
    if (rar) { const id = rar.dataset.rar; F.rarity = F.rarity.includes(id) ? F.rarity.filter(x => x !== id) : F.rarity.concat(id); rar.classList.toggle('on'); saveFilters(); renderDexResults(); return; }
    if (t.closest('[data-reset-filters]')) { F = Object.assign({}, DEF_F, { rarity: [] }); saveFilters(); $('#globalSearch').value = ''; draw('esprits'); return; }

    // fiche
    const vt = t.closest('[data-variant]');
    if (vt) { selVariant = vt.dataset.variant; openDetail(openId, true); return; }
    const ft = t.closest('[data-form]');
    if (ft && openId) { const id = openId; toggleForm(id, ft.dataset.form); const on = !!entry(id).forms[ft.dataset.form]; if (on) selVariant = ft.dataset.form; openDetail(id, true); syncSprite(id); syncGroups(); celebrate(id, on); return; }
    const act = t.closest('[data-act]');
    if (act) { action(act.dataset.act, act); return; }
    const dl = t.closest('[data-dl]');
    if (dl) { download(dl.dataset.dl); return; }
  }
  function celebrate(id, on) {
    if (!on) return;
    const sp = IDX.sprite[id];
    if (sp && isComplete(sp) && sp.variants.length > 1) toast(`${spName(sp)} complet : toutes ses variantes sont obtenues !`, 'ok');
  }
  function saveFilters() { store.set(LS.filters, F); }

  async function action(a) {
    const sp = openId && IDX.sprite[openId];
    switch (a) {
      case 'all-forms': setAllForms(openId, true); openDetail(openId, true); syncSprite(openId); syncGroups(); celebrate(openId, true); break;
      case 'no-forms': setAllForms(openId, false); openDetail(openId, true); syncSprite(openId); syncGroups(); break;
      case 'export': exportColl(); break;
      case 'import': $('#importFile').click(); break;
      case 'paste': dialog(`<h2 class="h-display">Coller une sauvegarde</h2><p class="muted">Colle ici le texte exporté depuis un autre appareil.</p><textarea class="json" id="pasteBox" placeholder='{"app":"FortDex",...}'></textarea><div class="row-btns"><button class="btn" data-close>Annuler</button><button class="btn primary" data-act="paste-ok">Importer</button></div>`); break;
      case 'paste-ok': importColl($('#pasteBox').value); break;
      case 'copy-export': try { await navigator.clipboard.writeText($('#exportBox').value); toast('Copié dans le presse-papiers.', 'ok'); } catch (e) { $('#exportBox').select(); document.execCommand('copy'); toast('Copié.', 'ok'); } break;
      case 'reset': dialog(`<h2 class="h-display">Tout réinitialiser ?</h2><p class="muted">Toutes tes variantes obtenues et tes esprits maîtrisés seront effacés de cet appareil. Pense à exporter une sauvegarde avant.</p><div class="row-btns"><button class="btn" data-close>Annuler</button><button class="btn danger" data-act="reset-ok">Effacer ma collection</button></div>`); break;
      case 'reset-ok': COLL = { v: 1, sprites: {} }; saveColl(); closeModal(); render(); toast('Collection réinitialisée.'); break;
      case 'check-update': Platform.check(true); break;
      case 'install-update': Platform.install(); break;
      case 'update-later': closeModal(); break;
      case 'refresh-data': refreshRemote(true); break;
    }
    void sp;
  }

  function exportPayload() { return JSON.stringify({ app: 'FortDex', format: 1, exported: new Date().toISOString(), collection: COLL }, null, 1); }
  function exportColl() {
    const txt = exportPayload();
    if (Platform.kind === 'android') {
      dialog(`<h2 class="h-display">Exporter ma collection</h2><p class="muted">Copie ce texte et garde-le (notes, message à toi-même…). Colle-le ensuite dans « Coller une sauvegarde » sur l'autre appareil.</p><textarea class="json" id="exportBox" readonly>${esc(txt)}</textarea><div class="row-btns"><button class="btn primary" data-act="copy-export">Copier</button></div>`);
      return;
    }
    const blob = new Blob([txt], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fortdex-collection-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Sauvegarde exportée.', 'ok');
  }
  function importColl(text) {
    try {
      const d = JSON.parse(text);
      const c = d.collection || d;
      if (!c || typeof c.sprites !== 'object') throw new Error('format');
      const known = Object.keys(c.sprites).filter(id => IDX.sprite[id]).length;
      COLL = { v: 1, sprites: c.sprites, updated: c.updated };
      saveColl(); closeModal(); render();
      toast(`Collection importée (${known} esprits).`, 'ok');
    } catch (e) { toast('Fichier de sauvegarde invalide.', 'err'); }
  }

  async function download(kind) {
    try {
      const rel = await Platform.latestRelease();
      const url = Platform.assetUrl(rel, kind === 'apk' ? /\.apk$/i : /\.exe$/i) || rel.html_url;
      Platform.openExternal(url);
    } catch (e) { Platform.openExternal(`https://github.com/${Platform.repo}/releases/latest`); }
  }

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 3600);
  }

  /* ───────────── Mises à jour (UI) ───────────── */
  function updText(u) {
    switch (u.status) {
      case 'checking': return 'Recherche…';
      case 'available': return `Version ${esc(u.version)} disponible`;
      case 'downloading': return `Téléchargement… ${u.percent || 0} %`;
      case 'ready': return `Version ${esc(u.version)} prête`;
      case 'installing': return "Installation…";
      case 'permission': return 'Autorisation requise';
      case 'uptodate': return 'À jour ✓';
      case 'error': return 'Erreur';
      default: return Platform.kind === 'web' ? 'Toujours à jour' : 'Automatiques';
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
      b.innerHTML = `<span>Mise à jour de FortDex en cours…</span><div class="bar"><i style="width:${u.percent || 0}%"></i></div><span>${u.percent || 0} %</span>`;
      const p = $('#dlProgress'); if (p) p.style.width = (u.percent || 0) + '%';
    } else if (u.status === 'ready') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} est prêt à être installé.</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Redémarrer maintenant</button>`;
    } else if (u.status === 'available' && Platform.kind === 'android') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} est disponible.</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Mettre à jour</button>`;
      if (lastAndroidPrompt !== u.version && $('#modal').hidden) {
        lastAndroidPrompt = u.version;
        dialog(`<h2 class="h-display">Mise à jour <span class="grad-text">${esc(u.version)}</span></h2><p class="muted">Une nouvelle version de FortDex est disponible. Tu passes de la ${esc(Platform.version)} à la ${esc(u.version)}.</p>${u.notes ? `<div class="notes">${esc(u.notes)}</div>` : ''}<div class="progress"><i id="dlProgress"></i></div><div class="row-btns"><button class="btn" data-act="update-later">Plus tard</button><button class="btn primary" data-act="install-update">${ICON.download} Mettre à jour</button></div>`);
      }
    } else if (u.status === 'permission') {
      b.hidden = false;
      b.innerHTML = `<span>Autorise FortDex à installer des applications, puis reviens et appuie sur « Mettre à jour ».</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Réessayer</button>`;
    } else if (u.status === 'installing') {
      b.hidden = false; b.innerHTML = `<span>Ouverture de l'installateur Android…</span>`;
    } else {
      b.hidden = true;
      if (u.manual && u.status === 'uptodate') toast(`FortDex est à jour (${Platform.version}).`, 'ok');
      if (u.manual && u.status === 'error') toast(u.message || 'Erreur de mise à jour.', 'err');
    }
  }

  function updateLeakCount() {
    const el = $('#navLeakCount'); if (!el) return;
    const n = upcomingLeaks().length;
    el.textContent = n; el.hidden = !n;
  }

  /* Compteur anonyme : une seule fois par appareil (installation) ou par navigateur (visite du site). */
  function anonId() {
    let id = store.get('fortdex.anonId', null);
    if (!id) {
      const b = new Uint8Array(16); crypto.getRandomValues(b);
      id = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      store.set('fortdex.anonId', id);
    }
    return id;
  }
  async function registerOnce() {
    if (!PREFS.stats || !/^https:/.test(RELAY_URL)) return;
    if (Platform.kind === 'web' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    const kind = Platform.kind === 'web' ? 'visit' : 'install';
    const reg = store.get('fortdex.reg', {});
    if (reg[kind]) return;
    try {
      const r = await fetch(RELAY_URL + '/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: anonId(), kind, platform: Platform.kind, version: Platform.version }) });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.n) return;
      reg[kind] = d.n; store.set('fortdex.reg', reg);
      if (d.new) toast(kind === 'install' ? `Bienvenue ! Tu es la ${d.n}${d.n === 1 ? 're' : 'e'} personne à installer FortDex.` : `Bienvenue ! Tu es le ${d.n}${d.n === 1 ? 'er' : 'e'} visiteur de FortDex.`, 'ok');
      if (ROUTE.name === 'parametres') render(true);
    } catch (e) { /* hors ligne : nouvel essai au prochain lancement */ }
  }

  /* ───────────── Démarrage ───────────── */
  async function init() {
    document.body.classList.toggle('reduce-motion', !!PREFS.reduceMotion);
    $('#sidebarFoot').innerHTML = `<b>FortDex ${esc(Platform.version)}</b><br>Application de fan non officielle.`;
    try { await loadData(); } catch (e) {
      $('#view').innerHTML = `<div class="empty"><b>Impossible de charger les esprits</b>Vérifie ta connexion puis relance FortDex.</div>`; return;
    }
    updateLeakCount();
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', () => { if (!$('#modal').hidden && !location.hash.startsWith('#/esprit/')) { $('#modal').hidden = true; openId = null; } render(); });
    const gs = $('#globalSearch');
    let deb;
    gs.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        F.q = gs.value; saveFilters();
        if (ROUTE.name !== 'esprits') { location.hash = '#/esprits'; } else renderDexResults();
      }, 120);
    });
    gs.addEventListener('keydown', e => { if (e.key === 'Enter') { const l = filtered(); if (l.length === 1) openDetail(l[0].id); } });
    document.addEventListener('change', e => {
      const lsel = e.target.closest('[data-lsel]');
      if (lsel) { LF[lsel.dataset.lsel] = lsel.value; render(true); return; }
      const sel = e.target.closest('[data-fsel]');
      if (sel) { F[sel.dataset.fsel] = sel.value; saveFilters(); renderDexResults(); return; }
      const pref = e.target.closest('[data-pref]');
      if (pref) { PREFS[pref.dataset.pref] = pref.checked; savePrefs(); if (pref.dataset.pref === 'stats' && pref.checked) registerOnce(); document.body.classList.toggle('reduce-motion', !!PREFS.reduceMotion); if (pref.dataset.pref === 'showEn') render(true); }
    });
    $('#importFile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) importColl(await f.text()); e.target.value = ''; });
    document.addEventListener('keydown', e => {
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
    // Bouton retour Android : ferme la fiche plutôt que de quitter
    if (Platform.kind === 'android' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', () => {
        if (!$('#modal').hidden) closeModal();
        else if (location.hash && location.hash !== '#/') history.back();
        else window.Capacitor.Plugins.App.exitApp();
      });
    }
    render();
    Platform.onUpdate(onUpdate);
    setTimeout(() => refreshRemote(false), 1500);
    setTimeout(registerOnce, 3000);
    setInterval(() => refreshRemote(false), 3 * 3600 * 1000);
    if (Platform.kind === 'android' && PREFS.autoUpdate) { setTimeout(() => Platform.check(false), 2500); setInterval(() => Platform.check(false), 6 * 3600 * 1000); }
  }
  init();
})();
