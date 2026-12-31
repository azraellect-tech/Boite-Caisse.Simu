const { app, BrowserWindow, Menu, Tray, nativeImage, ipcMain, net, protocol, clipboard } = require('electron')
const { resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')
const { cpus } = require('node:os')
const { randomUUID } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } = require('node:fs')
const { createLan, isPlayerId } = require('./lan.cjs')
const { quaiRevision } = require('../package.json')

const scheme = 'quai07'
const gameUrl = scheme + '://jeu/'
const adminUrl = scheme + '://admin/'
const assets = resolve(__dirname, '../public')
const windows = process.platform === 'win32'
const appId = 'tech.azraellect.quai07.serveur'
const title = 'Quai 07 Serveur'
const profile = resolve(app.commandLine.getSwitchValue('user-data-dir') || resolve(app.getPath('appData'), title))
const directory = resolve(profile, 'carrieres')
const configFile = resolve(profile, 'serveur.json')
const iconPath = resolve(app.isPackaged ? process.resourcesPath : __dirname, 'quai-07.ico')
app.setName(title)
app.setPath('userData', profile)
if (windows) app.setAppUserModelId(appId)
protocol.registerSchemesAsPrivileged([{
  scheme, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}])

// Les deux pages sont isolées par origine. Le tableau de bord ne sert
// que ses trois fichiers publics, jamais les préchargements ni Node.
async function serve(request) {
  const url = new URL(request.url)
  const admin = url.host === 'admin'
  if (request.method !== 'GET' || (!admin && url.host !== 'jeu')) return new Response(null, { status: 404 })
  let file
  if (admin) {
    const asset = new Map([['/', 'admin.html'], ['/admin.css', 'admin.css'], ['/admin.js', 'admin.js']]).get(url.pathname)
    if (!asset) return new Response(null, { status: 404 })
    file = resolve(__dirname, asset)
  } else {
    try {
      file = resolve(assets, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
    } catch { return new Response(null, { status: 400 }) }
    if (!file.startsWith(assets + sep)) return new Response(null, { status: 404 })
  }
  try {
    const response = await net.fetch(pathToFileURL(file).href, { headers: request.headers })
    if (!file.endsWith('.html')) return response
    const headers = new Headers(response.headers)
    const css = admin ? "'self'" : "'self' 'unsafe-inline'"
    headers.set('Content-Security-Policy', "default-src 'self'; style-src " + css + "; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'")
    return new Response(response.body, { status: response.status, headers })
  } catch { return new Response(null, { status: 404 }) }
}

function read(file) {
  try { return readFileSync(file, 'utf8') }
  catch (err) {
    if (err.code !== 'ENOENT') throw err
    return null
  }
}

// Écrire puis vider le fichier temporaire sur le même volume avant la
// substitution. Une coupure laisse la dernière version complète en place.
function replace(file, text) {
  const tmp = file + '.tmp'
  try {
    writeFileSync(tmp, text, { mode: 0o600, flush: true })
    renameSync(tmp, file)
  } catch (error) {
    try { unlinkSync(tmp) } catch {}
    throw error
  }
}
function playerId() {
  const file = resolve(profile, 'lan-player-id')
  const id = read(file)?.trim()
  if (isPlayerId(id)) return id
  if (id !== undefined) throw Error('Profil serveur illisible')
  const next = randomUUID()
  replace(file, next + '\n')
  return next
}
const slots = [1, 2, 3]
const saveFile = slot => resolve(directory, 'carriere-' + slot + '.json')
const readable = text => {
  if (!text) return false
  try {
    const data = JSON.parse(text)
    return data !== null && typeof data === 'object' && !Array.isArray(data)
  } catch { return false }
}
// Une carrière peut être du JSON valide et rester incompatible avec les
// règles du jeu. Le moteur peut alors demander explicitement sa sauvegarde.
let recoveredSlot = null
function restore(slot, backupOnly = false) {
  const file = saveFile(slot)
  let text = '!'
  if (!backupOnly && recoveredSlot !== slot) {
    try { text = read(file) } catch {}
    if (readable(text)) return text
  }
  const backup = read(file + '.bak')
  if (readable(backup)) {
    if (recoveredSlot !== slot) log('Lecture de la copie de secours de la carrière ' + slot + '.', 'warn')
    recoveredSlot = slot
    return backup
  }
  // null seul autorise une création. Un fichier corrompu ne doit jamais
  // devenir un emplacement vide par erreur.
  return text === null && backup === null ? null : '!'
}
function persist(slot, text) {
  if (typeof text !== 'string' || !readable(text)) return false
  const file = saveFile(slot)
  const old = read(file)
  if (old === text) return true
  // Après reprise, ne pas écraser la seule copie saine avec le fichier
  // rejeté. Une erreur de remplacement laisse cette protection en place.
  if (recoveredSlot !== slot && readable(old)) replace(file + '.bak', old)
  replace(file, text)
  recoveredSlot = null
  return true
}
function settings() {
  const names = slots.map(i => 'Entrepôt ' + String(i).padStart(2, '0'))
  try {
    const saved = JSON.parse(read(configFile))
    for (const [i, name] of names.entries()) names[i] = clean(saved?.names?.[i]) || name
    return { names, slot: slots.includes(saved?.slot) ? saved.slot : 1, career: saved?.career !== false }
  } catch { return { names, slot: 1, career: true } }
}
function clean(name) {
  return typeof name === 'string' ? name.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 40) : ''
}

