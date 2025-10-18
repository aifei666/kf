import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { ConfigStore, getDefaultConfig } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {BrowserWindow | null} */
let mainWindow = null;
/** @type {Tray | null} */
let tray = null;
let configStore = null;
let quittingExplicitly = false;

// Single instance lock
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  const cfg = configStore?.getAll?.() || getDefaultConfig();
  const isNarrow = !!cfg.narrowMode;
  const width = isNarrow ? 390 : Math.max(600, cfg.width || 900);
  const height = Math.max(480, cfg.height || 640);

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: isNarrow ? 390 : 600,
    minHeight: 480,
    show: false,
    resizable: true,
    useContentSize: true,
    backgroundColor: cfg.theme === 'dark' ? '#111111' : '#ffffff',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      devTools: true
    }
  });

  // Enforce fixed narrow width when narrow mode is enabled
  if (isNarrow) {
    mainWindow.setMinimumSize(390, 480);
    mainWindow.setMaximumSize(390, 100000);
  } else {
    mainWindow.setMinimumSize(600, 480);
    mainWindow.setMaximumSize(100000, 100000);
  }

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.show();
  });

  // Security: block external navigation
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Allow only http(s) to open externally
    shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
    }
  });

  const indexPath = path.join(__dirname, '../renderer/index.html');
  mainWindow.loadFile(indexPath);

  mainWindow.on('close', (event) => {
    const cfg = configStore.getAll();
    if (!quittingExplicitly && cfg.closeToTray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('resize', () => {
    if (!mainWindow) return;
    const [w, h] = mainWindow.getContentSize();
    const current = configStore.getAll();
    const patch = { height: h };
    if (!current.narrowMode) {
      patch.width = w;
    }
    configStore.set(patch);
    broadcastConfig();
  });
}

function broadcastConfig() {
  if (!mainWindow) return;
  const cfg = configStore.getAll();
  mainWindow.webContents.send('config:changed', cfg);
}

function createTray() {
  // Minimal 16x16 png as base64 dot icon
  const base64Png =
    'iVBORw0KGgoAAAANSUhEUgAAAA4AAAAOCAYAAAAfSC3RAAAALElEQVQoka3NsQkAMAwD0T1W0i1wH4lFQpQJ7sVQhJjvQ0d3m9k+v1+g5Tqk6i2wC4k3NQC9w5pQAAAAASUVORK5CYII=';
  const image = nativeImage.createFromDataURL(`data:image/png;base64,${base64Png}`);
  tray = new Tray(image);
  tray.setToolTip('Electron Shell App');
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) mainWindow.hide();
    else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  buildTrayMenu();
}

function buildTrayMenu() {
  if (!tray) return;
  const cfg = configStore.getAll();
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      }
    },
    { type: 'separator' },
    {
      label: cfg.narrowMode ? 'Disable Narrow Mode' : 'Enable Narrow Mode',
      click: () => toggleNarrowMode()
    },
    {
      label: cfg.theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
      click: () => toggleTheme()
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        quittingExplicitly = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(contextMenu);
}

function toggleNarrowMode() {
  const current = configStore.getAll();
  const next = !current.narrowMode;
  configStore.set({ narrowMode: next });
  if (mainWindow) {
    const [w, h] = mainWindow.getContentSize();
    if (next) {
      // Switching to narrow
      mainWindow.setResizable(true);
      mainWindow.setMinimumSize(390, 480);
      mainWindow.setMaximumSize(390, 100000);
      mainWindow.setSize(390, h);
    } else {
      // Switching to normal
      const width = Math.max(600, current.width || 900);
      mainWindow.setResizable(true);
      mainWindow.setMinimumSize(600, 480);
      mainWindow.setMaximumSize(100000, 100000);
      mainWindow.setSize(width, h);
    }
  }
  broadcastConfig();
  buildTrayMenu();
}

function toggleTheme() {
  const current = configStore.getAll();
  const next = current.theme === 'dark' ? 'light' : 'dark';
  configStore.set({ theme: next });
  if (mainWindow) {
    mainWindow.setBackgroundColor(next === 'dark' ? '#111111' : '#ffffff');
  }
  broadcastConfig();
  buildTrayMenu();
}

function setupIpc() {
  ipcMain.handle('config:get', () => {
    return configStore.getAll();
  });
  ipcMain.handle('config:set', (event, patch) => {
    const updated = configStore.set(patch || {});
    broadcastConfig();
    buildTrayMenu();
    return updated;
  });
  ipcMain.handle('app:toggle-narrow', () => {
    toggleNarrowMode();
    return configStore.getAll();
  });
  ipcMain.handle('app:toggle-theme', () => {
    toggleTheme();
    return configStore.getAll();
  });
  ipcMain.handle('app:show', () => {
    mainWindow?.show();
    return true;
  });
  ipcMain.handle('app:hide', () => {
    mainWindow?.hide();
    return true;
  });
  ipcMain.handle('app:quit', () => {
    quittingExplicitly = true;
    app.quit();
    return true;
  });
}

app.whenReady().then(() => {
  configStore = new ConfigStore();
  createWindow();
  createTray();
  setupIpc();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, keep app running in tray if enabled
  const cfg = configStore?.getAll?.() || getDefaultConfig();
  if (process.platform !== 'darwin' && !cfg.closeToTray) {
    app.quit();
  }
});
