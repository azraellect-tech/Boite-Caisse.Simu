// Local integration checks. Run independently from tests/transport4.cjs
// and the Electron scenarios: they use the same LAN port.
const assert = require('node:assert/strict')
const net = require('node:net')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { setTimeout: sleep } = require('node:timers/promises')
const { createLan } = require('../desktop/lan.cjs')

const address = '127.0.0.1'
const password = randomUUID()
const hostId = randomUUID()
const events = []
const server = createLan(e => events.push(e))
const players = Array.from({ length: 5 }, () => {
  const messages = []
  return { id: randomUUID(), messages, client: createLan(e => messages.push(e)) }
})
const [first, second, third, fourth, reserve] = players
const team = players.slice(0, 4)
const target = slot => ({ to: slot, toPlayerId: players[slot].id })
const controls = { keys: ['z'], actions: [], view: 0, repair: 0, paint: Array(5).fill('#ff7617') }
const lobby = { name: 'Chloé', outfit: '', ready: true }

async function until(test, label) {
  const start = performance.now()
  while (!test()) {
    assert.ok(performance.now()-start < 5000, label)
    await sleep(5)
  }
}

async function start(protectedRoom, preferredSlots) {
  const options = { dedicated: true, preferredSlots }
  if (protectedRoom) options.password = password
  const result = await server.host(hostId, options)
  assert.equal(result.error, undefined)
  assert.equal(result.dedicated, true)
  assert.equal(result.slot, undefined)
  return result.port
}

async function join(slot, port, secret) {
  const p = players[slot]
  const result = await p.client.join(address, p.id, secret)
  assert.deepEqual(result, { port, slot, dedicated: true })
  assert.deepEqual(events.shift(), { kind: 'connected', slot, playerId: p.id })
}