let admin, simulation, tray, config, password = '', identity
let closing = false, startedAt = 0, quitting = false, startup, shutdown, ticker, serial = 0
const history = []
const instant = () => new Date().toLocaleTimeString('fr-FR', { hour12: false })
let report = { status: 'closed' }
let metrics = { cpu: 0, ram: 0 }
const logical = Math.max(1, cpus().length)
let cpuTimes = new Map(), measuredAt = performance.now()
const peers = new Map()
const lan = createLan(data => {
  if (!simulation || simulation.isDestroyed()) return
  if (data.kind === 'connected') {
    peers.set(data.slot, ++serial)
    log('Connexion au poste J' + (data.slot + 1) + '.')
  } else if (data.kind === 'peer-left') {
    peers.delete(data.slot)
    log('Déconnexion du poste J' + (data.slot + 1) + '.')
  }
  simulation.webContents.send('lan:event', data)
})
function log(text, kind = 'info') {
  if (!text || history[0]?.text === text) return
  history.unshift({ time: instant(), text, kind })
  if (history.length > 50) history.pop()
}
function send() {
  if (!admin || admin.isDestroyed()) return
  const stats = lan.stats().map(p => ({ slot: p.slot, ping: p.ping, connection: peers.get(p.slot) }))
  const state = { ...report, status: closing ? 'stopping' : report.status }
  admin.webContents.send('admin:state', { config, state, history, stats, metrics,
    seconds: startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0,
    tray: !!tray, version: app.getVersion(), revision: quaiRevision || '' })
}
function measure() {
  const now = performance.now(), recent = new Map()
  let cpu = 0, ram = 0
  for (const item of app.getAppMetrics()) {
    // Mesurer le temps processeur du serveur et de ses fenêtres sur la
    // capacité totale du PC. Chaque nouveau processus initialise son compteur.
    const key = item.pid + '/' + item.creationTime
    const total = item.cpu.cumulativeCPUUsage
    if (Number.isFinite(total)) {
      const delta = Math.max(0, total - (cpuTimes.get(key) ?? total))
      cpu += 100 * delta / ((now - measuredAt) / 1000) / logical
      recent.set(key, total)
    } else cpu += item.cpu.percentCPUUsage
    ram += item.memory.workingSetSize
  }
  cpuTimes = recent
  measuredAt = now
  metrics = { cpu: Math.min(100, Math.round(cpu * 10) / 10), ram: Math.round(ram / 1024) }
  send()
}
const trusted = (event, win, url) => !!win && !win.isDestroyed() &&
  event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && event.senderFrame.url === url
const fromGame = event => trusted(event, simulation, gameUrl)
const fromAdmin = event => trusted(event, admin, adminUrl)
const hasCareer = (event, slot) => fromGame(event) && config.career && slot === config.slot

