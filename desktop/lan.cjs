const { createServer, createConnection, isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')

const port = 47007
const revision = 2
const maxFrame = 8 * 1024 * 1024
const maxClientFrame = 2048
const drivingKeys = new Set(['z', 'q', 's', 'd', 'shift'])

function localAddress(address) {
  if (!isIPv4(address)) return false
  const [a, b] = address.split('.').map(Number)
  return a === 10 || a === 127 || (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254)
}

function write(socket, data) {
  if (!socket?.writable || socket.writableLength > maxFrame) return
  const line = JSON.stringify(data)
  if (Buffer.byteLength(line) <= maxFrame) socket.write(line + '\n')
}

function read(socket, consume, limit = maxFrame) {
  socket.setEncoding('utf8')
  socket.setNoDelay(true)
  socket.setTimeout(8000, () => socket.destroy())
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
      } catch {
        return socket.destroy()
      }
      if (socket.destroyed) return
    }
    if (pending.length > limit) socket.destroy()
  })
}

function validInput(data) {
  return Array.isArray(data.keys) && data.keys.length <= drivingKeys.size &&
    data.keys.every(key => drivingKeys.has(key)) && Array.isArray(data.actions) &&
    data.actions.length <= 6 && data.actions.every(action => [-1, 0, 1].includes(action))
}

function validCommand(message) {
  if (!message || !Number.isSafeInteger(message.id) || message.id < 1) return false
  switch (message.action) {
    case 'supplies':
      return Array.isArray(message.qty) && message.qty.length === 7 &&
        message.qty.every(qty => Number.isInteger(qty) && qty >= 0 && qty <= 99)
    case 'contract':
      return Number.isInteger(message.slot) && message.slot >= 0 && message.slot < 5 &&
        typeof message.accepted === 'boolean'
    case 'incident':
      return Number.isSafeInteger(message.number) && message.number > 0
    case 'upgrade':
      return typeof message.item === 'string' && /^[a-z]{3,16}$/.test(message.item) &&
        Number.isSafeInteger(message.day) && message.day > 0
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

  function host() {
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
            if (message?.kind !== 'hello' || message.revision !== revision) {
              socket.end(JSON.stringify({ kind: 'version' }) + '\n')
              return
            }
            admitted = active = true
            write(socket, { kind: 'welcome' })
            notify({ kind: 'connected' })
          } else if (message?.kind === 'input' && validInput(message)) {
            notify({ kind: 'input', keys: message.keys, actions: message.actions })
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
        resolve({ addresses: [...new Set(addresses)], port })
      })
    })
  }

  function join(address) {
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
        } else if (!active && ['busy', 'version'].includes(message?.kind)) {
          failure = message.kind === 'busy' ? 'Ce dépôt accueille déjà deux joueurs.' : 'Utilisez la même version que l’hôte.'
          socket.destroy()
        } else if (active && message?.kind === 'state' && message.state && typeof message.state === 'object') {
          notify({ kind: 'state', state: message.state })
        } else if (active && message?.kind === 'receipt' && Number.isSafeInteger(message.id) &&
                   typeof message.ok === 'boolean') {
          notify(message)
        }
      })
      socket.once('connect', () => write(socket, { kind: 'hello', revision }))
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

module.exports = { createLan }
