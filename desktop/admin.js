'use strict'

const byId = id => document.getElementById(id)
const command = (action, data) => window.quaiAdmin.command(action, data)
const labels = {
  closed: 'Hors ligne', starting: 'Démarrage…', lobby: 'Salon ouvert',
  playing: 'En partie', paused: 'En pause', stopping: 'Arrêt…', error: 'Erreur'
}
const countLabel = (n, label) => n + ' ' + label + (n > 1 ? 's' : '')
const two = n => String(n).padStart(2, '0')
const elapsed = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(two).join(':')
const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const number = n => format.format(n)
let settings, active, status, previousHistory
function describe() {
  const career = byId('career').checked
  byId('career-options').hidden = !career
  byId('free-info').hidden = career
  byId('name').disabled = !career
  byId('title').textContent = career ? byId('name').value.trim() || 'Nouvelle carrière' : 'Session libre'
}
function selectSlot() {
  byId('name').value = settings.names[Number(byId('slot').value) - 1]
  describe()
}
function concealPassword(visible) {
  byId('password').type = visible ? 'text' : 'password'
  const label = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
  byId('reveal').title = label
  byId('reveal').setAttribute('aria-label', label)
  byId('reveal').setAttribute('aria-pressed', visible)
}
byId('slot').onchange = selectSlot
byId('career').onchange = byId('free').onchange = byId('name').oninput = describe
byId('reveal').onclick = () => concealPassword(byId('password').type === 'password')
byId('settings').onsubmit = event => {
  event.preventDefault()
  if (active) return
  const name = byId('name').value.trim()
  const career = byId('career').checked
  if (career && !name) {
    byId('name').value = ''
    byId('name').reportValidity()
    return
  }
  command('start', { name, career, slot: Number(byId('slot').value), password: byId('password').value })
  byId('password').value = ''
  concealPassword(false)
}
byId('minimize').onclick = () => command('minimize')
byId('copy').onclick = () => {
  command('copy')
  byId('copy').classList.add('copied')
  setTimeout(() => byId('copy').classList.remove('copied'), 1400)
}
for (const action of ['launch', 'next', 'save']) byId(action).onclick = () => command(action)

function ask(title, text, label, action, data) {
  const dialog = byId('question')
  byId('prompt').textContent = title
  byId('explain').textContent = text
  byId('confirm').textContent = label
  byId('confirm').onclick = () => { dialog.close(); command(action, data) }
  dialog.showModal()
}
byId('cancel').onclick = () => byId('question').close()
byId('stop').onclick = () => ask('Arrêter le serveur ?',
  'Tous les joueurs seront déconnectés. ' + (settings.career
    ? 'La carrière sera sauvegardée avant la fermeture.'
    : 'La session libre sera perdue.'), 'Arrêter', 'stop')

const seats = Array.from({ length: 4 }, (_, slot) => {
  const node = byId('seat').content.firstElementChild.cloneNode(true)
  node.dataset.slot = slot
  node.querySelector('.seat').textContent = 'J' + (slot + 1)
  byId('players').append(node)
  return node
})

function roster(state, stats) {
  const players = state.players || []
  const total = players.filter(Boolean).length
  const ready = players.filter(p => p?.ready).length
  const lobby = status === 'lobby'
  const running = status === 'playing' || status === 'paused'
  byId('count').textContent = total + ' / 4'
  byId('ready').textContent = total ? (lobby ? countLabel(ready, 'prêt') : 'En ligne')
    : status === 'paused' ? 'En attente de reconnexion' : 'Aucun joueur connecté'
  for (const [slot, seat] of seats.entries()) {
    const player = players[slot]
    const info = stats.find(data => data.slot === slot)
    const online = !!player?.ready
    seat.classList.toggle('taken', !!player)
    seat.classList.toggle('ready', online)
    seat.querySelector('strong').textContent = player ? player.name : 'Place libre'
    seat.querySelector('.state').textContent = !player ? '' : !online ? 'En attente' : lobby ? 'Prêt' : !state.career ? 'Connecté' : player.clocked ? 'Pointé' : 'À pointer'
    seat.querySelector('.ping').textContent = !player ? '' : Number.isFinite(info?.ping) ? Math.round(info.ping) + ' ms' : '—'
    const kick = seat.querySelector('.kick')
    kick.disabled = !player || !info?.connection || status === 'stopping'
    kick.setAttribute('aria-label', 'Exclure ' + (player?.name || 'J' + (slot + 1)))
    kick.onclick = () => ask('Exclure ' + player.name + ' ?', 'Ce joueur quittera la session. Il pourra se reconnecter.',
      'Exclure', 'kick', { slot, connection: info.connection })
  }
  const summary = [
    state.day ? 'Jour ' + state.day : '', state.time, Number.isFinite(state.stock) ? countLabel(state.stock, 'palette') : ''
  ].filter(Boolean).join('  ·  ')
  byId('details').textContent = running ? summary : lobby ? (state.canStart ? 'Toute l’équipe est prête' : 'En attente des joueurs') :
    status === 'error' ? state.note : active ? labels[status] : 'En attente du démarrage'
  byId('details').title = byId('details').textContent
  byId('saved').textContent = active && state.saved ? 'Sauvegarde ' + state.saved : ''
  byId('save').disabled = !running || !settings.career
  byId('launch').hidden = running
  byId('launch').disabled = !lobby || !state.canStart
  byId('next').hidden = !running
  byId('next').disabled = !running || !state.canNext
}