ipcMain.on('simulation:restore', (event, slot, backup) => {
  let text = '!'
  if (hasCareer(event, slot)) {
    try { text = restore(slot, backup === true) }
    catch { log('Lecture de la carrière impossible.', 'error') }
  }
  event.returnValue = text
})
ipcMain.on('simulation:persist', (event, slot, text) => {
  let ok = false
  if (hasCareer(event, slot)) {
    try { ok = persist(slot, text) } catch {}
    if (!ok) log('Écriture de la carrière impossible. Vérifiez le disque.', 'error')
  }
  event.returnValue = ok
})
ipcMain.handle('lan:host', async event => {
  if (!fromGame(event) || report.status !== 'starting' || closing) return { error: 'Ouverture annulée.' }
  try {
    identity = playerId()
    let preferredSlots = []
    if (config.career) {
      try {
        const ids = JSON.parse(restore(config.slot))?.dedicatedProfiles
        if (Array.isArray(ids) && ids.length === 4 && ids.every(id => id === null || isPlayerId(id))) preferredSlots = ids
      } catch {}
    }
    const result = await lan.host(identity, { dedicated: true, password, preferredSlots })
    if (!result.error && fromGame(event)) {
      report.addresses = result.addresses.join(' · ') || '127.0.0.1'
      log('Écoute sur le port ' + result.port + '.', 'ok')
      send()
    }
    return result
  } catch { return { error: 'Impossible d’ouvrir le profil ou le réseau.' } }
  finally { password = '' }
})
ipcMain.handle('lan:leave', event => { if (fromGame(event)) lan.leave() })
ipcMain.handle('lan:owns-career', (event, id) => fromGame(event) && !!identity && identity === id)
ipcMain.on('lan:lobby', (event, data) => { if (fromGame(event) && data) lan.sendLobby(data) })
ipcMain.on('lan:state', (event, data) => { if (fromGame(event) && data) lan.sendState(data) })
ipcMain.on('lan:receipt', (event, data) => { if (fromGame(event) && data) lan.sendReceipt(data) })
ipcMain.on('simulation:report', (event, data) => {
  if (!fromGame(event) || !['lobby', 'playing', 'paused', 'closed', 'error'].includes(data?.status)) return
  clearTimeout(startup)
  if (data.note && data.note !== report.note) log(data.note, data.status === 'error' ? 'error' : 'info')
  report = { ...report, ...data, addresses: data.addresses || report.addresses }
  if (data.status === 'closed' || data.status === 'error') finish(data.status === 'error' ? data.note || 'La simulation a été interrompue.' : '')
  else send()
})

function secure(win) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', event => event.preventDefault())
}
function command(action) {
  simulation?.webContents.send('simulation:command', { action, career: config.career,
    slot: config.slot, name: config.names[config.slot - 1] })
}
async function start(options) {
  if (simulation || closing || !options || !slots.includes(options.slot) ||
      typeof options.password !== 'string' || options.password.length > 128 ||
      typeof options.career !== 'boolean') return
  const name = clean(options.name)
  if (options.career && !name) return
  recoveredSlot = null
  config.slot = options.slot
  config.career = options.career
  if (name && config.career) config.names[options.slot - 1] = name
  try { replace(configFile, JSON.stringify(config)) }
  catch { log('Écriture des préférences impossible.', 'error'); send(); return }
  password = options.password
  startedAt = Date.now()
  report = { status: 'starting', protected: !!password }
  log(config.career ? 'Ouverture de « ' + name + ' ».' : 'Ouverture en mode libre.')
  send()
  let win
  try {
    win = simulation = new BrowserWindow({
      show: false, width: 800, height: 600, skipTaskbar: true,
      webPreferences: {
        sandbox: true, contextIsolation: true, nodeIntegration: false,
        backgroundThrottling: false, preload: resolve(__dirname, 'simulation-preload.cjs'),
        additionalArguments: ['--quai-version=' + app.getVersion(), '--quai-revision=' + (quaiRevision || '')]
      }
    })
    secure(win)
    win.webContents.setAudioMuted(true)
    win.webContents.on('render-process-gone', () => {
      if (simulation === win) finish('Simulation interrompue. La dernière sauvegarde reste disponible.')
    })
    win.on('closed', () => {
      if (simulation === win) finish('La fenêtre de simulation a été fermée.')
    })
    startup = setTimeout(() => finish('La simulation ne répond pas au démarrage.'), 30000)
    await win.loadURL(gameUrl)
    if (simulation === win) command(closing ? 'stop' : 'start')
  } catch { if (!win || simulation === win) finish('Impossible de charger la simulation.') }
}
function stop() {
  if (!simulation || closing) return
  closing = true
  clearTimeout(startup)
  log('Arrêt demandé. Attente de la simulation.')
  send()
  command('stop')
  shutdown = setTimeout(() => finish('La simulation ne répond plus. La dernière sauvegarde reste disponible.'), 15000)
}
function finish(error) {
  clearTimeout(startup)
  clearTimeout(shutdown)
  const win = simulation
  simulation = null
  closing = false
  password = ''
  startedAt = 0
  report = { status: error ? 'error' : 'closed', note: error || '', saved: report.saved }
  lan.leave()
  peers.clear()
  if (win && !win.isDestroyed()) win.destroy()
  log(error || 'Serveur arrêté.', error ? 'error' : 'info')
  send()
  if (quitting) app.quit()
}

