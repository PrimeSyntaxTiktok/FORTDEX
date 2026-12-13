// FortDex — processus principal Electron (Windows).
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu, Notification, session } = require('electron');
const path = require('path');
const http = require('http');
const { execFile } = require('child_process');
const { pathToFileURL } = require('url');
const { autoUpdater } = require('electron-updater');

const APP_DIR = path.join(__dirname, '..', 'app');
const APP_ID = 'com.primesyntax.fortdex';
/* Lancement en arrière-plan par la tâche planifiée : vérifie la mise à jour, notifie, sans fenêtre. */
const CHECK_MODE = process.argv.includes('--check-update');
const TASK_NAME = 'FortDex Update';
let win = null;
app.setAppUserModelId(APP_ID);
let updateState = { status: 'idle' };

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (argv.includes('--check-update')) { if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => {}); return; }
    if (!win || win.isDestroyed()) { createWindow(); return; }
    if (win.isMinimized()) win.restore(); win.show(); win.focus();
  });
}

function send(state) {
  updateState = Object.assign({}, updateState, state);
  if (win && !win.isDestroyed()) win.webContents.send('fortdex:update', updateState);
}

function setupUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => send({ status: 'checking' }));
  autoUpdater.on('update-available', info => send({ status: 'downloading', version: info.version, percent: 0 }));
  autoUpdater.on('update-not-available', () => send({ status: 'uptodate' }));
  autoUpdater.on('download-progress', p => send({ status: 'downloading', percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', info => { send({ status: 'ready', version: info.version }); notifyUpdate(info.version); });
  autoUpdater.on('error', err => send({ status: 'error', message: String(err && err.message || err).slice(0, 200) }));
  if (CHECK_MODE) {
    autoUpdater.on('update-not-available', () => quitIfIdle());
    autoUpdater.on('error', () => quitIfIdle());
  }
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, CHECK_MODE ? 0 : 4000);
  setInterval(check, (CHECK_MODE ? 1 : 4) * 60 * 60 * 1000);
}

/* Notification Windows quand une nouvelle version est prête (une seule fois par version). */
const notifiedFile = () => path.join(app.getPath('userData'), 'update-notified.txt');
function notifyUpdate(version) {
  const fs = require('fs');
  let last = '';
  try { last = fs.readFileSync(notifiedFile(), 'utf8').trim(); } catch (e) { /* jamais notifié */ }
  if (last === version) { quitIfIdle(); return; }
  try { fs.writeFileSync(notifiedFile(), version); } catch (e) { /* lecture seule */ }
  if (!Notification.isSupported()) { quitIfIdle(); return; }
  const en = !/^fr/i.test(app.getLocale());
  const n = new Notification({
    title: en ? `FortDex ${version} is available` : `FortDex ${version} est disponible`,
    body: CHECK_MODE
      ? (en ? 'Click to install and open it.' : 'Clique pour l’installer et l’ouvrir.')
      : (en ? 'Click to restart and install.' : 'Clique pour redémarrer et installer.'),
    icon: path.join(APP_DIR, 'img', 'brand', 'app-icon.png'),
  });
  n.on('click', () => {
    if (CHECK_MODE && (!win || win.isDestroyed())) autoUpdater.quitAndInstall(true, true);
    else if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  });
  n.show();
  /* Sans clic, la mise à jour s'installe en silence à la fermeture du processus d'arrière-plan. */
  if (CHECK_MODE) setTimeout(quitIfIdle, 20 * 60 * 1000);
}
function quitIfIdle() { if (CHECK_MODE && (!win || win.isDestroyed())) app.quit(); }

/* Tâche planifiée Windows (compte de l'utilisateur, sans droits admin) : vérification toutes les 3 h, appli fermée. */
function ensureUpdateTask() {
  if (process.platform !== 'win32') return;
  const fs = require('fs');
  const flag = path.join(app.getPath('userData'), 'update-task.txt');
  const sig = app.getVersion() + '|' + process.execPath;
  try { if (fs.readFileSync(flag, 'utf8') === sig) return; } catch (e) { /* à créer */ }
  const tr = `"${process.execPath}" --check-update`;
  execFile('schtasks.exe', ['/Create', '/F', '/TN', TASK_NAME, '/TR', tr, '/SC', 'HOURLY', '/MO', '3'], { windowsHide: true }, err => {
    if (!err) try { fs.writeFileSync(flag, sig); } catch (e) { /* tant pis, réessai au prochain lancement */ }
  });
}


/* Connexion Google : Google refuse les fenêtres intégrées, on passe par le navigateur de l'ordinateur.
   La page de connexion renvoie le jeton vers un petit serveur local éphémère (127.0.0.1). */
const AUTH_PAGE = 'https://primesyntaxtiktok.github.io/FORTDEX/auth.html';
let authFlow = null;
function stopAuth(err) {
  if (!authFlow) return;
  const f = authFlow; authFlow = null;
  clearTimeout(f.timer);
  setTimeout(() => { try { f.srv.close(); } catch (e) { /* déjà fermé */ } }, 800);
  if (err) f.reject(err);
}
function authPage(ok, en) {
  const t = ok ? (en ? 'Signed in!' : 'Connexion réussie !') : (en ? 'Sign-in failed' : 'Échec de la connexion');
  const m = ok ? (en ? 'You can close this tab and go back to FortDex.' : 'Tu peux fermer cet onglet et revenir dans FortDex.') : (en ? 'Go back to FortDex and try again.' : 'Reviens dans FortDex et réessaie.');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FortDex</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#090b10;color:#f3f5f9;font-family:Segoe UI,system-ui,sans-serif;text-align:center"><div><div style="font-size:54px">${ok ? '✅' : '⚠️'}</div><h1 style="margin:12px 0 6px;font-size:22px">${t}</h1><p style="color:#98a1b3;margin:0">${m}</p></div><script>setTimeout(function(){window.close()},1200)</script></body>`;
}
function signIn(opts) {
  return new Promise((resolve, reject) => {
    const state = String(opts && opts.state || '');
    const en = opts && opts.lang === 'en';
    if (!/^[a-f0-9]{32}$/.test(state)) { reject(new Error('state')); return; }
    stopAuth(new Error('cancelled'));
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/cb') { res.writeHead(404); res.end(); return; }
      const id = u.searchParams.get('id');
      const ok = u.searchParams.get('state') === state && !!id && id.length < 8000;
      res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(authPage(ok, en));
      if (!ok) return;
      stopAuth();
      resolve({ state, idToken: id });
      if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
    });
    srv.on('error', e => { stopAuth(); reject(e); });
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      authFlow = { srv, reject, timer: setTimeout(() => stopAuth(new Error('timeout')), 10 * 60 * 1000) };
      shell.openExternal(`${AUTH_PAGE}?app=windows&port=${port}&state=${state}&lang=${en ? 'en' : 'fr'}`);
    });
  });
}

