const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('compactVoice', {
  action: (action) => ipcRenderer.send('compact-voice:action', action),
  onState: (callback) => ipcRenderer.on('compact-voice:state', (_event, state) => callback(state)),
});
