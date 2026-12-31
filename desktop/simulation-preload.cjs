const { contextBridge, ipcRenderer } = require('electron')

// Le serveur héberge la simulation sans occuper un poste de joueur.
// La fenêtre de jeu n’a accès ni aux fichiers ni au mot de passe.
contextBridge.exposeInMainWorld('quaiLan', {
  server: true,
  version: process.argv.find(arg => arg.startsWith('--quai-version='))?.split('=')[1],
  revision: process.argv.find(arg => arg.startsWith('--quai-revision='))?.split('=')[1],
  host: () => ipcRenderer.invoke('lan:host'),
  leave: () => ipcRenderer.invoke('lan:leave'),
  ownsCareer: id => ipcRenderer.invoke('lan:owns-career', id),
  receive(callback) { ipcRenderer.on('lan:event', (_event, data) => callback(data)) },
  sendLobby: data => ipcRenderer.send('lan:lobby', data),
  sendState: data => ipcRenderer.send('lan:state', data),
  sendReceipt: data => ipcRenderer.send('lan:receipt', data),
  onAdmin(callback) { ipcRenderer.on('simulation:command', (_event, data) => callback(data)) },
  report: data => ipcRenderer.send('simulation:report', data),
  persist: (slot, text) => ipcRenderer.sendSync('simulation:persist', slot, text),
  restore: (slot, backup = false) => ipcRenderer.sendSync('simulation:restore', slot, backup)
})
