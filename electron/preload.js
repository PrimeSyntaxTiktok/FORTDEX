const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fortdexDesktop', {
  check: () => ipcRenderer.invoke('fortdex:check'),
  install: () => ipcRenderer.invoke('fortdex:install'),
  openExternal: url => ipcRenderer.invoke('fortdex:open', url),
  onUpdate: cb => {
    ipcRenderer.on('fortdex:update', (_e, state) => cb(state));
    ipcRenderer.invoke('fortdex:state').then(cb);
  },
});
