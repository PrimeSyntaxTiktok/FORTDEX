// FortDex — processus principal Electron (Windows).
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const { autoUpdater } = require('electron-updater');

const APP_DIR = path.join(__dirname, '..', 'app');
let win = null;
let updateState = { status: 'idle' };

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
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
  autoUpdater.on('update-downloaded', info => send({ status: 'ready', version: info.version }));
  autoUpdater.on('error', err => send({ status: 'error', message: String(err && err.message || err).slice(0, 200) }));
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, 4000);
  setInterval(check, 4 * 60 * 60 * 1000);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1380, height: 880, minWidth: 420, minHeight: 600,
    backgroundColor: '#070b1a',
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
  ipcMain.handle('fortdex:install', () => { if (updateState.status === 'ready') setImmediate(() => autoUpdater.quitAndInstall(false, true)); });
  ipcMain.handle('fortdex:state', () => updateState);
  ipcMain.handle('fortdex:open', (e, url) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); });

  createWindow();
  if (app.isPackaged) setupUpdater();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => app.quit());
