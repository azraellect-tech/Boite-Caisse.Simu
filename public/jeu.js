const ctx = document.querySelector('canvas').getContext('2d')
const message = document.querySelector('p')
const output = document.querySelector('output')
const racks = new Set([23,24,25,26,63,64,65,66])
const slots = [32,34,36,52,54,56]
const arrival = 41, dock = 48
let pos, angle, cargo, stock, waiting, delivered

function reset() {
  pos = 42
  angle = Math.PI
  cargo = null
  stock = new Map()
  waiting = 1
  delivered = 0
  draw()
}

function handle() {
  if (!cargo) {
    if (pos === arrival && waiting <= 6) cargo = {id:waiting++, stored:false}
    else if (stock.has(pos)) {
      cargo = stock.get(pos)
      stock.delete(pos)
    } else return 'Placez le chariot sur un colis pour le prendre.'
  } else if (slots.includes(pos) && !stock.has(pos)) {
    cargo.stored = true
    stock.set(pos,cargo)
    cargo = null
  } else if (pos === dock && cargo.stored) {
    delivered++
    cargo = null
  } else return 'Déposez le colis sur une case bleue libre avant de le livrer au quai vert.'
}

const moves = {arrowleft:-1,q:-1,a:-1,arrowright:1,d:1,arrowup:-10,z:-10,w:-10,arrowdown:10,s:10}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const step = moves[e.key.toLowerCase()]
  if (!step && e.key !== ' ') return
  e.preventDefault()
  if (!step) {
    if (!e.repeat) draw(handle())
    return
  }
  angle = Math.atan2(Math.trunc(step/10),step%10)
  const next = pos + step
  if (next >= 10 && next < 80 && Math.abs(next%10-pos%10)<=1 && !racks.has(next)) pos = next
  draw()
})
document.querySelector('button').onclick = reset

function box(x,y,w,h,color) {
  ctx.fillStyle = color
  ctx.fillRect(x,y,w,h)
}
function label(text,x,y,color='#ecf4ef',size=14) {
  ctx.fillStyle=color
  ctx.font='bold '+size+'px system-ui'
  ctx.textAlign='center'
  ctx.fillText(text,x,y)
}
function parcel(x,y,id) {
  box(x-21,y-18,42,38,'#804e2b')
  box(x-19,y-16,38,32,'#e6a862')
  box(x-4,y-16,8,32,'#ffda98')
  label(id,x,y+5,'#432a18')
}
function draw(note) {
  box(0,0,1000,560,'#1c292f')
  label('RÉCEPTION',150,42,'#ffbe53')
  label('STOCKAGE   /   '+stock.size+' SUR 6',500,42,'#91ceff')
  label('EXPÉDITION',850,42,'#70e1b4')
  for(let i=10;i<80;i++) {
    const x=i%10*100+50,y=Math.floor(i/10)*70+35
    const color=i===arrival?'#ffbe53':i===dock?'#70e1b4':slots.includes(i)?'#91ceff':null
    box(x-49,y-34,98,68,'#34454c')
    if(color) {
      box(x-46,y-31,92,62,color)
      box(x-43,y-28,86,56,'#24343d')
      label(i===dock?'QUAI':i===arrival?'ENTRÉE':'S'+(slots.indexOf(i)+1),x,y+5,color)
    }
    if(racks.has(i)) {
      box(x-49,y-31,98,62,'#142128')
      for(const dy of [-28,24]) box(x-48,y+dy,96,4,'#ce703d')
      for(const dx of [-43,-13,17]) {
        box(x+dx,y-19,26,38,'#796452')
        box(x+dx+10,y-19,6,38,'#aa8d69')
      }
    }
    if(i===arrival && waiting<=6) parcel(x,y,waiting)
    if(stock.has(i)) parcel(x,y,stock.get(i).id)
    if(i===pos) {
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(angle)
      for(const dy of [-13,9]) box(10,dy,23,4,'#e5edef')
      for(const dy of [-21,13]) box(-24,dy,37,8,'#10191e')
      box(-27,-16,41,32,'#ffb52e')
      box(-16,-13,23,26,'#172831')
      box(-12,-9,14,18,'#7295a2')
      box(10,-20,5,40,'#10191e')
      ctx.restore()
      if(cargo) parcel(x,y,cargo.id)
    }
  }
  output.textContent = 'Livrés '+delivered+'/6   ·   En stock '+stock.size+'   ·   Chariot '+(cargo?'n° '+cargo.id:'vide')
  message.textContent = note || (delivered===6?'Service terminé ! Les six colis sont livrés.':
    cargo ? cargo.stored?'Livrez le colis au quai vert avec Espace.':'Déposez le colis sur une case bleue avec Espace.':
    stock.has(pos)?'Colis en stock. Appuyez sur Espace pour le reprendre.':
    pos===arrival && waiting<=6?'Appuyez sur Espace pour prendre le colis.':
    waiting<=6?'Rejoignez la réception orange ou reprenez un colis en stock.':'Reprenez un colis en stock pour le livrer.')
}
reset()