function reveal() {
  if (!admin || admin.isDestroyed()) return
  if (admin.isMinimized()) admin.restore()
  admin.show()
  admin.focus()
}
ipcMain.on('admin:command', (event, action, data) => {
  if (!fromAdmin(event)) return
  if (action === 'ready') return send()
  if (action === 'start') return start(data)
  if (action === 'minimize') return tray ? admin.hide() : admin.minimize()
  if (action === 'copy') {
    const addresses = String(report.addresses || '').match(/(?:\d{1,3}\.){3}\d{1,3}/g)
    if (addresses?.length) clipboard.writeText(addresses[0])
    return
  }
  if (!simulation || closing) return
  if (action === 'stop') return stop()
  if (action === 'kick' && Number.isInteger(data?.slot) && data.connection &&
      peers.get(data.slot) === data.connection && lan.kick(data.slot)) {
    log('J' + (data.slot + 1) + ' a été exclu de la session.', 'warn')
    return send()
  }
  if ((action === 'save' && config.career) || (action === 'launch' && report.canStart) ||
      (action === 'next' && report.canNext)) command(action)
})

function makeTray() {
  let image = nativeImage.createFromPath(iconPath)
  if (image.isEmpty()) {
    // Hors Windows, Electron peut ignorer le conteneur ICO. Extraire
    // alors le PNG de 20 pixels livré dans l'icône multi-résolutions.
    const bytes = readFileSync(iconPath)
    for (let i = 0; i < bytes.readUInt16LE(4); i++) {
      const at = 6 + 16 * i
      if (bytes[at] !== 20) continue
      const start = bytes.readUInt32LE(at + 12)
      image = nativeImage.createFromBuffer(bytes.subarray(start, start + bytes.readUInt32LE(at + 8)))
      break
    }
  }
  if (image.isEmpty()) return
  tray = new Tray(image.resize({ width: 20, height: 20 }))
  tray.setToolTip(title)
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Afficher le serveur', click: reveal },
    { type: 'separator' },
    { label: 'Quitter le serveur', click: () => app.quit() }
  ]))
  tray.on('click', reveal)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', reveal)
  app.on('activate', reveal)
  app.on('before-quit', event => {
    quitting = true
    if (simulation) { event.preventDefault(); stop() }
  })
  app.on('will-quit', () => {
    clearInterval(ticker)
    tray?.destroy()
  })
  app.whenReady().then(async () => {
    mkdirSync(directory, { recursive: true })
    config = settings()
    protocol.handle(scheme, serve)
    Menu.setApplicationMenu(null)
    admin = new BrowserWindow({
      title, width: 1120, height: 814, minWidth: 880, minHeight: 650,
      backgroundColor: '#0a1722', icon: windows ? iconPath : undefined,
      webPreferences: {
        sandbox: true, contextIsolation: true, nodeIntegration: false,
        preload: resolve(__dirname, 'admin-preload.cjs')
      }
    })
    secure(admin)
    if (windows && app.isPackaged) {
      const launcher = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath
      admin.setAppDetails({ appId, appIconPath: launcher, appIconIndex: 0,
        relaunchCommand: '"' + launcher + '"', relaunchDisplayName: title })
    }
    if (windows || process.env.DISPLAY) {
      try { makeTray() }
      catch { tray = null; log('Zone de notification indisponible. Utilisez la barre des tâches.', 'warn') }
    }
    admin.on('close', event => {
      if (quitting) return
      if (simulation && tray) {
        event.preventDefault()
        admin.hide()
      } else {
        event.preventDefault()
        setImmediate(() => app.quit())
      }
    })
    admin.webContents.on('render-process-gone', () => { if (!quitting) admin.reload() })
    log('Console prête. Choisissez un mode puis démarrez le serveur.')
    ticker = setInterval(measure, 1000)
    await admin.loadURL(adminUrl)
  }).catch(error => {
    console.error('Impossible de démarrer Quai 07 Serveur.', error)
    app.exit(1)
  })
}