/* Windows Hello (visage, empreinte ou code PIN Windows) via l'API WinRT UserConsentVerifier. */
const HELLO_PS = `param([string]$Mode,[string]$Msg)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
function Await($op,[Type]$t){$k=$asTask.MakeGenericMethod($t).Invoke($null,@($op));$k.Wait(-1)|Out-Null;$k.Result}
$null=[Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
if($Mode -eq 'check'){Await ([Windows.Security.Credentials.UI.UserConsentVerifier]::CheckAvailabilityAsync()) ([Windows.Security.Credentials.UI.UserConsentVerifierAvailability])}
else{Await ([Windows.Security.Credentials.UI.UserConsentVerifier]::RequestVerificationAsync($Msg)) ([Windows.Security.Credentials.UI.UserConsentVerificationResult])}`;
function hello(mode, msg) {
  return new Promise(resolve => {
    if (process.platform !== 'win32') { resolve(''); return; }
    const script = `& {${HELLO_PS}} -Mode '${mode === 'verify' ? 'verify' : 'check'}' -Msg '${String(msg || 'FortDex').replace(/'/g, "''").slice(0, 120)}'`;
    const enc = Buffer.from(script, 'utf16le').toString('base64');
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', enc], { windowsHide: true, timeout: mode === 'verify' ? 120000 : 15000 }, (err, out) => {
      resolve(err ? '' : String(out || '').trim());
    });
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1380, height: 880, minWidth: 420, minHeight: 600,
    backgroundColor: '#090b10',
    title: 'FortDex',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r'))) { win.webContents.reload(); e.preventDefault(); }
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.type === 'keyDown' && input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  win.loadURL('app://fortdex/index.html');

  // Contrôle automatique (CI / développement) : capture l'écran puis quitte.
  if (process.env.FORTDEX_SNAPSHOT) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const img = await win.webContents.capturePage();
      require('fs').writeFileSync(process.env.FORTDEX_SNAPSHOT, img.toPNG());
      app.quit();
    }, Number(process.env.FORTDEX_SNAPSHOT_DELAY) || 3000));
  }
}

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const { pathname } = new URL(req.url);
    const rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR)) return new Response('Interdit', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });

  ipcMain.handle('fortdex:check', () => { if (app.isPackaged) return autoUpdater.checkForUpdates().then(() => true).catch(e => { send({ status: 'error', message: String(e.message || e) }); return false; }); send({ status: 'uptodate' }); return true; });
  ipcMain.handle('fortdex:install', () => { if (updateState.status === 'ready') { flushStorage(); setImmediate(() => autoUpdater.quitAndInstall(false, true)); } });
  ipcMain.handle('fortdex:state', () => updateState);
  ipcMain.handle('fortdex:open', (e, url) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); });
  ipcMain.handle('fortdex:signin', (e, opts) => signIn(opts));
  ipcMain.handle('fortdex:signin-cancel', () => stopAuth(new Error('cancelled')));
  ipcMain.handle('fortdex:hello', async (e, mode, msg) => {
    const r = await hello(mode, msg);
    if (mode === 'verify' && win && !win.isDestroyed()) win.focus();
    return r;
  });

  if (CHECK_MODE) {
    if (!app.isPackaged) { app.quit(); return; }
    setupUpdater();
    setTimeout(quitIfIdle, 30 * 60 * 1000);
    return;
  }
  createWindow();
  if (app.isPackaged) { setupUpdater(); ensureUpdateTask(); }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

/* Écrit sur le disque les données de l'appli (éclats, collection) avant de fermer ou d'installer. */
function flushStorage() { try { session.defaultSession.flushStorageData(); } catch (e) { /* rien à écrire */ } }
app.on('before-quit', flushStorage);
app.on('window-all-closed', () => app.quit());
