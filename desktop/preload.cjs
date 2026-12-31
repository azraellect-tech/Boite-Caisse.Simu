const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('quaiLan', {
  version: process.argv.find(arg => arg.startsWith('--quai-version='))?.split('=')[1],
  revision: process.argv.find(arg => arg.startsWith('--quai-revision='))?.split('=')[1],
  benchmarkInfo: () => ipcRenderer.invoke('benchmark:info'),
  ownsCareer: id => ipcRenderer.invoke('lan:owns-career', id),
  host: () => ipcRenderer.invoke('lan:host'),
  join: (address, password) => ipcRenderer.invoke('lan:join', address, password),
  leave: () => ipcRenderer.invoke('lan:leave'),
  sendLobby: data => ipcRenderer.send('lan:lobby', data),
  sendInput: data => ipcRenderer.send('lan:input', data),
  sendState: data => ipcRenderer.send('lan:state', data),
  sendCommand: data => ipcRenderer.send('lan:command', data),
  sendReceipt: data => ipcRenderer.send('lan:receipt', data),
  receive(callback) {
    ipcRenderer.on('lan:event', (_event, data) => callback(data))
  }
})
