// Offline integration and throughput checks. Uses the real loopback TCP port,
// without Electron, a renderer, GPU work or the career save directory.
const assert = require('node:assert/strict')
const net = require('node:net')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { setTimeout: sleep } = require('node:timers/promises')
const { createLan } = require('../desktop/lan.cjs')

const address = '127.0.0.1'
const revision = 37
const paint = ['#ffb113', '#304052', '#ffb113', '#ca5906', '#ff9508']
const input = { paint, keys: ['z', 'q'], actions: [1], view: 0, repair: 0, marketView: 1,
  operator: { foot: false, first: true, mask: 0, view: 0, yaw: .45, pitch: .12 } }
const hostId = randomUUID()
const queue = []
const clients = []
let receive = event => queue.push(event)
const host = createLan(event => receive(event))
const raw = new Set()

function player() {
  const p = { id: randomUUID(), events: [] }
  p.on = event => p.events.push(event)
  p.lan = createLan(event => p.on(event))
  p.open = async () => {
    const { slot, error } = await p.lan.join(address, p.id)
    assert.equal(error, undefined)
    p.slot = slot
  }
  clients.push(p)
  return p
}

async function until(check, label, timeout = 6000) {
  const start = performance.now()
  while (!check()) {
    assert.ok(performance.now() - start < timeout, 'Délai dépassé · ' + label)
    await sleep(2)
  }
}

async function rawClient(port) {
  const socket = net.createConnection({ host: address, port })
  raw.add(socket)
  socket.once('close', () => raw.delete(socket))
  await once(socket, 'connect')
  socket.setTimeout(5000, () => socket.destroy(Error('Délai de réponse')))
  return socket
}

