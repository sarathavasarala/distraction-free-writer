const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const DEV_SERVER_URL = process.env.ELECTRON_RENDERER_URL || '';

let mainWindow = null;

function loadWithRetry(url, attempt = 0) {
  mainWindow.loadURL(url).catch(() => {
    if (attempt >= 60) return;
    setTimeout(() => loadWithRetry(url, attempt + 1), 500);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 720,
    minHeight: 480,
    title: 'Distraction Free Writer',
    backgroundColor: '#faf9f7',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 20 },
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  const syncFullscreenClass = (isFull) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents
      .executeJavaScript(
        `document.documentElement.classList.toggle('electron-fullscreen', ${Boolean(isFull)})`
      )
      .catch(() => {});
  };

  mainWindow.on('enter-full-screen', () => syncFullscreenClass(true));
  mainWindow.on('leave-full-screen', () => syncFullscreenClass(false));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (DEV_SERVER_URL) {
    loadWithRetry(DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(createWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