async function main() {
  try {
    assert.match((await server.host(hostId, { dedicated: true, password: 'a'.repeat(129) })).error, /passe/)
    const port = await start(true)
    const legacy = net.createConnection({ host: address, port })
    try {
      await once(legacy, 'connect')
      legacy.write(JSON.stringify({ kind: 'hello', revision: 36, playerId: reserve.id })+'\n')
      const [reply] = await once(legacy, 'data')
      assert.equal(JSON.parse(reply).kind, 'version')
    } finally { legacy.destroy() }

    assert.match((await reserve.client.join(address, reserve.id)).error, /passe/)
    assert.match((await reserve.client.join(address, reserve.id, 'incorrect')).error, /passe/)
    assert.match((await reserve.client.join(address, reserve.id, 'a'.repeat(129))).error, /passe/)
    assert.deepEqual(events, [])
    assert.deepEqual(server.stats(), [])
    await join(0, port, password)
    server.sendState({ seq: -1 })
    server.sendState({ ...target(0), toPlayerId: reserve.id, seq: -2 })
    assert.match((await reserve.client.join(address, first.id, password)).error, /profil/)
    for (const n of [1,2,3]) await join(n, port, password)
    assert.deepEqual(server.stats().map(p=>p.slot), [0,1,2,3])
    assert.match((await reserve.client.join(address, reserve.id, password)).error, /quatre/)
    await until(()=>server.stats().every(p=>Number.isFinite(p.ping) && p.ping>=0), 'ping des quatre postes')
    console.log('Serveur dédié · quatre places, refus du cinquième, contrôle du profil et du mot de passe · ping en ms',
      server.stats().map(p=>p.ping))

    const actions = { start:true, next:false, rescue:false, purchase:true, deposit:false }
    first.client.sendLobby({ start: 'yes' })
    second.client.sendLobby({ start: 1 })
    for (const [slot,p] of team.entries()) {
      p.client.sendLobby({ ...lobby, ...actions, skip:true, slot: 0, playerId: hostId, room: {}, fake: true })
      p.client.sendLobby({ next: true })
      p.client.sendInput({ ...controls, slot: 3, playerId: hostId })
      p.client.sendCommand({ id: 1, day: 1, action: 'contract', slot: 4, accepted: true })
      server.sendLobby({ ...target(slot), room: { slot } })
      server.sendState({ ...target(slot), slot })
      server.sendReceipt({ ...target(slot), id: 1, ok: true, text: String(slot) })
    }
    await until(()=>events.length>=16 && team.every(p=>p.messages.length>=3), 'entrées, lobby et réponses')
    assert.equal(events.length, 16)
    for (const [slot,p] of team.entries()) {
      const bySlot = events.filter(e=>e.slot===slot)
      const identity = { slot, playerId: p.id }
      assert.equal(bySlot.length, 4)
      assert.deepEqual(bySlot[0], { kind: 'lobby', ...identity, ...lobby, ...actions })
      assert.deepEqual(bySlot[1], { kind: 'lobby', ...identity, next: true })
      assert.equal(bySlot[2].kind, 'input')
      assert.equal(bySlot[2].playerId, p.id)
      assert.deepEqual(bySlot[3], { kind:'command', ...identity, id:1, day:1, action:'contract',
        contractSlot:4, accepted:true })
      assert.deepEqual(p.messages.splice(0), [
        { kind:'lobby', room:{slot} }, { kind:'state', state:{slot} },
        { kind:'receipt', id:1, ok:true, text:String(slot) }
      ])
    }
    events.length=0
    assert.equal(server.kick(4),false)
    assert.equal(server.kick(0),true)
    assert.equal(server.kick(0),false)
    await until(()=>first.messages.length,'exclusion de J1')
    assert.deepEqual(first.messages.splice(0),[{kind:'host-left', deliberate:true}])
    assert.deepEqual(events.splice(0),[{kind:'peer-left', slot:0, playerId:first.id}])
    assert.deepEqual(server.stats().map(p=>p.slot),[1,2,3])
    await join(0,port,password)
    for (let i=0;i<5;i++) {
      first.client.leave()
      await until(()=>events.length,'départ de J1')
      assert.deepEqual(events.splice(0),[{kind:'peer-left', slot:0, playerId:first.id}])
      await join(0,port,password)
    }
    server.sendState({ ...target(0), seq: 1 })
    await until(()=>first.messages.length,'reprise de J1')
    assert.deepEqual(first.messages.splice(0),[{kind:'state',state:{seq:1}}])
    assert.ok([second,third,fourth].every(p=>p.messages.length===0))
    server.leave()
    await until(()=>team.every(p=>p.messages.length),'fermeture groupée')
    for (const p of team) assert.deepEqual(p.messages.splice(0),[{kind:'host-left',deliberate:true}])
    assert.deepEqual(server.stats(),[])
    assert.deepEqual(events,[])
    console.log('Routage privé pour quatre joueurs, actions du salon, exclusion et reconnexions de J1 OK')

    await start(false)
    await join(0,port)
    await join(1,port)
    await join(2,port)
    await join(3,port)
    await until(()=>server.stats().every(p=>Number.isFinite(p.ping)), 'ping après réouverture')
    assert.equal(events.length,0)
    console.log('Réouverture sans mot de passe et nouvelle attribution de J1 à J4 OK')

    server.leave()
    await until(()=>team.every(p=>p.messages.length),'fermeture du salon sans mot de passe')
    for (const p of team) p.messages.length=0
    // Leave one saved seat empty. A new profile should take that seat,
    // not displace a returning profile while the others are reconnecting.
    await start(false,[first.id,second.id,third.id,null])
    for (const slot of [3,2,1,0]) await join(slot,port)
    for (const p of team) p.client.leave()
    await until(()=>events.length===4,'départs simultanés')
    events.length=0
    for (const slot of [3,2,1,0]) await join(slot,port)
    first.client.leave()
    await until(()=>events.length===1,'place laissée par J1')
    assert.deepEqual(events.shift(),{kind:'peer-left',slot:0,playerId:first.id})
    assert.deepEqual(await reserve.client.join(address,reserve.id),{port,slot:0,dedicated:true})
    assert.deepEqual(events.shift(),{kind:'connected',slot:0,playerId:reserve.id})
    server.leave()
    await until(()=>players.slice(1).every(p=>p.messages.length),'fermeture après reprise de J1')
    console.log('Retour en ordre inverse, préférences actualisées et prise de la dernière place libre J1 OK')

    await start(true)
    for (let n=0;n<10;n++)
      assert.match((await reserve.client.join(address, reserve.id, 'incorrect')).error, /passe/)
    assert.match((await reserve.client.join(address, reserve.id, password)).error, /tentatives/)
    assert.deepEqual(server.stats(),[])
    assert.deepEqual(events,[])
    console.log('Limite d’essais par adresse et absence de place fantôme OK')
  } finally {
    server.leave()
    for (const p of players) p.client.leave()
  }
}

main().catch(error=>{ console.error(error); process.exitCode=1 })
