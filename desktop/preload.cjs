const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('quaiLan', {
  host: () => ipcRenderer.invoke('lan:host'),
  join: address => ipcRenderer.invoke('lan:join', address),
  leave: () => ipcRenderer.invoke('lan:leave'),
  sendInput: data => ipcRenderer.send('lan:input', data),
  sendState: data => ipcRenderer.send('lan:state', data),
  receive(callback) {
    ipcRenderer.on('lan:event', (_event, data) => callback(data))
  }
})
