import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { updateElectronApp } from 'update-electron-app';
import { IPC_CHANNELS, type AppInfo } from './shared/api';
import { importBooks, listBooks } from './main/library';
import { closeDb } from './main/db';

// Windows 安装/卸载时由 Squirrel 启动的快捷方式，不创建窗口。
if (started) {
  app.quit();
}

if (app.isPackaged) {
  updateElectronApp({ repo: 'JiMoLinshan/read_electron' });
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.getAppInfo, (): AppInfo => {
    return {
      appVersion: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch,
    };
  });

  ipcMain.handle(IPC_CHANNELS.listBooks, () => listBooks());
  ipcMain.handle(IPC_CHANNELS.importBooks, (event) => {
    const parent = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    return importBooks(parent);
  });
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 880,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f2ede3',
    title: '小说阅读器',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  if (!app.isPackaged) {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      const isToggleShortcut =
        input.key === 'F12' ||
        ((input.control || input.meta) &&
          input.shift &&
          input.key.toLowerCase() === 'i');
      if (!isToggleShortcut) return;
      event.preventDefault();
      mainWindow.webContents.toggleDevTools();
    });

    if (process.env.ELECTRON_OPEN_DEVTOOLS !== '0') {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  }
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  closeDb();
});
