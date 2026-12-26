const { app, BrowserWindow, Menu, net, protocol } = require('electron')
const { resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')

const scheme = 'quai07'
const gameUrl = `${scheme}://jeu/`
const assets = resolve(__dirname, '../public')

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}])

app.setName('Quai 07')
const profile = app.commandLine.getSwitchValue('user-data-dir')
app.setPath('userData', resolve(profile || resolve(app.getPath('appData'), 'Quai 07')))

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
  if (filename !== resolve(assets, 'index.html')) return response

  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'")
  return new Response(response.body, { status: response.status, headers })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let game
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
      width: 1280,
      height: 800,
      minWidth: 640,
      minHeight: 420,
      title: 'Quai 07',
      backgroundColor: '#14232e',
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
    })
    game.on('closed', () => { game = null })
    game.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    game.webContents.on('will-navigate', event => event.preventDefault())
    await game.loadURL(gameUrl)
  }).catch(error => {
    console.error('Quai 07 ne peut pas démarrer.', error)
    app.exit(1)
  })
}
