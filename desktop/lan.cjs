const { createServer, createConnection, isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')

const port = 47007
const revision = 34
const maxFrame = 8 * 1024 * 1024
const maxClientFrame = 2048
const drivingKeys = new Set(['z', 'q', 's', 'd', 'shift', 'j', 'k', 'h', 'u', 'o'])
const isPlayerId = value => typeof value === 'string' && value.length === 36 &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)

function localAddress(address) {
  if (!isIPv4(address)) return false
  const [a, b] = address.split('.').map(Number)
  return a === 10 || a === 127 || (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254)
}

function write(socket, data) {
  if (!socket?.writable) return
  const line = JSON.stringify(data)
  // Never silently discard a command, its receipt or part of an ordered stream.
  if (socket.writableLength > maxFrame || Buffer.byteLength(line) > maxFrame) return socket.destroy()
  socket.write(line + '\n')
}

function read(socket, consume, limit = maxFrame) {
  socket.setEncoding('utf8')
  socket.setNoDelay(true)
  // Slow shader initialisation can block a renderer on the first frame.
  // After startup only incoming traffic proves the other end is alive.
  const started = Date.now()
  let deadline = started + 8000
  const check = setInterval(() => {
    if (Date.now() > deadline) socket.destroy()
  }, 1000)
  socket.once('close', () => clearInterval(check))
  socket.on('error', () => socket.destroy())
  let pending = ''
  socket.on('data', chunk => {
    pending += chunk
    let end
    while ((end = pending.indexOf('\n')) >= 0) {
      if (end > limit) return socket.destroy()
      const line = pending.slice(0, end)
      pending = pending.slice(end + 1)
      try {
        consume(JSON.parse(line))
        deadline = Math.max(started + 30000, Date.now() + 8000)
      } catch {
        return socket.destroy()
      }
      if (socket.destroyed) return
    }
    if (pending.length > limit) socket.destroy()
  })
}

function validOperator(p) {
  return p === undefined || (p && [undefined, 'exit', 'board'].includes(p.request) &&
    (p.foot ? ['hands','scanner','film','jack'].includes(p.tool) : p.tool===undefined) &&
    Number.isInteger(p.mask) && p.mask >= 0 && p.mask <= 31 &&
    typeof p.foot === 'boolean' && typeof p.first === 'boolean' && [0, 1, 3].includes(p.view) &&
    Number.isFinite(p.yaw) && Math.abs(p.yaw) <= Math.PI &&
    Number.isFinite(p.pitch) && Math.abs(p.pitch) <= (p.foot ? 1.24 : Math.PI))
}

