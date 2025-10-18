import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (patch) => ipcRenderer.invoke('config:set', patch),
  toggleNarrow: () => ipcRenderer.invoke('app:toggle-narrow'),
  toggleTheme: () => ipcRenderer.invoke('app:toggle-theme'),
  showApp: () => ipcRenderer.invoke('app:show'),
  hideApp: () => ipcRenderer.invoke('app:hide'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  onConfigChanged: (callback) => {
    const listener = (_event, cfg) => callback(cfg);
    ipcRenderer.on('config:changed', listener);
    return () => ipcRenderer.removeListener('config:changed', listener);
  }
};

contextBridge.exposeInMainWorld('api', api);
