/* FortDex — couche plateforme : Windows (Electron), Android (Capacitor) ou Web.
   Gère les mises à jour automatiques de l'application via les releases GitHub. */
(function () {
  'use strict';
  const REPO = 'PrimeSyntaxTiktok/FORTDEX';
  const API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const cap = window.Capacitor;
  const isAndroid = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const desktop = window.fortdexDesktop || null;
  const kind = desktop ? 'windows' : isAndroid ? 'android' : 'web';
  const listeners = new Set();
  let state = { status: 'idle' };
  let latestCache = null;

  function emit(patch) {
    state = Object.assign({}, state, patch);
    listeners.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } });
  }

  function cmp(a, b) {
    const pa = String(a || '0').replace(/^v/, '').split(/[.-]/).map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0').replace(/^v/, '').split(/[.-]/).map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
    return 0;
  }

  async function latestRelease(force) {
    if (latestCache && !force && Date.now() - latestCache.t < 10 * 60 * 1000) return latestCache.data;
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const data = await r.json();
    latestCache = { t: Date.now(), data };
    return data;
  }

  function assetUrl(rel, re) {
    const a = (rel.assets || []).find(x => re.test(x.name));
    return a ? a.browser_download_url : null;
  }

  let apk = null;
  function apkPlugin() {
    if (apk) return apk;
    if (!isAndroid) return null;
    apk = typeof cap.registerPlugin === 'function' ? cap.registerPlugin('ApkUpdater') : (cap.Plugins && cap.Plugins.ApkUpdater);
    return apk;
  }

  async function check(manual) {
    if (kind === 'windows') {
      emit({ status: 'checking', manual: !!manual });
      try { await desktop.check(); } catch (e) { emit({ status: 'error', message: String(e && e.message || e) }); }
      return;
    }
    if (kind !== 'android') return;
    emit({ status: 'checking', manual: !!manual });
    try {
      const rel = await latestRelease(true);
      const url = assetUrl(rel, /\.apk$/i);
      if (url && cmp(rel.tag_name, window.FORTDEX_VERSION) > 0) {
        emit({ status: 'available', version: rel.tag_name.replace(/^v/, ''), notes: rel.body || '', url, manual: !!manual });
      } else {
        emit({ status: 'uptodate', version: window.FORTDEX_VERSION, manual: !!manual });
      }
    } catch (e) {
      emit({ status: 'error', message: 'Impossible de joindre GitHub (' + (e.message || e) + ')', manual: !!manual });
    }
  }

  async function install() {
    if (kind === 'windows') { desktop.install(); return; }
    if (kind !== 'android' || !state.url) return;
    const p = apkPlugin();
    if (!p) { window.open(state.url, '_blank'); return; }
    try {
      const perm = await p.canInstall();
      if (!perm.allowed) {
        emit({ status: 'permission' });
        await p.openInstallSettings();
        return;
      }
      emit({ status: 'downloading', percent: 0 });
      const sub = await p.addListener('progress', ev => emit({ status: 'downloading', percent: Math.round(ev.percent || 0) }));
      await p.downloadAndInstall({ url: state.url, version: state.version });
      if (sub && sub.remove) sub.remove();
      emit({ status: 'installing' });
    } catch (e) {
      emit({ status: 'error', message: 'Échec du téléchargement : ' + (e.message || e) });
    }
  }

  if (desktop) desktop.onUpdate(s => emit(s));

  window.Platform = {
    kind, repo: REPO,
    version: window.FORTDEX_VERSION,
    get state() { return state; },
    onUpdate(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    check, install, latestRelease, assetUrl, cmp,
    openExternal(url) {
      if (desktop) { desktop.openExternal(url); return; }
      const p = apkPlugin();
      if (p && /^https:\/\//i.test(url)) { p.openUrl({ url }).catch(() => window.open(url, '_blank')); return; }
      window.open(url, '_blank', 'noopener');
    },
  };
})();