function validInput(data) {
  return data && Number.isSafeInteger(data.view) && data.view >= 0 &&
    Number.isSafeInteger(data.repair) && data.repair >= 0 &&
    (data.task === undefined || (typeof data.task === 'string' && /^[a-z0-9-]{1,40}$/.test(data.task) &&
      data.operator?.foot && !data.operator.request)) &&
    (data.outfit === undefined || data.outfit === '' || (typeof data.outfit === 'string' &&
      data.outfit.length >= 88 && data.outfit.length <= 96 &&
      (data.outfit.slice(56,58) !== '18' || /^00000[01]$/.test(data.outfit.slice(64,70))) &&
      /^(?:(?:0[0-9]|1[0-8])[a-f0-9]{12}){6}[0-5][0-5][0-3](?:0|1w?)(?:#[a-f0-9]{6})?$/.test(data.outfit))) &&
    validOperator(data.operator) && Array.isArray(data.keys) && data.keys.length <= drivingKeys.size &&
    data.keys.every(key => drivingKeys.has(key)) && Array.isArray(data.actions) &&
    data.actions.length <= 6 && data.actions.every(action => [-3, -1, 0, 1, 2, 3].includes(action)) &&
    Array.isArray(data.paint) && data.paint.length === 5 &&
    data.paint.every(color => typeof color === 'string' && color.length === 7 && /^#[0-9a-f]{6}$/.test(color))
}

function validCommand(message) {
  if (!message || !Number.isSafeInteger(message.id) || message.id < 1 ||
      !Number.isSafeInteger(message.day) || message.day < 1) return false
  switch (message.action) {
    case 'job':
    case 'jobStep':
      return Number.isSafeInteger(message.date) && message.date>0 && message.date<=message.day &&
        Number.isInteger(message.task) && message.task>=0 && message.task<=10 &&
        (message.dock===undefined || message.action==='job' && message.dock==='E04' && message.task>=7 && message.task<=9)
    case 'special':
      return (message.heavy===undefined || typeof message.heavy==='boolean') && Number.isSafeInteger(message.date) && message.date>=message.day && message.date<=message.day+3
    case 'mission':
      return Number.isSafeInteger(message.date) && message.date>=message.day && message.date<=message.day+3 &&
        typeof message.accepted==='boolean'
    case 'supplies':
      return Array.isArray(message.qty) && [7,15,16].includes(message.qty.length) &&
        message.qty.every(qty => Number.isInteger(qty) && qty >= 0 && qty <= 99)
    case 'contract':
      return Number.isInteger(message.slot) && message.slot >= 0 && message.slot < 5 &&
        typeof message.accepted === 'boolean'
    case 'incident':
      return Number.isSafeInteger(message.number) && message.number > 0
    case 'upgrade':
      return typeof message.item === 'string' && /^[a-z]{3,16}$/.test(message.item)
    case 'import':
      if(!Number.isInteger(message.i) || message.i<0 || message.i>2) return false
      if(message.type==='order') return Array.isArray(message.skus) && message.skus.length>=2 &&
        message.skus.length<=6 && message.skus.every(s=>typeof s==='string' && /^[A-Z]{2}$/.test(s))
      return Number.isSafeInteger(message.n) && message.n>0 && (message.type==='collect' ||
        message.type==='door' && [0,1].includes(message.k) && typeof message.open==='boolean')
    case 'cour':
      return ['manuel','conteneur','lateral','transfert','annuler','nuit','pluie','panne'].includes(message.item)
    case 'vehicle':
      return ['base','elec','gerbeur','retract','diesel','pince','tracteur'].includes(message.item) &&
        ['buy','select','mission','service','attach'].includes(message.type)
    default:
      return false
  }
}

function createLan(notify) {
  let listener, peer, guest, active = false
  function leave() {
    active = false
    const old = [peer, guest]
    peer = guest = null
    for (const socket of old) socket?.destroy()
    if (listener) listener.close()
    listener = null
  }

  function host(playerId) {
    leave()
    return new Promise(resolve => {
      const server = createServer(socket => {
        if (listener !== server || !localAddress(socket.remoteAddress)) return socket.destroy()
        if (peer) {
          socket.on('error', () => socket.destroy())
          socket.end(JSON.stringify({ kind: 'busy' }) + '\n')
          return
        }
        peer = socket
        let admitted = false
        read(socket, message => {
          if (!admitted) {
            if (message?.kind !== 'hello' || message.revision !== revision || !isPlayerId(message.playerId)) {
              socket.end(JSON.stringify({ kind: 'version' }) + '\n')
              return
            }
            if (message.playerId === playerId) {
              socket.end(JSON.stringify({ kind: 'duplicate' }) + '\n')
              return
            }
            admitted = active = true
            write(socket, { kind: 'welcome' })
            notify({ kind: 'connected', playerId: message.playerId })
          } else if (message?.kind === 'input' && validInput(message)) {
            notify({ kind: 'input', outfit: message.outfit, keys: message.keys, actions: message.actions, paint: message.paint,
              view: message.view, repair: message.repair, operator: message.operator, task: message.task,
              marketView: Number.isSafeInteger(message.marketView) ? message.marketView : 0 })
          } else if (message?.kind === 'command' && validCommand(message)) {
            notify(message)
          }
        }, maxClientFrame)
        socket.on('close', () => {
          if (peer !== socket) return
          peer = null
          active = false
          if (admitted) notify({ kind: 'peer-left' })
        })
      })
      listener = server
      server.on('error', error => {
        if (listener !== server) return
        listener = null
        resolve({ error: error.code === 'EADDRINUSE' ? 'Le port LAN est déjà occupé.' : 'Impossible d’héberger sur ce réseau.' })
      })
      server.listen(port, '0.0.0.0', () => {
        if (listener !== server) return resolve({ error: 'Hébergement annulé.' })
        const addresses = Object.values(networkInterfaces()).flat()
          .filter(entry => entry && !entry.internal && localAddress(entry.address))
          .map(entry => entry.address)
        resolve({ addresses: [...new Set(addresses)], port, playerId })
      })
    })
  }

  function join(address, playerId) {
    if (!localAddress(address)) return Promise.resolve({ error: 'Saisissez l’adresse IPv4 locale de l’hôte.' })
    leave()
    return new Promise(resolve => {
      const socket = createConnection({ host: address, port })
      guest = socket
      let failure = 'Impossible de joindre le dépôt à cette adresse.'
      read(socket, message => {
        if (guest !== socket) return
        if (!active && message?.kind === 'welcome') {
          active = true
          resolve({ port })
        } else if (!active && ['busy', 'version', 'duplicate'].includes(message?.kind)) {
          failure = {
            busy: 'Ce dépôt accueille déjà deux joueurs.',
            version: 'Utilisez la même version que l’hôte.',
            duplicate: 'Ce profil est déjà utilisé par l’hôte.'
          }[message.kind]
          socket.destroy()
        } else if (active && message?.kind === 'state' && message.state && typeof message.state === 'object') {
          notify({ kind: 'state', state: message.state })
        } else if (active && message?.kind === 'receipt' && Number.isSafeInteger(message.id) &&
                   typeof message.ok === 'boolean') {
          notify(message)
        }
      })
      socket.once('connect', () => write(socket, { kind: 'hello', revision, playerId }))
      socket.on('close', () => {
        if (guest === socket) {
          guest = null
          if (active) notify({ kind: 'host-left' })
          active = false
        }
        resolve({ error: failure })
      })
    })
  }

  return {
    host, join, leave,
    sendInput(data) {
      if (active && guest && validInput(data)) write(guest, { ...data, kind: 'input' })
    },
    sendState(state) {
      if (active && peer) write(peer, { kind: 'state', state })
    },
    sendCommand(command) {
      if (active && guest && validCommand(command)) write(guest, { ...command, kind: 'command' })
    },
    sendReceipt(receipt) {
      if (active && peer) write(peer, { ...receipt, kind: 'receipt' })
    }
  }
}

module.exports = { createLan, isPlayerId }
