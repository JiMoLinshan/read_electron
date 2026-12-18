const { app, BrowserWindow, ipcMain } = require('electron/main')
const path = require('node:path')

if (require('electron-squirrel-startup')) app.quit()

if (app.isPackaged) {
  require('update-electron-app')({ repo: 'JiMoLinshan/read_electron' })
}


const createWindow = () => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  })

  // win.webContents.openDevTools()
  if (!app.isPackaged) win.webContents.openDevTools()
  win.loadFile('index.html')
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})