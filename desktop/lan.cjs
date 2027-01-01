const { createServer, createConnection, isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')
const { randomBytes, createHmac, timingSafeEqual, scrypt, scryptSync } = require('node:crypto')

const port = 47007
const revision = 37
// Clock-in requires the same protocol on all clients. A dedicated server needs
// explicit support for slot zero, challenge/response and lobby actions.
const dedicatedRevision = 1
const guestSlots = [1, 2, 3]
const dedicatedSlots = [0, ...guestSlots]
const maxFrame = 8 * 1024 * 1024
const maxClientFrame = 2048
const drivingKeys = new Set(['z', 'q', 's', 'd', 'shift', 'j', 'k', 'h', 'u', 'o'])
const isPlayerId = value => typeof value === 'string' && value.length === 36 &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
const validPassword = value => typeof value === 'string' && value.length <= 128
const passwordError = 'Mot de passe invalide ou trop long.'
const hex32 = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)
const proof = (key, nonce, id) => createHmac('sha256', key)
  .update('quai07/dedicated/1/' + nonce + '/' + id).digest()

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

function read(socket, admitted, consume, limit = maxFrame) {
  socket.setEncoding('utf8')
  socket.setNoDelay(true)
  socket.setKeepAlive(true, 5000)
  // The main process keeps a quiet lobby alive, even while a renderer is
  // loading shaders. During gameplay regular packets replace the heartbeat.
  let lastCheck = performance.now(), deadline = lastCheck + 8000
  let written = 0, idle = 0
  const check = setInterval(() => {
    const now = performance.now()
    // Let queued packets through after the local PC wakes from sleep.
    if (now - lastCheck > 5000 && admitted()) deadline = now + 10000
    lastCheck = now
    if (now > deadline) return socket.destroy()
    if (!admitted()) return
    if (written === socket.bytesWritten) idle++
    else idle = 0
    if (idle >= 2) {
      write(socket, { kind: 'heartbeat' })
      idle = 0
    }
    written = socket.bytesWritten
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
        if (admitted()) deadline = performance.now() + 10000
      } catch {
        return socket.destroy()
      }
      if (socket.destroyed || socket.writableEnded) return
    }
    if (pending.length > limit) socket.destroy()
  })
}

// Sender identity and room state never come from the visitor.
function lobbyFields(data, dedicated) {
  if (!data || typeof data !== 'object') return
  const fields = {}
  if (data.name !== undefined || data.outfit !== undefined || data.ready !== undefined) {
    if (typeof data.name !== 'string' || data.name.length > 128 ||
        typeof data.outfit !== 'string' || data.outfit.length > 96 || typeof data.ready !== 'boolean') return
    Object.assign(fields, { name: data.name, outfit: data.outfit, ready: data.ready })
  }
  if (dedicated) for (const key of ['start', 'next', 'rescue', 'purchase', 'deposit']) {
    if (data[key] === undefined) continue
    if (typeof data[key] !== 'boolean') return
    fields[key] = data[key]
  }
  if (Object.keys(fields).length) return fields
}

