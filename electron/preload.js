const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fortdexDesktop', {
  check: () => ipcRenderer.invoke('fortdex:check'),
  install: () => ipcRenderer.invoke('fortdex:install'),
  openExternal: url => ipcRenderer.invoke('fortdex:open', url),
  signIn: opts => ipcRenderer.invoke('fortdex:signin', opts),
  cancelSignIn: () => ipcRenderer.invoke('fortdex:signin-cancel'),
  hello: (mode, msg) => ipcRenderer.invoke('fortdex:hello', mode, msg),
  onUpdate: cb => {
    ipcRenderer.on('fortdex:update', (_e, state) => cb(state));
    ipcRenderer.invoke('fortdex:state').then(cb);
  },
});
