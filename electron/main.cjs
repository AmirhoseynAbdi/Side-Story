const { app, BrowserWindow, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const http = require('http');
const path = require('path');

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PREFERRED_PORT = 41731;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let staticServer = null;

function createStaticRequestHandler() {
  return (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }

    let pathname = '/';
    try {
      pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }

    const relativePath = pathname.replace(/^\/+/, '');
    let filePath = path.resolve(DIST_DIR, relativePath || 'index.html');

    if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }

    const serveFile = (targetPath) => {
      fs.readFile(targetPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end();
          return;
        }
        const ext = path.extname(targetPath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        if (req.method === 'HEAD') {
          res.end();
        } else {
          res.end(data);
        }
      });
    };

    fs.stat(filePath, (err, stats) => {
      if (!err && stats.isFile()) {
        serveFile(filePath);
        return;
      }
      if (!err && stats.isDirectory()) {
        serveFile(path.join(filePath, 'index.html'));
        return;
      }
      // Missing static asset (has an extension) -> 404; otherwise SPA fallback
      if (path.extname(filePath)) {
        res.writeHead(404);
        res.end();
        return;
      }
      serveFile(path.join(DIST_DIR, 'index.html'));
    });
  };
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(createStaticRequestHandler());

    const listenOnPort = (port) => {
      const onError = (err) => {
        if (err && err.code === 'EADDRINUSE' && port !== 0) {
          server.removeListener('error', onError);
          listenOnPort(0);
          return;
        }
        reject(err);
      };
      server.once('error', onError);
      server.listen(port, 'localhost', () => {
        server.removeListener('error', onError);
        const addr = server.address();
        staticServer = server;
        resolve(`http://localhost:${addr.port}/`);
      });
    };

    listenOnPort(PREFERRED_PORT);
  });
}

function isAuthPopupUrl(url) {
  try {
    const { hostname } = new URL(url);
    return (
      hostname.endsWith('firebaseapp.com') ||
      hostname.endsWith('google.com') ||
      hostname.endsWith('googleapis.com')
    );
  } catch {
    return false;
  }
}

function setupAutoUpdater(mainWindow) {
  if (!app.isPackaged) {
    return;
  }

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('error', (err) => {
    console.warn('Auto-updater check failed:', err?.message || err);
  });

  autoUpdater.on('update-downloaded', (info) => {
    dialog
      .showMessageBox(mainWindow, {
        type: 'info',
        buttons: ['Restart & Update', 'Later'],
        defaultId: 0,
        cancelId: 1,
        title: 'Update Ready',
        message: `Side Story v${info.version} has been downloaded.`,
        detail: 'Restart the application now to install the update, or it will install automatically when you close the app.',
      })
      .then(({ response }) => {
        if (response === 0) {
          autoUpdater.quitAndInstall();
        }
      })
      .catch(() => {});
  });

  autoUpdater.checkForUpdatesAndNotify().catch(() => {});
}

let appBaseUrl = null;

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: 'Side Story',
    backgroundColor: '#120f0c',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAuthPopupUrl(url)) {
      return { action: 'allow' };
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else if (appBaseUrl) {
    win.loadURL(appBaseUrl);
  } else {
    win.loadFile(path.join(DIST_DIR, 'index.html'));
  }

  return win;
}

app.whenReady().then(async () => {
  if (!process.env.VITE_DEV_SERVER_URL) {
    try {
      appBaseUrl = await startStaticServer();
    } catch (err) {
      console.error('Failed to start static asset server:', err);
    }
  }

  const mainWindow = createMainWindow();
  setupAutoUpdater(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  if (staticServer) {
    staticServer.close();
    staticServer = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