function validRoom(room) {
  return room && typeof room === 'object' && !Array.isArray(room)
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
    case 'clock': return true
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
  let listener, guest, active = false, dedicated = false, probes
  // Only a validated hello reserves a slot. A slow or rejected handshake
  // must not displace a driver, nor survive a change of hosted game.
  const peers = new Map()
  const pending = new Set()

  function closePeer(socket) {
    if (!socket.writable) return socket.destroy()
    socket.end(JSON.stringify({ kind: 'closed' }) + '\n')
    socket.destroySoon()
  }

  function leave() {
    clearInterval(probes)
    dedicated = false
    active = false
    guest?.destroy()
    guest = null
    // Let guests distinguish a closed session from a dropped connection.
    // Only the explicit marker is conclusive, never a TCP FIN by itself.
    for (const { socket } of peers.values()) closePeer(socket)
    for (const socket of pending) socket.destroy()
    peers.clear()
    pending.clear()
    listener?.close()
    listener = null
  }

  function probe(peer) {
    if (peer.tag) peer.ping = null
    peer.sent = performance.now()
    peer.tag = randomBytes(8).toString('hex')
    write(peer.socket, { kind: 'ping', tag: peer.tag })
  }

  function stats() {
    return [...peers].map(([slot, peer]) => ({ slot, ping: peer.ping })).sort((a, b) => a.slot - b.slot)
  }

  function kick(slot) {
    const peer = peers.get(slot)
    if (!peer) return false
    closePeer(peer.socket)
    peer.release()
    return true
  }

  function host(playerId, options = {}) {
    leave()
    dedicated = options.dedicated === true
    const slots = dedicated ? dedicatedSlots : guestSlots
    // A preference keeps a returning operator's position when possible.
    // It never reserves one of the four seats against a new player.
    const saved = Array.isArray(options.preferredSlots) ? options.preferredSlots : []
    const preferred = dedicatedSlots.map(i => dedicated && isPlayerId(saved[i]) ? saved[i] : null)
    const password = dedicated ? options.password ?? '' : ''
    if (!validPassword(password)) return Promise.resolve({ error: passwordError })
    // Derive a salted key once at startup. Each connection receives a new
    // nonce. Credentials and proofs are never forwarded to the renderer.
    const salt = password ? randomBytes(16).toString('hex') : null
    const key = salt && scryptSync(password, salt, 32)
    const failures = new Map()
    return new Promise(resolve => {
      const server = createServer(socket => {
        if (listener !== server || !localAddress(socket.remoteAddress)) return socket.destroy()
        function refuse(kind) {
          socket.end(JSON.stringify({ kind }) + '\n')
          socket.destroySoon()
        }
        if (peers.size === slots.length || pending.size >= 8) {
          socket.on('error', () => socket.destroy())
          return refuse('busy')
        }
        pending.add(socket)
        let slot, id, nonce
        read(socket, () => slot !== undefined, message => {
          if (listener !== server || socket.writableEnded) return
          if (slot === undefined) {
            if (!nonce) {
              if (message?.kind !== 'hello' || message.revision !== revision || !isPlayerId(message.playerId) ||
                  (dedicated && message.dedicatedRevision !== dedicatedRevision)) return refuse('version')
              id = message.playerId
              if (key) {
                for (const [ip, entry] of failures) if (entry.until <= performance.now()) failures.delete(ip)
                if (failures.get(socket.remoteAddress)?.count >= 10 || failures.size >= 128) return refuse('limited')
                nonce = randomBytes(16).toString('hex')
                return write(socket, { kind: 'challenge', nonce, salt, dedicatedRevision })
              }
            } else if (message?.kind !== 'proof' || typeof message.value !== 'string' ||
                !/^[a-f0-9]{64}$/.test(message.value) ||
                !timingSafeEqual(proof(key, nonce, id), Buffer.from(message.value, 'hex'))) {
              const ip = socket.remoteAddress
              const entry = failures.get(ip) || { count: 0, until: performance.now() + 60000 }
              entry.count++
              failures.set(ip, entry)
              return refuse('password')
            }
            if (id === playerId || [...peers.values()].some(p => p.playerId === id)) return refuse('duplicate')
            // Recheck after hello: several connections may be in flight.
            const free = slots.filter(i => !peers.has(i))
            slot = free.find(i => preferred[i] === id) ?? free.find(i => !preferred[i]) ?? free[0]
            if (slot === undefined) return refuse('busy')
            if (dedicated) preferred[slot] = id
            pending.delete(socket)
            const peer = { socket, release, playerId: id, ping: null }
            peers.set(slot, peer)
            write(socket, { kind: 'welcome', revision, slot, dedicatedRevision: dedicated ? dedicatedRevision : undefined })
            if (dedicated) probe(peer)
            notify({ kind: 'connected', slot, playerId: id })
          } else if (dedicated && message?.kind === 'pong') {
            const peer = peers.get(slot)
            if (!peer?.tag || peer.tag !== message.tag) return
            peer.ping = Math.round(performance.now() - peer.sent)
            peer.tag = null
          } else if (message?.kind === 'lobby') {
            const fields = lobbyFields(message, dedicated)
            if (fields) notify({ kind: 'lobby', slot, playerId: id, ...fields })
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
        function release() {
          pending.delete(socket)
          if (peers.get(slot)?.socket !== socket) return
          peers.delete(slot)
          notify({ kind: 'peer-left', slot, playerId: id })
        }
        socket.once('end', release)
        socket.once('close', release)
      })
      listener = server
      server.on('error', error => {
        if (listener !== server) return
        listener = null
        resolve({ error: error.code === 'EADDRINUSE' ? 'Le port LAN est déjà occupé.' : 'Impossible d’héberger sur ce réseau.' })
      })
      server.listen(port, '0.0.0.0', () => {
        if (listener !== server) return resolve({ error: 'Hébergement annulé.' })
        if (dedicated) probes = setInterval(() => peers.forEach(probe), 2000)
        const addresses = Object.values(networkInterfaces()).flat()
          .filter(entry => entry && !entry.internal && localAddress(entry.address))
          .map(entry => entry.address)
        const role = dedicated ? { dedicated: true } : { slot: 0 }
        resolve({ addresses: [...new Set(addresses)], port, playerId, ...role })
      })
    })
  }

  function join(address, playerId, password = '') {
    if (!localAddress(address)) return Promise.resolve({ error: 'Saisissez l’adresse IPv4 locale de l’hôte.' })
    if (!validPassword(password)) return Promise.resolve({ error: passwordError })
    leave()
    return new Promise(resolve => {
      const socket = createConnection({ host: address, port })
      guest = socket
      let deliberate = false, challenged = false
      let failure = 'Impossible de joindre le dépôt à cette adresse.'
      read(socket, () => guest === socket && active, message => {
        if (guest !== socket) return
        if (!active && message?.kind === 'challenge') {
          if (challenged || message.dedicatedRevision !== dedicatedRevision ||
              !hex32(message.nonce) || !hex32(message.salt)) return socket.destroy()
          challenged = true
          scrypt(password, message.salt, 32, (error, key) => {
            if (guest !== socket || socket.destroyed || active) return
            if (error) return socket.destroy()
            write(socket, { kind: 'proof', value: proof(key, message.nonce, playerId).toString('hex') })
          })
        } else if (!active && message?.kind === 'welcome') {
          dedicated = message.dedicatedRevision === dedicatedRevision
          if (message.revision !== revision || !(dedicated ? dedicatedSlots : guestSlots).includes(message.slot) ||
              (!dedicated && (challenged || message.dedicatedRevision !== undefined))) {
            failure = 'Utilisez la même version que l’hôte.'
            return socket.destroy()
          }
          active = true
          resolve(dedicated ? { port, slot: message.slot, dedicated: true } : { port, slot: message.slot })
        } else if (!active && ['busy', 'version', 'duplicate', 'password', 'limited'].includes(message?.kind)) {
          failure = {
            busy: 'Ce dépôt accueille déjà quatre joueurs.',
            password: 'Mot de passe requis ou incorrect.',
            limited: 'Trop de tentatives. Réessayez dans une minute.',
            version: 'Utilisez la même version que l’hôte.',
            duplicate: 'Ce profil est déjà utilisé dans ce dépôt.'
          }[message.kind]
          socket.destroy()
        } else if (active && dedicated && message?.kind === 'ping' && typeof message.tag === 'string' && message.tag.length === 16) {
          write(socket, { kind: 'pong', tag: message.tag })
        } else if (active && message?.kind === 'closed') {
          deliberate = true
          socket.end()
        } else if (active && message?.kind === 'lobby' && validRoom(message.room)) {
          notify({ kind: 'lobby', room: message.room })
        } else if (active && message?.kind === 'state' && message.state && typeof message.state === 'object') {
          notify({ kind: 'state', state: message.state })
        } else if (active && message?.kind === 'receipt' && Number.isSafeInteger(message.id) &&
                   typeof message.ok === 'boolean') {
          notify(message)
        }
      })
      socket.once('connect', () => write(socket, { kind: 'hello', revision, dedicatedRevision, playerId }))
      socket.on('close', () => {
        if (guest === socket) {
          guest = null
          if (active) notify(deliberate ? { kind: 'host-left', deliberate: true } : { kind: 'host-left' })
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
    const peer = !dedicated && to === undefined && peers.size === 1 ? peers.values().next().value : peers.get(to)
    if (!peer || (toPlayerId !== undefined && toPlayerId !== peer.playerId)) return
    write(peer.socket, kind === 'state' ? { kind, state: body } : { ...body, kind })
  }

  return {
    host, join, leave, stats, kick,
    sendLobby(data) {
      if (active && guest) {
        const fields = lobbyFields(data, dedicated)
        if (fields) write(guest, { kind: 'lobby', ...fields })
      } else if (listener && peers.has(data?.to) && isPlayerId(data.toPlayerId) && validRoom(data.room)) {
        sendTo('lobby', { to: data.to, toPlayerId: data.toPlayerId, room: data.room })
      }
    },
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