async function tests(port) {
  const spare = player()
  assert.match((await spare.lan.join(address, hostId)).error, /profil/)
  const old = await rawClient(port)
  // Rejected hello followed by a valid one in the same chunk must not
  // admit this socket and must leave all three slots available.
  const hello = JSON.stringify({ kind: 'hello', revision, playerId: spare.id }) + '\n'
  old.write(hello.replace(':37', ':36') + hello)
  const [reply] = await once(old, 'data')
  assert.equal(JSON.parse(reply).kind, 'version')
  await until(() => !raw.has(old), 'ancien client')
  assert.deepEqual(queue, [])

  const [a, b, c] = [player(), player(), player()]
  await a.open()
  assert.equal(a.slot, 1)
  assert.match((await spare.lan.join(address, a.id)).error, /profil/)
  host.sendState({ seq: 1 })
  await until(() => a.events.length, 'duo')
  assert.deepEqual(a.events.pop(), { kind: 'state', state: { seq: 1 } })
  await Promise.all([b.open(), c.open()])
  assert.deepEqual([a.slot, b.slot, c.slot].sort(), [1, 2, 3])
  assert.match((await spare.lan.join(address, spare.id)).error, /quatre/)
  const all = [a, b, c]
  assert.equal(queue.length, 3)
  for (const p of all) {
    assert.deepEqual(queue.find(e => e.slot === p.slot),
      { kind: 'connected', slot: p.slot, playerId: p.id })
  }
  queue.length = 0

  // Only the host may publish a room. Transport identities are not part
  // of the player-editable form, even when the form includes extra fields.
  const profile = p => ({ name: 'Chloé ' + p.slot, outfit: '0'.repeat(88), ready: p.slot !== 2 })
  for (const p of all) {
    p.lan.sendLobby({ ...profile(p), ready: 'no' })
    p.lan.sendLobby({ ...profile(p), outfit: 'x'.repeat(97) })
    p.lan.sendLobby({ ...profile(p), name: 'X'.repeat(129) })
    // Dedicated-only controls cannot start or alter a classic session.
    p.lan.sendLobby({ start: true })
    p.lan.sendLobby({ ...profile(p), kind: 'connected', room: {}, slot: 0, playerId: hostId, next: true })
  }
  await until(() => queue.length >= 3, 'profils du salon')
  assert.equal(queue.length, 3)
  const room = p => ({ players: all.map(profile), self: p.slot, started: false })
  for (const p of all) {
    assert.deepEqual(queue.find(e => e.slot === p.slot),
      { kind: 'lobby', slot: p.slot, playerId: p.id, ...profile(p) })
    host.sendLobby({ room: {} })
    host.sendLobby({ to: p.slot, room: {} })
    host.sendLobby({ to: p.slot, toPlayerId: hostId, room: {} })
    host.sendLobby({ to: p.slot, toPlayerId: p.id, room: [] })
    host.sendLobby({ to: p.slot, toPlayerId: p.id, room: room(p), name: 'intrus' })
  }
  await until(() => all.every(p => p.events.length), 'diffusion du salon')
  for (const p of all) assert.deepEqual(p.events.splice(0), [{ kind: 'lobby', room: room(p) }])
  queue.length = 0

  // Simultaneous orders with the same sequence are distinct. Joining
  // player 1 cannot pass as 3, even by setting both identity fields.
  for (const p of all) {
    p.lan.sendCommand({ id: 1, day: 1, action: 'contract', slot: 4, accepted: true,
      contractSlot: 0, playerId: hostId })
    p.lan.sendInput({ ...input, slot: 3, playerId: hostId, view: p.slot })
  }
  await until(() => queue.length === 6, 'entrées simultanées')
  host.sendState({ seq: -1 })
  host.sendReceipt({ id: 1, ok: true })
  host.sendState({ to: 4, seq: -2 })
  host.sendState({ to: a.slot, toPlayerId: c.id, seq: -3 })
  for (const p of all) {
    const [order, drive] = queue.filter(e => e.slot === p.slot)
    assert.equal(order.kind, 'command')
    assert.equal(order.contractSlot, 4)
    assert.equal(order.playerId, p.id)
    assert.equal(drive.kind, 'input')
    assert.equal(drive.view, p.slot)
    assert.equal(drive.playerId, p.id)
    const target = { to: p.slot, toPlayerId: p.id }
    host.sendReceipt({ ...target, id: 1, ok: true, text: String(p.slot) })
    host.sendState({ ...target, seq: p.slot })
  }
  await until(() => all.every(p => p.events.length >= 2), 'réponses individuelles')
  for (const p of all) {
    assert.deepEqual(p.events.splice(0), [{ kind: 'receipt', id: 1, ok: true, text: String(p.slot) },
      { kind: 'state', state: { seq: p.slot } }])
  }

  queue.length = 0
  b.lan.leave()
  await until(() => queue.length, 'libération 2')
  assert.deepEqual(queue.shift(), { kind: 'peer-left', slot: b.slot, playerId: b.id })
  await spare.open()
  assert.equal(spare.slot, b.slot)
  host.sendLobby({ to: b.slot, toPlayerId: b.id, room: room(b) })
  host.sendReceipt({ to: b.slot, toPlayerId: b.id, id: 7, ok: true })
  host.sendState({ to: spare.slot, seq: 7 })
  await until(() => spare.events.length, 'réattribution')
  assert.deepEqual(spare.events.splice(0), [{ kind: 'state', state: { seq: 7 } }])
  spare.lan.leave()
  await until(() => queue.length >= 2, 'remplacement')

  for (let i = 0; i < 10; i++) {
    queue.length = 0
    await b.open()
    assert.equal(b.slot, spare.slot)
    b.lan.leave()
    await until(() => queue.length >= 2, 'reconnexion')
    assert.deepEqual(queue.map(e => e.kind), ['connected', 'peer-left'])
  }

  // A silent client stops sending at all. The other two real main
  // processes should keep their seats even with no renderer traffic.
  if (process.argv.includes('--heartbeat')) {
    queue.length = 0
    const silent = await rawClient(port)
    silent.setTimeout(0)
    silent.write(hello)
    const [welcome] = await once(silent, 'data')
    assert.deepEqual(JSON.parse(welcome), { kind: 'welcome', revision, slot: b.slot })
    const fields = { kind: 'lobby', ...profile(b), playerId: hostId, slot: 0, room: {} }
    silent.write(JSON.stringify(fields) + '\n')
    await until(() => queue.length >= 2, 'identité du salon')
    assert.deepEqual(queue[1], { kind: 'lobby', ...profile(b), playerId: spare.id, slot: b.slot })
    const start = performance.now()
    await until(() => queue.length > 2, 'perte de connexion', 15000)
    assert.deepEqual(queue[2], { kind: 'peer-left', slot: b.slot, playerId: spare.id })
    assert.ok(performance.now() - start >= 9500)
    silent.destroy()
    queue.length = 0
    for (const p of [a, c]) {
      p.lan.sendLobby(profile(p))
      host.sendLobby({ to: p.slot, toPlayerId: p.id, room: room(p) })
    }
    await until(() => queue.length >= 2 && a.events.length && c.events.length, 'salon inactif')
    for (const p of [a, c]) {
      assert.deepEqual(p.events.splice(0), [{ kind: 'lobby', room: room(p) }])
      assert.deepEqual(queue.find(e => e.slot === p.slot),
        { kind: 'lobby', slot: p.slot, playerId: p.id, ...profile(p) })
    }
    console.log('Absence de trafic du jeu · deux postes conservés, client muet exclu en',
      ((performance.now() - start) / 1000).toFixed(2), 's')
  }

  // A non-reading peer must be the only driver evicted on backpressure.
  queue.length = 0
  const blocked = await rawClient(port)
  blocked.write(hello)
  const [welcome] = await once(blocked, 'data')
  assert.equal(JSON.parse(welcome).slot, b.slot)
  blocked.pause()
  const block = 'x'.repeat(256 * 1024)
  for (let i = 0; i < 64; i++) host.sendState({ to: b.slot, block })
  await until(() => queue.some(e => e.kind === 'peer-left' && e.playerId === spare.id), 'client lent')
  blocked.destroy()
  for (const p of [a, c]) host.sendState({ to: p.slot, after: true })
  await until(() => a.events.length && c.events.length, 'autres pilotes')
  for (const p of [a, c]) assert.deepEqual(p.events.splice(0), [{ kind: 'state', state: { after: true } }])

  // An oversized message must not trigger a phantom join.
  queue.length = 0
  const malformed = await rawClient(port)
  malformed.write(JSON.stringify({ kind: 'hello', revision, playerId: spare.id, junk: 'é'.repeat(1200) }) + '\n')
  await once(malformed, 'close')
  assert.deepEqual(queue, [])
  await b.open()
  console.log('Protocole 37 · salon, limite 4, doublons, attribution, contrats, reçus privés, 10 reconnexions, client lent et limites OK')
  return all
}