function sparkline(canvas, color, floor) {
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, color + '60')
  gradient.addColorStop(1, color + '00')
  const samples = []
  return value => {
    samples.push(value)
    if (samples.length > 40) samples.shift()
    const max = Math.max(floor, ...samples)
    ctx.clearRect(0, 0, width, height)
    ctx.beginPath()
    for (let i = 0; i < 40; i++) {
      const current = samples[Math.max(0, i + samples.length - 40)]
      ctx.lineTo(i / 39 * width, height - 4 - current / max * (height - 8))
    }
    ctx.lineWidth = 3
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.fillStyle = gradient
    ctx.fill()
  }
}
const plotCpu = sparkline(byId('cpu-line'), '#72e6c6', 5)
const plotRam = sparkline(byId('ram-line'), '#77beff', 512)
let lastMeasure = -1000
function performanceStats(state, metrics) {
  const { cpu, ram } = metrics
  if (ram && performance.now() - lastMeasure > 850) {
    lastMeasure = performance.now()
    byId('cpu').textContent = number(cpu) + ' %'
    byId('ram').textContent = number(ram) + ' Mo'
    plotCpu(cpu)
    plotRam(ram)
  }
  byId('hz').textContent = Number.isFinite(state.hz) ? number(Math.round(state.hz * 10) / 10) + ' Hz' : '—'
  byId('step').textContent = Number.isFinite(state.stepMs) ? number(state.stepMs) + ' ms / pas' : 'ms / pas'
  byId('net').textContent = Number.isFinite(state.netHz) ? number(state.netHz) : '—'
}
function logEntries(entries) {
  const signature = JSON.stringify(entries)
  if (signature === previousHistory) return
  previousHistory = signature
  const list = byId('history')
  const rows = entries.map(({ time, text, kind }) => {
    const row = document.createElement('li')
    row.dataset.kind = kind
    const timestamp = document.createElement('time')
    timestamp.textContent = time
    row.append(timestamp, text)
    return row
  })
  list.replaceChildren(...rows)
}
window.quaiAdmin.receive(({ config, state, history, stats, metrics, seconds, tray, version, revision }) => {
  status = state.status
  const open = status !== 'closed' && status !== 'error'
  const update = !settings || (open && !active)
  active = open
  settings = config
  if (update) {
    byId('career').checked = config.career
    byId('free').checked = !config.career
    byId('slot').value = config.slot
    selectSlot()
  }
  if (!active && byId('question').open) byId('question').close()
  byId('status').textContent = labels[status]
  byId('status').dataset.status = status
  byId('uptime').textContent = elapsed(seconds)
  byId('options').disabled = active
  byId('password').placeholder = state.protected ? 'Accès protégé' : 'Sans mot de passe'
  byId('start').hidden = active
  byId('stop').hidden = !active
  byId('stop').disabled = status === 'stopping'
  byId('minimize').title = tray ? 'Réduire dans la zone de notification' : 'Réduire la fenêtre'
  byId('address').textContent = state.addresses || 'Adresse disponible au démarrage'
  byId('address').title = state.addresses || ''
  byId('copy').hidden = !state.addresses
  byId('version').textContent = 'v' + version + (revision ? '  ·  ' + revision : '')
  roster(state, stats)
  performanceStats(state, metrics)
  logEntries(history)
})
