const { createServer, createConnection, isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')

const port = 47007
const revision = 35
const guestSlots = [1, 2, 3]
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
  if (socket.writableLength > maxFrame) return socket.destroy()
  const line = JSON.stringify(data)
  // Never silently discard a command, its receipt or part of an ordered stream.
  if (Buffer.byteLength(line) > maxFrame) return socket.destroy()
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
      if (Buffer.byteLength(line) > limit) return socket.destroy()
      pending = pending.slice(end + 1)
      try {
        consume(JSON.parse(line))
        deadline = Math.max(started + 30000, Date.now() + 8000)
      } catch {
        return socket.destroy()
      }
      if (socket.destroyed || socket.writableEnded) return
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
  let listener, guest, active = false
  // Only a validated hello reserves a slot. A slow or rejected handshake
  // must not displace a driver, nor survive a change of hosted game.
  const peers = new Map()
  const pending = new Set()

  function leave() {
    active = false
    guest?.destroy()
    guest = null
    for (const { socket } of peers.values()) socket.destroy()
    for (const socket of pending) socket.destroy()
    peers.clear()
    pending.clear()
    listener?.close()
    listener = null
  }

  function host(playerId) {
    leave()
    return new Promise(resolve => {
      const server = createServer(socket => {
        if (listener !== server || !localAddress(socket.remoteAddress)) return socket.destroy()
        function refuse(kind) {
          socket.end(JSON.stringify({ kind }) + '\n')
          socket.destroySoon()
        }
        if (peers.size === guestSlots.length || pending.size >= 8) {
          socket.on('error', () => socket.destroy())
          return refuse('busy')
        }
        pending.add(socket)
        let slot, id
        read(socket, message => {
          if (listener !== server || socket.writableEnded) return
          if (!slot) {
            if (message?.kind !== 'hello' || message.revision !== revision || !isPlayerId(message.playerId)) {
              return refuse('version')
            }
            id = message.playerId
            if (id === playerId || [...peers.values()].some(p => p.playerId === id)) return refuse('duplicate')
            // Recheck after hello: several connections may be in flight.
            slot = guestSlots.find(i => !peers.has(i))
            if (!slot) return refuse('busy')
            pending.delete(socket)
            peers.set(slot, { socket, playerId: id })
            write(socket, { kind: 'welcome', slot })
            notify({ kind: 'connected', slot, playerId: id })
          } else if (message?.kind === 'input' && validInput(message)) {
            notify({ kind: 'input', slot, playerId: id, outfit: message.outfit, keys: message.keys,
              actions: message.actions, paint: message.paint, view: message.view, repair: message.repair,
              operator: message.operator, task: message.task,
              marketView: Number.isSafeInteger(message.marketView) ? message.marketView : 0 })
          } else if (message?.kind === 'command' && validCommand(message)) {
            // The contract's offer number used to be the only "slot".
            // Sender identity always comes from this socket, never the payload.
            if (message.action === 'contract') message.contractSlot = message.slot
            message.slot = slot
            message.playerId = id
            notify(message)
          }
        }, maxClientFrame)
        socket.on('close', () => {
          pending.delete(socket)
          if (peers.get(slot)?.socket !== socket) return
          peers.delete(slot)
          notify({ kind: 'peer-left', slot, playerId: id })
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
        resolve({ addresses: [...new Set(addresses)], port, playerId, slot: 0 })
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
          if (!guestSlots.includes(message.slot)) {
            failure = 'Utilisez la même version que l’hôte.'
            return socket.destroy()
          }
          active = true
          resolve({ port, slot: message.slot })
        } else if (!active && ['busy', 'version', 'duplicate'].includes(message?.kind)) {
          failure = {
            busy: 'Ce dépôt accueille déjà quatre joueurs.',
            version: 'Utilisez la même version que l’hôte.',
            duplicate: 'Ce profil est déjà utilisé dans ce dépôt.'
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

  // State deltas and purchase receipts are private to each connection.
  // Never broadcast an old two-player call that omits its destination.
  function sendTo(kind, data) {
    const { to, toPlayerId, ...body } = data
    const peer = to === undefined && peers.size === 1 ? peers.values().next().value : peers.get(to)
    if (!peer || (toPlayerId !== undefined && toPlayerId !== peer.playerId)) return
    write(peer.socket, kind === 'state' ? { kind, state: body } : { ...body, kind })
  }

  return {
    host, join, leave,
    sendInput(data) {
      if (active && guest && validInput(data)) write(guest, { ...data, kind: 'input' })
    },
    sendState(state) {
      sendTo('state', state)
    },
    sendCommand(command) {
      if (active && guest && validCommand(command)) write(guest, { ...command, kind: 'command' })
    },
    sendReceipt(receipt) {
      sendTo('receipt', receipt)
    }
  }
}

module.exports = { createLan, isPlayerId }