const loads = Array.from({ length: 144 }, (_, i) => ({
  slot: i, number: i + 1, x: (i % 12) * 2.1, z: (i / 12 | 0) * 1.8, a: 0, tier: i % 3,
  damage: 0, wear: 0, active: true, inbound: false, shipped: false, lost: false,
  sorted: true, loose: false, bay: i, tiedBay: null, destination: null, broken: false,
  position: [(i % 12) * 2.1, 1, (i / 12 | 0) * 1.8], quaternion: [0, 0, 0, 1], carton: null
}))
const trucks = Array.from({ length: 4 }, (_, i) => ({ slot: i, vehicle: 'elec', x: i * 2,
  z: i + .01, heading: 1.55, velocity: 2, omega: .2, lift: .1, liftSpeed: 0, paint, energy: 93 }))

async function run(group, changed, count, hz) {
  const n = group.length
  const expected = n * count
  const startTimes = []
  const latencies = []
  const seq = new Map(group.map(p => [p.slot, 0]))
  const errors = []
  const payload = { total: 144, trucks: trucks.slice(0, n + 1), loads: loads.slice(0, changed) }
  let bytes = 0
  const bodySize = Buffer.byteLength(JSON.stringify({ kind: 'state', state: { ...payload, slot: 1, sequence: 0 } })) + 1
  receive = e => {
    if (e.kind !== 'input' || !seq.has(e.slot)) return errors.push(e.kind)
    host.sendState({ to: e.slot, toPlayerId: e.playerId, ...payload, slot: e.slot, sequence: e.view })
    bytes += bodySize + String(e.view).length - 1
  }
  for (const p of group) p.on = e => {
    if (e.kind !== 'state' || e.state.slot !== p.slot || e.state.loads.length !== changed ||
        e.state.sequence !== seq.get(p.slot)) return errors.push(e.kind)
    latencies.push(performance.now() - startTimes[e.state.sequence])
    seq.set(p.slot, e.state.sequence + 1)
  }
  const start = performance.now()
  for (let view = 0; view < count; view++) {
    const delay = start + view * 1000 / hz - performance.now()
    if (delay > 0) await sleep(delay)
    startTimes.push(performance.now())
    for (const p of group) p.lan.sendInput({ ...input, view })
  }
  await until(() => latencies.length === expected || errors.length, 'retours TCP')
  const elapsed = performance.now() - start
  assert.deepEqual(errors.slice(0, 2), [])
  assert.equal(latencies.length, expected)
  latencies.sort((a, b) => a - b)
  const quantile = p => latencies[Math.ceil(expected * p) - 1].toFixed(2)
  const rate = (1000 * (count - 1) / (startTimes.at(-1) - startTimes[0])).toFixed(2)
  console.log(n + (n===1?' invité · ':' invités · ') + changed + '/144 palettes envoyées · ' + rate + ' Hz · ' +
    expected + '/' + expected + ' retours · ' + (bytes / elapsed).toFixed(1) + ' ko/s sortants · ' +
    'aller-retour p50/p95/p99/max en ms ' + [.50, .95, .99, 1].map(quantile).join(' / '))
}

