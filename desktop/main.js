// Daymark desktop shell: serves the static PWA over a local HTTP origin so the
// service worker, localStorage, and Supabase sync all behave exactly as in a browser.
const { app, BrowserWindow, Menu, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = () => app.getAppPath();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

let server = null;
let win = null;

function initAutoUpdate() {
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = false;
    autoUpdater.on('update-available', () => {
      dialog.showMessageBox(win, {
        type: 'info',
        buttons: ['Download', 'Later'],
        defaultId: 0,
        cancelId: 1,
        title: 'Update available',
        message: 'A new version of Daymark is available.',
        detail: 'Download it now? The app will restart to finish installing.'
      }).then((r) => { if (r.response === 0) autoUpdater.downloadUpdate(); });
    });
    autoUpdater.on('update-downloaded', () => {
      dialog.showMessageBox(win, {
        type: 'info',
        buttons: ['Restart now', 'Later'],
        defaultId: 0,
        cancelId: 1,
        title: 'Update ready',
        message: 'Daymark has been updated.',
        detail: 'Restart the app to finish installing the new version.'
      }).then((r) => { if (r.response === 0) autoUpdater.quitAndInstall(); });
    });
    autoUpdater.on('error', (e) => console.warn('Daymark update check failed:', e.message));
    autoUpdater.checkForUpdates().catch(() => {});
    setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000);
  } catch (e) {
    console.warn('Auto-update unavailable:', e.message);
  }
}

function startServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost');
        const root = ROOT();
        let file = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
        if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-cache'
        });
        fs.createReadStream(file).pipe(res);
      } catch {
        res.writeHead(500); res.end();
      }
    });
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(async () => {
    const port = await startServer();
    win = new BrowserWindow({
      width: 1280,
      height: 840,
      minWidth: 380,
      minHeight: 600,
      autoHideMenuBar: true,
      backgroundColor: '#f5f6fa',
      icon: path.join(ROOT(), 'icon-512.png'),
      webPreferences: { contextIsolation: true, nodeIntegration: false }
    });
    Menu.setApplicationMenu(null);
    win.loadURL(`http://127.0.0.1:${port}/`);
    if (app.isPackaged) initAutoUpdate();
  });
}
app.on('window-all-closed', () => { if (server) server.close(); app.quit(); });
