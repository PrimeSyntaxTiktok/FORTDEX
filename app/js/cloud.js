/* FortDex — compte Google (Firebase) : connexion, profil, synchronisation hors ligne et statistiques. */
(function () {
  'use strict';

  const CONFIG = {
    apiKey: 'AIzaSyD39GIbGoaZepVfNB1Qj33VLus_x-hR5Jg',
    authDomain: 'budget-master-pro-27c23.firebaseapp.com',
    projectId: 'budget-master-pro-27c23',
    storageBucket: 'budget-master-pro-27c23.firebasestorage.app',
    messagingSenderId: '625395489880',
    appId: '1:625395489880:web:14d8a071d7573d93dafe2d',
  };
  const RELAY = 'https://fortdex-relay.fortdex-relay.workers.dev';
  const AUTH_PAGE = 'https://primesyntaxtiktok.github.io/FORTDEX/auth.html';
  const PLAT = Platform.kind; // windows | android | web
  const TZ = 'Europe/Paris';
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const MOCK = PLAT === 'web' && LOCAL && (/[?&]mock\b/.test(location.search) || localStorage.getItem('fortdex.mock') === '1');
  if (MOCK) localStorage.setItem('fortdex.mock', '1');

  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } },
  };
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

  let auth = null, db = null, FV = null, ready = false;
  let user = null, profile = null;
  const authSubs = new Set();

  /* ───────────── Initialisation ───────────── */
  function init() {
    if (MOCK) { ready = true; return true; }
    if (!window.firebase || !firebase.initializeApp) return false;
    try {
      firebase.initializeApp(CONFIG);
      db = firebase.firestore();
      try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) { /* déjà active */ }
      auth = firebase.auth();
      auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
      FV = firebase.firestore.FieldValue;
      ready = true;
      if (PLAT === 'web') auth.getRedirectResult().catch(e => { lastError = e; });
      if (PLAT === 'android') listenAndroid();
      return true;
    } catch (e) { console.error('Firebase', e); return false; }
  }
  let lastError = null;

  /* Premier état connu de la session (restaurée même hors ligne). */
  function whenReady() {
    if (MOCK) { user = ls.get('fortdex.mock.user', null); return Promise.resolve(user); }
    if (!ready) return Promise.resolve(null);
    return new Promise(res => {
      let first = true;
      auth.onAuthStateChanged(u => {
        const changed = (u && u.uid) !== (user && user.uid);
        user = u;
        if (changed) profile = null;
        if (first) { first = false; res(u); }
        authSubs.forEach(fn => { try { fn(u); } catch (e) { console.error(e); } });
      });
    });
  }

  /* ───────────── Connexion Google ───────────── */
  let pendingExternal = null;
  async function signIn(lang) {
    if (MOCK) {
      user = { uid: 'mock-user', displayName: 'Alex Testeur', email: 'test@example.com', photoURL: '' };
      ls.set('fortdex.mock.user', user);
      return user;
    }
    if (!ready) throw codeErr('unavailable');
    if (navigator.onLine === false) throw codeErr('auth/network-request-failed');
    if (PLAT === 'web') {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try { return (await auth.signInWithPopup(provider)).user; } catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(e.code)) { await auth.signInWithRedirect(provider); return null; }
        throw e;
      }
    }
    const state = hex(16);
    if (PLAT === 'windows') {
      const r = await window.fortdexDesktop.signIn({ state, lang });
      if (!r || r.state !== state || !r.idToken) throw codeErr('auth/cancelled');
      return finishExternal(r.idToken);
    }
    // Android : Google interdit la connexion dans une WebView, on passe par le navigateur du téléphone.
    ls.set('fortdex.authState', state);
    if (pendingExternal) pendingExternal.reject(codeErr('auth/cancelled'));
    const p = new Promise((resolve, reject) => { pendingExternal = { resolve, reject }; });
    await openBrowser(`${AUTH_PAGE}?app=android&state=${state}&lang=${lang === 'en' ? 'en' : 'fr'}`);
    return p;
  }
  function cancelSignIn() {
    if (pendingExternal) { pendingExternal.reject(codeErr('auth/cancelled')); pendingExternal = null; }
    if (PLAT === 'windows' && window.fortdexDesktop && window.fortdexDesktop.cancelSignIn) window.fortdexDesktop.cancelSignIn();
  }
  async function finishExternal(idToken) {
    const cred = firebase.auth.GoogleAuthProvider.credential(idToken);
    return (await auth.signInWithCredential(cred)).user;
  }
  function apk() {
    const cap = window.Capacitor;
    if (!cap) return null;
    return typeof cap.registerPlugin === 'function' ? cap.registerPlugin('ApkUpdater') : (cap.Plugins && cap.Plugins.ApkUpdater);
  }
  async function openBrowser(url) {
    const p = apk();
    if (p && p.openUrl) { try { await p.openUrl({ url }); return; } catch (e) { /* repli */ } }
    window.open(url, '_blank');
  }
  function handleAuthUrl(url) {
    if (!url || !/^fortdex:\/\/auth/i.test(url)) return;
    let q;
    try { q = new URL(url.replace(/^fortdex:\/\/auth\/?/i, 'https://x/auth')).searchParams; } catch (e) { return; }
    const state = ls.get('fortdex.authState', null);
    const id = q.get('id');
    if (!state || q.get('state') !== state || !id) return;
    ls.del('fortdex.authState');
    const waiting = pendingExternal; pendingExternal = null;
    finishExternal(id).then(u => { if (waiting) waiting.resolve(u); }).catch(e => { if (waiting) waiting.reject(e); else lastError = e; });
  }
  function listenAndroid() {
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!App) return;
    App.addListener('appUrlOpen', ev => handleAuthUrl(ev && ev.url));
    if (App.getLaunchUrl) App.getLaunchUrl().then(r => r && handleAuthUrl(r.url)).catch(() => {});
  }
  function codeErr(code) { const e = new Error(code); e.code = code; return e; }

  async function signOut() {
    stopSync();
    stopPresence();
    if (user) ls.del('fortdex.profile.' + user.uid);
    if (MOCK) { ls.del('fortdex.mock.user'); user = null; return; }
    if (auth) await auth.signOut();
    user = null; profile = null;
  }

  /* ───────────── Profil ───────────── */
  const userRef = () => db.collection('fortdexUsers').doc(user.uid);
  const statsRef = () => db.doc('fortdexStats/users');
  const FIELDS = ['firstName', 'lastName', 'pseudo', 'birthDate', 'country', 'countryCode', 'city', 'lang'];
  const complete = p => !!p && !!p.regNumber && FIELDS.every(k => typeof p[k] === 'string' && p[k].trim());

  /* Profil depuis le cache local (immédiat, hors ligne), puis le serveur. */
  async function loadProfile() {
    if (!user) return null;
    const key = 'fortdex.profile.' + user.uid;
    const cached = ls.get(key, null);
    if (MOCK) { profile = cached; return profile; }
    const fetchIt = userRef().get().then(s => {
      profile = s.exists ? plain(s.data()) : null;
      if (profile) ls.set(key, profile); else ls.del(key);
      return profile;
    });
    if (complete(cached)) { profile = cached; fetchIt.catch(() => {}); return profile; }
    try { return await withTimeout(fetchIt, 12000); } catch (e) { profile = cached; if (!cached) throw e; return profile; }
  }
  function plain(d) {
    const o = {};
    Object.keys(d).forEach(k => { const v = d[k]; o[k] = v && typeof v.toMillis === 'function' ? v.toMillis() : v; });
    return o;
  }
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(codeErr('timeout')), ms))]); }

  /* Inscription (numéro d'inscrit attribué dans une transaction) ou mise à jour du profil. */
  async function saveProfile(data) {
    const clean = {};
    FIELDS.forEach(k => { clean[k] = String(data[k] || '').trim(); });
    if (MOCK) {
      const regNumber = (profile && profile.regNumber) || 42;
      profile = Object.assign({}, profile || {}, clean, { regNumber, firstPlatform: (profile && profile.firstPlatform) || PLAT, createdAt: (profile && profile.createdAt) || Date.now() });
      ls.set('fortdex.profile.' + user.uid, profile);
      return { profile, isNew: regNumber === 42 && !ls.get('fortdex.mock.reg', false) };
    }
    const ref = userRef();
    const ts = FV.serverTimestamp();
    if (profile && profile.regNumber) {
      await withTimeout(ref.update(Object.assign({}, clean, { updatedAt: ts })), 15000);
      profile = Object.assign({}, profile, clean);
      ls.set('fortdex.profile.' + user.uid, profile);
      return { profile, isNew: false };
    }
    if (navigator.onLine === false) throw codeErr('unavailable');
    const platRef = ref.collection('platforms').doc(PLAT);
    let isNew = false;
    await db.runTransaction(async tx => {
      const s = await tx.get(statsRef());
      const u = await tx.get(ref);
      if (u.exists) { isNew = false; return; }
      const prev = s.exists ? s.data() : {};
      const next = { total: (prev.total || 0) + 1, web: prev.web || 0, android: prev.android || 0, windows: prev.windows || 0, updatedAt: ts };
      next[PLAT] += 1;
      tx.set(statsRef(), next);
      tx.set(ref, Object.assign({}, clean, { regNumber: next.total, firstPlatform: PLAT, createdAt: ts, updatedAt: ts }));
      tx.set(platRef, { at: ts, version: String(Platform.version || '') });
      isNew = true;
    });
    if (isNew) ls.set(platKey(), 1);
    const snap = await ref.get();
    profile = plain(snap.data());
    ls.set('fortdex.profile.' + user.uid, profile);
    if (isNew) notifyRelay();
    else ensurePlatform();
    return { profile, isNew };
  }

  /* Première utilisation de ce compte sur cette plateforme : compteur par plateforme + Discord. */
  const platKey = () => `fortdex.platform.${user.uid}.${PLAT}`;
  async function ensurePlatform() {
    if (MOCK || !user || !profile || !profile.regNumber) return;
    if (ls.get(platKey(), 0)) { notifyRelay(); return; }
    try {
      const platRef = userRef().collection('platforms').doc(PLAT);
      const snap = await platRef.get({ source: 'server' });
      if (!snap.exists) {
        const b = db.batch();
        const ts = FV.serverTimestamp();
        b.set(platRef, { at: ts, version: String(Platform.version || '') });
        b.set(statsRef(), { [PLAT]: FV.increment(1), updatedAt: ts }, { merge: true });
        await b.commit();
      }
      ls.set(platKey(), 1);
      notifyRelay();
    } catch (e) { /* hors ligne : nouvel essai au prochain lancement */ }
  }

  /* Notification Discord (le relais vérifie le jeton et ne prévient qu'une fois par compte et par plateforme). */
  async function notifyRelay() {
    if (MOCK || !user) return;
    const key = `fortdex.notified.${user.uid}.${PLAT}`;
    if (ls.get(key, 0)) return;
    if (PLAT === 'web' && LOCAL) return;
    try {
      const token = await user.getIdToken();
      const r = await fetch(RELAY + '/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ platform: PLAT, version: Platform.version, lang: profile && profile.lang }),
      });
      if (r.ok) ls.set(key, 1);
    } catch (e) { /* nouvel essai plus tard */ }
  }

  /* ───────────── Synchronisation de la collection ───────────── */
  let unsubState = null, saveTimer = null, syncApi = null;
  function startSync(api) {
    syncApi = api;
    if (MOCK || !user) return;
    stopSync();
    const ref = userRef().collection('data').doc('state');
    unsubState = ref.onSnapshot(snap => {
      if (snap.metadata.hasPendingWrites) return;
      const local = syncApi.get();
      if (!snap.exists) { if (local.updatedAtMs) pushNow(); return; }
      const d = snap.data();
      const r = d.updatedAtMs || 0, l = local.updatedAtMs || 0;
      if (r > l) syncApi.apply(d);
      else if (r < l) pushNow();
    }, e => console.warn('sync', e && e.code));
  }
  function stopSync() { if (unsubState) unsubState(); unsubState = null; clearTimeout(saveTimer); }
  function queueSave() { if (MOCK || !user || !syncApi) return; clearTimeout(saveTimer); saveTimer = setTimeout(pushNow, 900); }
  function pushNow() {
    if (MOCK || !user || !syncApi) return;
    const l = syncApi.get();
    const data = JSON.parse(JSON.stringify({ coll: l.coll || {}, prefs: l.prefs || {}, updatedAtMs: Math.round(l.updatedAtMs || Date.now()) }));
    userRef().collection('data').doc('state').set(data).catch(e => console.warn('sauvegarde', e && e.code));
  }

  /* ───────────── Fréquentation ───────────── */
  function nowParts() {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
    const p = {}; f.formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return { day: `${p.year}-${p.month}-${p.day}`, hour: p.hour === '24' ? '00' : p.hour };
  }
  const dayShift = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  /* Une connexion = un lancement de l'appli, ou un retour après 30 min d'absence. */
  function trackSession() {
    if (MOCK || !user) return;
    const key = 'fortdex.session.' + user.uid;
    const last = ls.get(key, 0);
    if (Date.now() - last < 30 * 60 * 1000) return;
    ls.set(key, Date.now());
    const { day, hour } = nowParts();
    const seenKey = 'fortdex.seen.' + user.uid;
    const commit = withUnique => {
      const b = db.batch();
      const inc = FV.increment(1), ts = FV.serverTimestamp();
      const traffic = db.doc('fortdexStats/traffic');
      const dayRef = traffic.collection('days').doc(day);
      b.set(traffic, { sessions: inc, [PLAT]: inc, updatedAt: ts }, { merge: true });
      const dd = { sessions: inc, [PLAT]: inc, updatedAt: ts };
      if (withUnique) { dd.uniques = inc; b.set(dayRef.collection('users').doc(user.uid), { at: ts }); }
      b.set(dayRef, dd, { merge: true });
      b.set(traffic.collection('hours').doc(`${day}-${hour}`), { sessions: inc, updatedAt: ts }, { merge: true });
      return b.commit();
    };
    const first = ls.get(seenKey, '') !== day;
    commit(first).then(() => { if (first) ls.set(seenKey, day); }).catch(e => {
      if (first && e && e.code === 'permission-denied') { ls.set(seenKey, day); commit(false).catch(() => {}); }
    });
  }

  /* Présence : « en ligne maintenant ». */
  let presTimer = null;
  function startPresence() {
    if (MOCK || !user) return;
    const beat = () => { if (document.visibilityState === 'visible' && user) db.collection('fortdexPresence').doc(user.uid).set({ at: FV.serverTimestamp(), platform: PLAT }).catch(() => {}); };
    stopPresence();
    beat();
    presTimer = setInterval(beat, 120000);
    document.addEventListener('visibilitychange', beat);
    startPresence.beat = beat;
  }
  function stopPresence() { clearInterval(presTimer); presTimer = null; if (startPresence.beat) document.removeEventListener('visibilitychange', startPresence.beat); }

  /* Statistiques en temps réel pour l'onglet Stats. */
  function watchStats(cb) {
    const S = { users: null, traffic: null, days: [], hours: [], online: null, ready: false };
    if (MOCK) {
      const { day } = nowParts();
      const days = Array.from({ length: 30 }, (_, i) => { const id = dayShift(day, i - 29); const u = Math.round(20 + 30 * Math.sin(i / 3) ** 2 + i * 2); return { id, uniques: u, sessions: Math.round(u * 1.7), web: u, android: Math.round(u * .5), windows: Math.round(u * .2) }; });
      const hours = Array.from({ length: new Date().getHours() + 1 }, (_, h) => ({ id: `${day}-${String(h).padStart(2, '0')}`, sessions: Math.round(4 + 10 * Math.sin((h - 6) / 4) ** 2) }));
      Object.assign(S, { users: { total: 1287, web: 803, android: 391, windows: 133 }, traffic: { sessions: 5402 }, days, hours, online: { total: 7, web: 4, android: 2, windows: 1 }, ready: true });
      setTimeout(() => cb(S), 200);
      return () => {};
    }
    if (!user) return () => {};
    const unsubs = [];
    const emit = () => { S.ready = true; cb(S); };
    const err = e => console.warn('stats', e && e.code);
    unsubs.push(statsRef().onSnapshot(s => { S.users = s.exists ? s.data() : { total: 0 }; emit(); }, err));
    unsubs.push(db.doc('fortdexStats/traffic').onSnapshot(s => { S.traffic = s.exists ? s.data() : { sessions: 0 }; emit(); }, err));
    const docId = firebase.firestore.FieldPath.documentId();
    const { day } = nowParts();
    unsubs.push(db.collection('fortdexStats').doc('traffic').collection('days').orderBy(docId).startAt(dayShift(day, -29)).onSnapshot(q => {
      S.days = q.docs.map(d => Object.assign({ id: d.id }, d.data())); emit();
    }, err));
    unsubs.push(db.collection('fortdexStats').doc('traffic').collection('hours').orderBy(docId).startAt(`${day}-00`).endAt(`${day}-23`).onSnapshot(q => {
      S.hours = q.docs.map(d => Object.assign({ id: d.id }, d.data())); emit();
    }, err));
    let presDocs = [];
    const countOnline = () => {
      const lim = Date.now() - 5 * 60 * 1000;
      const o = { total: 0, web: 0, android: 0, windows: 0 };
      presDocs.forEach(d => { const at = d.at && d.at.toMillis ? d.at.toMillis() : Date.now(); if (at >= lim) { o.total++; if (o[d.platform] != null) o[d.platform]++; } });
      S.online = o;
    };
    unsubs.push(db.collection('fortdexPresence').where('at', '>', new Date(Date.now() - 10 * 60 * 1000)).onSnapshot(q => {
      presDocs = q.docs.map(d => d.data({ serverTimestamps: 'estimate' })); countOnline(); emit();
    }, err));
    const tick = setInterval(() => { countOnline(); emit(); }, 30000);
    return () => { clearInterval(tick); unsubs.forEach(u => u()); };
  }

  window.Cloud = {
    get user() { return user; },
    get profile() { return profile; },
    get mock() { return MOCK; },
    get available() { return ready; },
    get lastError() { return lastError; },
    platform: PLAT,
    init, whenReady, signIn, cancelSignIn, signOut,
    onAuth(fn) { authSubs.add(fn); return () => authSubs.delete(fn); },
    loadProfile, saveProfile, isComplete: complete, ensurePlatform,
    startSync, stopSync, queueSave, pushNow,
    trackSession, startPresence, watchStats, nowParts,
  };
})();
