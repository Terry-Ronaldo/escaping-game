const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  toggleFullscreen: () => ipcRenderer.invoke('fs:toggle'),
  isFullscreen: () => ipcRenderer.invoke('fs:get'),
  quit: () => ipcRenderer.invoke('app:quit')
});
