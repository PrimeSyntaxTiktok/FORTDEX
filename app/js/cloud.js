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
  /* Code d'invitation reçu par lien ou QR (…/#/amis/42 ou ?ref=42) : gardé pour l'inscription. */
  const REF_KEY = 'fortdex.ref';
  (function captureRef() {
    const m = /[?&]ref=#?(\d{1,7})\b/.exec(location.search) || /^#\/(?:amis|invite)\/#?(\d{1,7})\b/.exec(location.hash);
    if (m) try { localStorage.setItem(REF_KEY, m[1]); } catch (e) {}
  })();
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
  const FIELDS = ['firstName', 'lastName', 'pseudo', 'birthDate', 'gender', 'country', 'countryCode', 'city', 'lang'];
  /* Genre gardé aussi en local : tant que les règles Firestore n'acceptent pas le champ, le profil reste complet. */
  const gKey = () => 'fortdex.gender.' + user.uid;
  const denied = e => !!e && (e.code === 'permission-denied' || /permission/i.test(String(e.message || '')));
  const noGender = o => { const c = Object.assign({}, o); delete c.gender; return c; };
  function withGender(p) {
    if (!p || !user) return p;
    const g = ls.get(gKey(), '');
    if (p.gender !== 'm' && p.gender !== 'f' && (g === 'm' || g === 'f')) {
      p = Object.assign({}, p, { gender: g });
      if (!MOCK) userRef().update({ gender: g, updatedAt: FV.serverTimestamp() }).catch(() => {});
    } else if (p.gender && p.gender !== g) ls.set(gKey(), p.gender);
    return p;
  }
  const complete = p => !!p && !!p.regNumber && FIELDS.every(k => typeof p[k] === 'string' && p[k].trim());

  /* Profil depuis le cache local (immédiat, hors ligne), puis le serveur. */
  async function loadProfile() {
    if (!user) return null;
    const key = 'fortdex.profile.' + user.uid;
    const cached = ls.get(key, null);
    if (MOCK) { profile = withGender(cached); return profile; }
    const fetchIt = userRef().get().then(s => {
      profile = s.exists ? withGender(plain(s.data())) : null;
      if (profile) ls.set(key, profile); else ls.del(key);
      return profile;
    });
    const cg = withGender(cached);
    if (complete(cg)) { profile = cg; fetchIt.catch(() => {}); return profile; }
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
    ls.set(gKey(), clean.gender);
    if (profile && profile.regNumber) {
      try { await withTimeout(ref.update(Object.assign({}, clean, { updatedAt: ts })), 15000); }
      catch (e) { if (!denied(e)) throw e; await withTimeout(ref.update(Object.assign(noGender(clean), { updatedAt: ts })), 15000); }
      profile = Object.assign({}, profile, clean);
      ls.set('fortdex.profile.' + user.uid, profile);
      ensurePublic();
      return { profile, isNew: false };
    }
    if (navigator.onLine === false) throw codeErr('unavailable');
    const platRef = ref.collection('platforms').doc(PLAT);
    let isNew = false;
    const create = data => db.runTransaction(async tx => {
      const s = await tx.get(statsRef());
      const u = await tx.get(ref);
      if (u.exists) { isNew = false; return; }
      const prev = s.exists ? s.data() : {};
      const next = { total: (prev.total || 0) + 1, web: prev.web || 0, android: prev.android || 0, windows: prev.windows || 0, updatedAt: ts };
      next[PLAT] += 1;
      tx.set(statsRef(), next);
      tx.set(ref, Object.assign({}, data, { regNumber: next.total, firstPlatform: PLAT, createdAt: ts, updatedAt: ts }));
      tx.set(platRef, { at: ts, version: String(Platform.version || '') });
      isNew = true;
    });
    try { await create(clean); } catch (e) { if (!denied(e)) throw e; await create(noGender(clean)); }
    if (isNew) ls.set(platKey(), 1);
    const snap = await ref.get();
    profile = withGender(plain(snap.data()));
    ls.set('fortdex.profile.' + user.uid, profile);
    if (isNew) notifyRelay();
    else ensurePlatform();
    ensurePublic();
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
  let unsubState = null, saveTimer = null, syncApi = null, serverSynced = false;
  const syncWaiters = [];
  /* Résolu dès que l'état du compte a été lu sur le serveur (ou tout de suite sans compte). */
  function whenSynced() { return (MOCK || !user || serverSynced) ? Promise.resolve() : new Promise(r => syncWaiters.push(r)); }
  /* Synchronisation en direct entre appareils.
     - Chaque changement venu du compte est fusionné avec l'appareil (syncApi.merge), jamais copié par-dessus.
     - Chaque envoi relit le compte, fusionne puis écrit dans la même transaction : deux appareils qui enregistrent
       en même temps ne s'écrasent pas.
     - Si l'envoi échoue (hors ligne), tout reste sur l'appareil et repart à la reconnexion. */
  const stateRef = () => userRef().collection('data').doc('state');
  const payload = () => {
    const l = syncApi.get();
    return JSON.parse(JSON.stringify({ coll: l.coll || {}, prefs: l.prefs || {}, updatedAtMs: Math.round(l.updatedAtMs || Date.now()) }));
  };
  function startSync(api) {
    syncApi = api;
    /* ready() : appelé une fois, quand l'état du compte est connu (ou au bout de 6 s hors ligne). */
    let readyDone = false;
    const ready = () => { if (readyDone) return; readyDone = true; if (api.ready) api.ready(); };
    if (MOCK || !user) { serverSynced = true; setTimeout(ready, 300); return; }
    stopSync();
    serverSynced = false;
    setTimeout(ready, 6000);
    unsubState = stateRef().onSnapshot({ includeMetadataChanges: true }, snap => {
      if (snap.metadata.hasPendingWrites) return;
      const fromServer = !snap.metadata.fromCache;
      if (snap.exists) { if (syncApi.merge(snap.data()) && fromServer) pushNow(); }
      else if (fromServer) pushNow();
      if (fromServer && !serverSynced) { serverSynced = true; syncWaiters.splice(0).forEach(f => f()); Promise.resolve().then(ready); }
    }, e => console.warn('sync', e && e.code));
  }
  function stopSync() { if (unsubState) unsubState(); unsubState = null; clearTimeout(saveTimer); saveTimer = null; }
  function queueSave() { if (MOCK || !user || !syncApi) return; clearTimeout(saveTimer); saveTimer = setTimeout(pushNow, 700); }
  let pushing = null, pushAgain = false, dirty = false;
  function pushNow() {
    clearTimeout(saveTimer); saveTimer = null;
    if (MOCK || !user || !syncApi) return Promise.resolve();
    if (pushing) { pushAgain = true; return pushing; }
    const ref = stateRef();
    pushing = db.runTransaction(async tx => {
      const cur = await tx.get(ref);
      if (cur.exists) syncApi.merge(cur.data());
      tx.set(ref, payload());
    }).then(() => { dirty = false; }, e => { dirty = true; console.warn('sauvegarde', e && e.code); })
      .then(() => { pushing = null; if (pushAgain) { pushAgain = false; return pushNow(); } });
    return pushing;
  }
  /* Envoie tout de suite ce qui attend, et attend la confirmation du serveur (avant une mise à jour). */
  function flush(ms = 6000) {
    if (MOCK || !user || !syncApi) return Promise.resolve();
    return withTimeout(pushNow(), ms).catch(() => {});
  }
  /* Arrière-plan (installateur, changement d'appli) ou retour du réseau : rien ne doit rester en attente. */
  document.addEventListener('visibilitychange', () => { if (document.hidden ? (saveTimer || dirty) : dirty) pushNow(); });
  window.addEventListener('pagehide', () => { if (saveTimer || dirty) pushNow(); });
  window.addEventListener('online', () => { if (dirty) pushNow(); });


  /* ───────────── Amis & mode duo ───────────── */
  const foldName = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const pairId = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  const pubRef = uid => db.collection('fortdexPublic').doc(uid);
  const PUB = new Map();
  const MOCK_MEMBERS = [
    { uid: 'mock-leo', pseudo: 'LeoSprint', regNumber: 7 },
    { uid: 'mock-ines', pseudo: 'InesFN', regNumber: 12 },
    { uid: 'mock-zed', pseudo: 'ZedTheBuilder', regNumber: 31 },
    { uid: 'mock-mila', pseudo: 'Mila_Glace', regNumber: 58 },
    { uid: 'mock-tom', pseudo: 'TomNoScope', regNumber: 103 },
  ];
  const mockMe = () => ({ uid: user ? user.uid : 'mock-user', pseudo: (profile && profile.pseudo) || 'Moi', regNumber: (profile && profile.regNumber) || 42 });

  /* Fiche publique (pseudo + numéro d'inscrit), seule information visible par les autres membres. */
  async function ensurePublic() {
    if (MOCK || !user || !profile || !profile.regNumber || !profile.pseudo) return;
    const key = 'fortdex.public.' + user.uid, sig = `${profile.pseudo}|${profile.regNumber}`;
    if (ls.get(key, '') === sig) return;
    try {
      await pubRef(user.uid).set({ pseudo: profile.pseudo, pseudoLower: foldName(profile.pseudo).slice(0, 24), regNumber: profile.regNumber, updatedAt: FV.serverTimestamp() });
      ls.set(key, sig);
    } catch (e) { console.warn('public', e && e.code); }
  }
  const pubOf = d => ({ uid: d.id, pseudo: d.data().pseudo, regNumber: d.data().regNumber });
  async function getMember(uid) {
    if (PUB.has(uid)) return PUB.get(uid);
    if (MOCK) return MOCK_MEMBERS.find(m => m.uid === uid) || null;
    try { const s = await pubRef(uid).get(); const m = s.exists ? pubOf(s) : null; if (m) PUB.set(uid, m); return m; } catch (e) { return null; }
  }
  async function searchMembers(q) {
    q = String(q || '').trim();
    const num = /^#?\s*(\d{1,7})$/.exec(q);
    const me = user && user.uid;
    if (MOCK) {
      const f = foldName(q);
      return MOCK_MEMBERS.filter(m => (num ? m.regNumber === +num[1] : foldName(m.pseudo).startsWith(f))).slice(0, 12);
    }
    if (!user) return [];
    let snap;
    if (num) snap = await db.collection('fortdexPublic').where('regNumber', '==', +num[1]).limit(1).get();
    else {
      const f = foldName(q).slice(0, 24);
      if (f.length < 2) return [];
      snap = await db.collection('fortdexPublic').orderBy('pseudoLower').startAt(f).endAt(f + '').limit(12).get();
    }
    return snap.docs.map(pubOf).filter(m => m.uid !== me).map(m => { PUB.set(m.uid, m); return m; });
  }

  /* Liste d'amis et demandes, en temps réel. */
  function mockFriends() { return ls.get('fortdex.mock.friends', null) || [{ other: 'mock-leo', from: 'mock-leo', status: 'accepted' }, { other: 'mock-ines', from: 'mock-ines', status: 'pending' }]; }
  let mockFriendCb = null;
  function emitMockFriends() { if (mockFriendCb) mockFriendCb(buildFriends(mockFriends().map(f => Object.assign({}, f, { to: f.from === 'mock-user' ? f.other : 'mock-user' })), MOCK_MEMBERS)); }
  function buildFriends(rows, members) {
    const me = user ? user.uid : 'mock-user';
    const out = { friends: [], incoming: [], outgoing: [], ready: true };
    rows.forEach(r => {
      const m = members.find(x => x.uid === r.other) || { uid: r.other, pseudo: '…', regNumber: 0 };
      const item = Object.assign({}, m, { since: r.at || 0 });
      if (r.status === 'accepted') out.friends.push(item);
      else if (r.to === me) out.incoming.push(item);
      else out.outgoing.push(item);
    });
    out.friends.sort((a, b) => String(a.pseudo).localeCompare(String(b.pseudo)));
    return out;
  }
  function watchFriends(cb) {
    if (MOCK) { mockFriendCb = cb; setTimeout(emitMockFriends, 150); return () => { mockFriendCb = null; }; }
    if (!user) return () => {};
    const me = user.uid;
    return db.collection('fortdexFriends').where('users', 'array-contains', me).onSnapshot(async q => {
      const rows = q.docs.map(d => { const x = d.data(); return { other: x.users.find(u => u !== me), from: x.from, to: x.to, status: x.status, at: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0 }; }).filter(r => r.other);
      const members = (await Promise.all(rows.map(r => getMember(r.other)))).filter(Boolean);
      cb(buildFriends(rows, members));
    }, e => { console.warn('amis', e && e.code); cb({ friends: [], incoming: [], outgoing: [], ready: true, error: e && e.code }); });
  }
  async function addFriend(uid) {
    if (!user || uid === user.uid) return 'self';
    if (MOCK) {
      const l = mockFriends(); const f = l.find(x => x.other === uid);
      if (f) { if (f.status === 'pending' && f.from !== 'mock-user') f.status = 'accepted'; }
      else l.push({ other: uid, from: 'mock-user', status: 'pending' });
      ls.set('fortdex.mock.friends', l); emitMockFriends();
      return f ? (f.status === 'accepted' ? 'accepted' : 'pending') : 'sent';
    }
    const me = user.uid, ref = db.collection('fortdexFriends').doc(pairId(me, uid));
    const ts = FV.serverTimestamp();
    let res = 'sent';
    await db.runTransaction(async tx => {
      const s = await tx.get(ref);
      if (!s.exists) { tx.set(ref, { users: [me, uid].sort(), from: me, to: uid, status: 'pending', createdAt: ts, updatedAt: ts }); res = 'sent'; return; }
      const d = s.data();
      if (d.status === 'pending' && d.to === me) { tx.update(ref, { status: 'accepted', updatedAt: ts }); res = 'accepted'; }
      else res = d.status === 'accepted' ? 'friends' : 'pending';
    });
    return res;
  }
  async function removeFriend(uid) {
    if (!user) return;
    if (MOCK) { ls.set('fortdex.mock.friends', mockFriends().filter(x => x.other !== uid)); emitMockFriends(); return; }
    await db.collection('fortdexFriends').doc(pairId(user.uid, uid)).delete();
  }

  /* Collection d'un ami (lecture seule, en temps réel). */
  function watchMemberColl(uid, cb) {
    if (MOCK) { setTimeout(() => cb({ mock: true }), 120); return () => {}; }
    if (!user) return () => {};
    return db.collection('fortdexUsers').doc(uid).collection('data').doc('state').onSnapshot(
      s => cb(s.exists ? { coll: s.data().coll || {}, updatedAtMs: s.data().updatedAtMs || 0, rw: (s.data().prefs || {}).rw || null } : { coll: {} }),
      e => cb({ error: (e && e.code) || 'error' }));
  }
  const myCode = () => (profile && profile.regNumber) || (MOCK ? 42 : null);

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

  /* ───────────── Gestion ───────────── */
  async function checkAdmin() {
    if (!user) return false;
    if (MOCK) { if (/[?&]admin\b/.test(location.search)) ls.set('fortdex.mock.admin', true); return !!ls.get('fortdex.mock.admin', false); }
    try { const s = await db.collection('fortdexAdmins').doc(user.uid).get(); return s.exists && s.data().active === true; } catch (e) { return false; }
  }
  async function adminMembers() {
    if (MOCK) {
      const me = Object.assign({}, profile || {}, mockMe());
      return MOCK_MEMBERS.map((m, i) => Object.assign({ firstName: 'Membre', lastName: m.pseudo, birthDate: `200${i}-0${i + 1}-1${i}`, gender: i % 2 ? 'f' : 'm', city: ['Paris', 'Lyon', 'Nancy', 'Metz', 'Lille'][i], country: 'France', firstPlatform: ['web', 'android', 'windows'][i % 3], createdAt: Date.now() - (i + 2) * 86400000 * 9 }, m)).concat([me]).sort((a, b) => a.regNumber - b.regNumber);
    }
    const q = await db.collection('fortdexUsers').get();
    return q.docs.map(d => Object.assign(plain(d.data()), { uid: d.id })).sort((a, b) => (a.regNumber || 0) - (b.regNumber || 0));
  }
  async function adminMember(uid) {
    if (MOCK) return { mock: true, rw: ls.get('fortdex.mock.rw.' + uid, null), platforms: ['web'] };
    const ref = db.collection('fortdexUsers').doc(uid);
    const [s, pl] = await Promise.all([ref.collection('data').doc('state').get(), ref.collection('platforms').get().catch(() => null)]);
    const d = s.exists ? s.data() : {};
    return { coll: d.coll || {}, rw: (d.prefs || {}).rw || null, updatedAtMs: d.updatedAtMs || 0, platforms: pl ? pl.docs.map(x => x.id) : [] };
  }
  async function giveShards(uid, amount) {
    amount = Math.round(amount);
    if (!user || !(amount >= 1 && amount <= 1000000)) throw codeErr('invalid');
    if (MOCK) {
      if (uid === mockMe().uid) { ls.set('fortdex.mock.gifts', ls.get('fortdex.mock.gifts', []).concat([amount])); setTimeout(flushMockGifts, 400); }
      return;
    }
    await db.collection('fortdexUsers').doc(uid).collection('gifts').add({ amount, at: FV.serverTimestamp() });
  }
  /* Éclats offerts : chaque envoi est récupéré une seule fois (transaction), puis supprimé. */
  let mockGiftCb = null;
  function flushMockGifts() {
    if (!mockGiftCb) return;
    const g = ls.get('fortdex.mock.gifts', []); ls.set('fortdex.mock.gifts', []);
    g.forEach((x, i) => { const n = typeof x === 'number' ? x : x.amount, r = typeof x === 'number' ? null : x.ref || null; if (syncApi && syncApi.addGift('mock' + Date.now() + i, n)) mockGiftCb(n, r); });
  }
  function watchGifts(onGift) {
    if (!user) return () => {};
    if (MOCK) { mockGiftCb = onGift; setTimeout(flushMockGifts, 300); return () => { mockGiftCb = null; }; }
    const busy = new Set();
    return userRef().collection('gifts').onSnapshot(q => q.docs.forEach(d => {
      if (busy.has(d.id) || d.metadata.hasPendingWrites) return;
      busy.add(d.id);
      /* Le cadeau est ajouté au solde et enregistré dans la même transaction qu'il est retiré : il ne peut ni se perdre ni compter deux fois. */
      const sref = stateRef();
      db.runTransaction(async tx => {
        const s = await tx.get(d.ref); if (!s.exists) return null;
        const st = await tx.get(sref);
        if (st.exists && syncApi) syncApi.merge(st.data());
        const g = { n: Math.max(0, s.data().amount | 0), ref: s.data().ref || null };
        const added = syncApi ? syncApi.addGift(d.id, g.n) : false;
        if (syncApi) tx.set(sref, payload());
        tx.delete(d.ref);
        return added ? g : null;
      })
        .then(g => { if (g && g.n > 0) onGift(g.n, g.ref); })
        .catch(e => { busy.delete(d.id); console.warn('gift', e && e.code); });
    }), e => console.warn('gifts', e && e.code));
  }

  /* ───────────── Parrainage ───────────── */
  const REF_GIFT = 500;
  const refPendKey = () => 'fortdex.refpend.' + user.uid;
  function inviteCode() { try { return localStorage.getItem(REF_KEY) || ''; } catch (e) { return ''; } }
  /* Code → membre (uid, pseudo, numéro). */
  async function findByCode(code) {
    const m = /^#?\s*(\d{1,7})$/.exec(String(code || '').trim());
    if (!m || !user) return null;
    const n = +m[1];
    if (MOCK) return n === mockMe().regNumber ? mockMe() : (MOCK_MEMBERS.find(x => x.regNumber === n) || null);
    const s = await withTimeout(db.collection('fortdexPublic').where('regNumber', '==', n).limit(1).get(), 12000);
    if (s.empty) return null;
    const mm = pubOf(s.docs[0]); PUB.set(mm.uid, mm); return mm;
  }
  /* Le nouveau membre enregistre son parrain : 500 éclats déposés chez le parrain, une seule fois par compte. */
  async function applyReferral(by) {
    if (!user || !by || by === user.uid) return false;
    ls.set(refPendKey(), by);
    if (MOCK) { ls.set('fortdex.mock.referral', { by, at: Date.now() }); ls.del(refPendKey()); try { localStorage.removeItem(REF_KEY); } catch (e) {} return true; }
    const me = user.uid, ts = FV.serverTimestamp();
    const refDoc = db.collection('fortdexReferrals').doc(me);
    try {
      const b = db.batch();
      b.set(refDoc, { by, at: ts });
      b.set(db.collection('fortdexUsers').doc(by).collection('gifts').doc('ref_' + me), { amount: REF_GIFT, at: ts, ref: me });
      await withTimeout(b.commit(), 15000);
    } catch (e) {
      let done = false;
      try { done = (await refDoc.get()).exists; } catch (e2) {}
      if (!done) { console.warn('parrainage', e && e.code); return false; }
    }
    ls.del(refPendKey());
    try { localStorage.removeItem(REF_KEY); } catch (e) {}
    addFriend(by).catch(() => {});
    return true;
  }
  /* Nouvelle tentative au lancement si l'enregistrement du parrain avait échoué (hors ligne…). */
  function retryReferral() { if (user && !MOCK) { const by = ls.get(refPendKey(), null); if (by) applyReferral(by); } }
  /* Filleuls du membre connecté (nombre en temps réel). */
  function watchReferrals(cb) {
    if (!user) return () => {};
    if (MOCK) { setTimeout(() => cb(ls.get('fortdex.mock.filleuls', 3)), 150); return () => {}; }
    return db.collection('fortdexReferrals').where('by', '==', user.uid).onSnapshot(q => cb(q.size), e => { console.warn('filleuls', e && e.code); cb(null); });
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
    startSync, stopSync, queueSave, pushNow, flush, whenSynced,
    trackSession, startPresence, watchStats, nowParts,
    ensurePublic, getMember, searchMembers, watchFriends, addFriend, removeFriend, watchMemberColl, myCode, mockMe,
    checkAdmin, adminMembers, adminMember, giveShards, watchGifts,
    inviteCode, findByCode, applyReferral, retryReferral, watchReferrals, REF_GIFT,
  };
})();