async function droppedHost(port) {
  const p = player()
  const server = net.createServer()
  let connection
  server.on('connection', socket => {
    connection = socket
    socket.once('data', () => socket.write(JSON.stringify({ kind: 'welcome', slot: 1, revision }) + '\n'))
  })
  server.listen(port, address)
  await once(server, 'listening')
  try {
    await p.open()
    connection.destroy()
    await until(() => p.events.length, 'connexion interrompue')
    assert.deepEqual(p.events.splice(0), [{ kind: 'host-left' }])
    await p.open()
    assert.equal(p.slot, 1)
  } finally {
    p.lan.leave()
    connection?.destroy()
    server.close()
  }
}

async function main() {
  try {
    const { port, slot, error } = await host.host(hostId)
    assert.equal(error, undefined)
    assert.equal(slot, 0)
    const group = await tests(port)
    if (process.argv.includes('--bench')) {
      group.sort((a, b) => a.slot - b.slot)
      queue.length = 0
      for (const p of group.slice(1)) p.lan.leave()
      await until(() => queue.filter(e => e.kind === 'peer-left').length === 2, 'retour au duo')
      for (let n = 1; n <= 3; n++) {
        if (n > 1) {
          receive = event => queue.push(event)
          await group[n - 1].open()
          assert.equal(group[n - 1].slot, n)
        }
        await run(group.slice(0, n), 4, 150, 30)
      }
      await run(group, 144, 300, 30)
      await run(group, 144, 240, 60)
    } else await run(group, 144, 30, 30)
    for (const p of group) p.on = e => p.events.push(e)
    host.leave()
    await until(() => group.every(p => p.events.length), 'fermeture hôte')
    for (const p of group) assert.deepEqual(p.events, [{ kind: 'host-left', deliberate: true }])
    await droppedHost(port)
    console.log('Fermeture volontaire signalée aux trois postes, interruption et reconnexion OK')
  } finally {
    host.leave()
    for (const p of clients) p.lan.leave()
    for (const s of raw) s.destroy()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
