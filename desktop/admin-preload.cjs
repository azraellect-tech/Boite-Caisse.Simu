const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('quaiAdmin', {
  command: (action, data) => ipcRenderer.send('admin:command', action, data),
  receive(callback) {
    ipcRenderer.on('admin:state', (_event, data) => callback(data))
    ipcRenderer.send('admin:command', 'ready')
  }
})
