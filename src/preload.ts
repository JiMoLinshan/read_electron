import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type DesktopApi } from './shared/api';

const desktopApi: DesktopApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.getAppInfo),
  listBooks: () => ipcRenderer.invoke(IPC_CHANNELS.listBooks),
  importBooks: () => ipcRenderer.invoke(IPC_CHANNELS.importBooks),
};

contextBridge.exposeInMainWorld('desktop', desktopApi);
