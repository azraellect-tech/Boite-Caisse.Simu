const { app, BrowserWindow, Menu, ipcMain, net, protocol } = require('electron')
const { resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')
const { cpus, totalmem, release } = require('node:os')
const { randomUUID } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { createLan, isPlayerId } = require('./lan.cjs')
const { quaiRevision } = require('../package.json')

const scheme = 'quai07'
const gameUrl = `${scheme}://jeu/`
const assets = resolve(__dirname, '../public')

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}])

app.setName('Quai 07')
const windows = process.platform === 'win32'
const appId = 'tech.azraellect.quai07'
if (windows) app.setAppUserModelId(appId)
const profile = app.commandLine.getSwitchValue('user-data-dir')
app.setPath('userData', resolve(profile || resolve(app.getPath('appData'), 'Quai 07')))

function lanPlayerId() {
  const directory = app.getPath('userData')
  const filename = resolve(directory, 'lan-player-id')
  let id
  try {
    id = readFileSync(filename, 'utf8').trim()
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    mkdirSync(directory, { recursive: true })
    id = randomUUID()
    writeFileSync(filename, id + '\n', { flag: 'wx', mode: 0o600 })
  }
  if (!isPlayerId(id)) throw Error('Profil LAN illisible')
  return id
}

async function serveGame(request) {
  const url = new URL(request.url)
  if (url.host !== 'jeu' || request.method !== 'GET') return new Response(null, { status: 404 })

  let filename
  try {
    filename = resolve(assets, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
  } catch {
    return new Response(null, { status: 400 })
  }
  if (!filename.startsWith(assets + sep)) return new Response(null, { status: 404 })

  let response
  try {
    response = await net.fetch(pathToFileURL(filename).href, { headers: request.headers })
  } catch {
    return new Response(null, { status: 404 })
  }
  if (filename !== resolve(assets, 'index.html') && filename !== resolve(assets, 'phase0/index.html')) return response

  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'")
  return new Response(response.body, { status: response.status, headers })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let game
  const lan = createLan(data => {
    if (game && !game.isDestroyed()) game.webContents.send('lan:event', data)
  })
  const fromGame = event => event.sender === game?.webContents && event.senderFrame?.url === gameUrl
  async function beginLan(event, connect) {
    if (!fromGame(event)) return
    let playerId
    try {
      playerId = lanPlayerId()
    } catch {
      return { error: 'Le profil LAN local est illisible ou inaccessible.' }
    }
    const result = await connect(playerId)
    if (!result.error && fromGame(event)) game.webContents.setBackgroundThrottling(false)
    return result
  }
  // Données de performance uniquement, sans identifiant de poste ou de joueur.
  ipcMain.handle('benchmark:info', async event => {
    if (!fromGame(event)) return
    const launch = Math.round(process.uptime() * 1000)
    const info = await app.getGPUInfo('basic').catch(() => null)
    const gpu = info?.gpuDevice?.find(d => d.active)
    return { launch, cpu: cpus()[0]?.model, ram: Math.round(totalmem() / 2**30),
      system: process.platform + ' ' + release(), driver: gpu?.driverVersion || '' }
  })
  ipcMain.handle('lan:owns-career', (event, id) => fromGame(event) && isPlayerId(id) && id === lanPlayerId())
  ipcMain.handle('lan:host', event => beginLan(event, lan.host))
  ipcMain.handle('lan:join', (event, address, password) => {
    if (typeof address === 'string') return beginLan(event, playerId => lan.join(address, playerId, password))
  })
  ipcMain.handle('lan:leave', event => {
    if (!fromGame(event)) return
    lan.leave()
    game.webContents.setBackgroundThrottling(true)
  })
  ipcMain.on('lan:lobby', (event, data) => { if (fromGame(event) && data) lan.sendLobby(data) })
  ipcMain.on('lan:input', (event, data) => { if (fromGame(event) && data) lan.sendInput(data) })
  ipcMain.on('lan:state', (event, data) => { if (fromGame(event) && data) lan.sendState(data) })
  ipcMain.on('lan:command', (event, data) => { if (fromGame(event)) lan.sendCommand(data) })
  ipcMain.on('lan:receipt', (event, data) => { if (fromGame(event) && data) lan.sendReceipt(data) })
  app.on('second-instance', () => {
    if (!game) return
    if (game.isMinimized()) game.restore()
    game.focus()
  })
  app.on('window-all-closed', () => app.quit())

  app.whenReady().then(async () => {
    protocol.handle(scheme, serveGame)
    Menu.setApplicationMenu(null)
    game = new BrowserWindow({
      fullscreen: true,
      width: 1280,
      height: 800,
      minWidth: 640,
      minHeight: 420,
      title: 'Quai 07',
      // Windows charge lui-même les différentes tailles du fichier ICO hors de l'ASAR.
      icon: windows ? resolve(app.isPackaged ? process.resourcesPath : __dirname, 'quai-07.ico') : undefined,
      backgroundColor: '#14232e',
      webPreferences: {
        sandbox: true, contextIsolation: true, nodeIntegration: false,
        additionalArguments: ['--quai-version=' + app.getVersion(), '--quai-revision=' + (quaiRevision || '')],
        preload: resolve(__dirname, 'preload.cjs')
      }
    })
    if (windows && app.isPackaged) {
      // Une épingle doit retrouver le portable, même après suppression du dossier temporaire NSIS.
      const launcher = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath
      game.setAppDetails({
        appId, appIconPath: launcher, appIconIndex: 0,
        relaunchCommand: '"' + launcher + '"', relaunchDisplayName: app.getName()
      })
    }
    game.on('closed', () => { lan.leave(); game = null })
    game.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    game.webContents.on('will-navigate', event => event.preventDefault())
    // Sans menu natif, la bascule F11 appartient uniquement à la fenêtre du jeu.
    game.webContents.on('before-input-event', (event, input) => {
      if (input.key !== 'F11' || input.control || input.alt || input.shift || input.meta) return
      event.preventDefault()
      if (input.type === 'keyDown' && !input.isAutoRepeat) game.setFullScreen(!game.isFullScreen())
    })
    await game.loadURL(gameUrl)
  }).catch(error => {
    console.error('Quai 07 ne peut pas démarrer.', error)
    app.exit(1)
  })
}
