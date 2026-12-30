// Plan en mètres. Utilise les mêmes rectangles, trajectoires, lampadaires,
// portails et angles des bogies que le jeu, sans renderer ni horloge murale.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../public',name+'.js'),'utf8')
const jeu=read('jeu'),walkers=[null,null]
const context={x:0,z:0,pitchHeight:1.9,walking:{other:guest=>walkers[+guest]},lanOther:null,
  pallets:[],yard:{solids:[]},jack:{solids:()=>[]}}
const {trafic,sideRoute:road,rect,offset,overlaps,lights}=vm.runInNewContext(
  jeu.slice(jeu.indexOf('function rect('),jeu.indexOf('function obstructs('))+
  read('trafic')+'\n'+read('side-route')+'\n'+
  'const lights='+read('cour-3d').match(/const lights=(\[.*?\]\])/s)[1]+
  ';({trafic,sideRoute,rect,offset,overlaps,lights})',context)
const pi=Math.PI,nearly=(a,b)=>Math.abs(a-b)<1e-6
const lanes=[27.5,34.5,41.5],length=i=>i===2?6.06:12.19
const at=i=>-23.61-length(i)/2
const slab=(l,r,n,s)=>rect((l+r)/2,(s+n)/2,0,(r-l)/2,(s-n)/2)
function site(i) {
  const stuff=lights.map(([x,z])=>rect(x,z,0,.28,.28))
  stuff.push(slab(16.95,17.35,-86,-15.8),slab(102,102.4,-86,-3.3),slab(78,102,-28.1,-6),
    slab(43,76,-74,-61.34),slab(80.1,87.95,-74.7,-68.95),
    slab(77.6,86.52,-35.60,-30.59),slab(93.50,99.53,-35.05,-31.76))
  for(const [j,x] of lanes.entries()) {
    stuff.push(rect(x,at(j),0,1.22,length(j)/2))
    if(i===j) continue
    for(const s of [-1,1]) {
      const a=s*65*pi/180
      stuff.push(rect(x+s*(1.22+.605*Math.cos(a)),-23.61+s*.605*Math.sin(a),a,.605,.045))
    }
  }
  // Deux potences par portail et une semi déjà immobilisée en L1.
  return stuff.concat(trafic.obstacles({traffic:{entry:1,exit:1,bypass:{s:-5},
    l1:{s:29+15*pi/2+23.25,docked:true,curtain:1}}}))
}
// Borne inférieure de l’espace libre, calculée sur les axes séparateurs.
function margin(a,b) {
  const x=b.x-a.x,z=b.z-a.z
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s)
  return Math.max(Math.abs(x*a.c+z*a.s)-a.w-c*b.w-s*b.d,
    Math.abs(z*a.c-x*a.s)-a.d-s*b.w-c*b.d,
    Math.abs(x*b.c+z*b.s)-b.w-c*a.w-s*a.d,
    Math.abs(z*b.c-x*b.s)-b.d-s*a.w-c*a.d)
}
function measure(i,stop,shunt,end) {
  const r=road.initial(i),fixed=site(i)
  let min=Infinity,angle=0
  // Même ligne d’approche pour le recul, parcourue en sens inverse.
  for(const [leg,start,last] of [[0,r.s,stop],[2,shunt,end]]) {
    r.leg=leg
    for(let s=start;s<last;s+=.02) {
      r.s=s
      const p=road.pose(r)
      angle=Math.max(angle,Math.abs(p.a-p.b))
      assert.ok(Math.abs(p.rearSteering)<.35 && Math.abs(p.steering)<.28)
      const bodies=road.obstacles(r)
      // Gabarit des rétroviseurs inclus dans le contrôle de l’épure.
      bodies.push(offset(rect(p.x,p.z,p.a),4.13,0,.08,1.46))
      for(const b of bodies) for(const o of fixed) min=Math.min(min,margin(b,o))
    }
  }
  assert.ok(min>.40 && angle>.33 && angle<.35,'Épure C0'+(i+1)+' · '+min)
  // Les stabilisateurs télescopiques occupent la bande au-delà de chaque
  // extrémité de la caisse. Les deux appuis restent hors des autres places.
  let pads=Infinity
  for(const s of [-1,1]) {
    const z=at(i)+s*(length(i)/2+.50)
    const b=rect(lanes[i]-3.20+(4.95-1.6)/2,z,0,(4.95+1.6)/2,.35)
    for(const o of fixed) pads=Math.min(pads,margin(b,o))
  }
  assert.ok(pads>.14,'Stabilisateurs en conflit '+pads)
  console.log('C0'+(i+1)+' · pas de 2 cm · marge roulante ≥ '+Math.floor(min*100)+
    ' cm · marge stabilisateurs ≥ '+Math.floor(pads*100)+' cm · articulation '+(angle*180/pi).toFixed(1)+'°')
}
function scenario(i,rain,offsetTime,interruption=false) {
  const c={rain,traffic:trafic.initial(),job:{kind:'lateral',phase:'attente'}}
  const dt=1/30
  for(let n=0;n<offsetTime*30;n++) trafic.step(c,dt)
  const r=road.initial(i)
  c.imports={trip:{phase:'in',r,i}}
  assert.ok(!road.valid({...r,i:99},i) && !road.valid({...r,s:Infinity},i))
  let stop,shunt,entry=false,exit=false,reverse=false,stopped=0,departed=false
  const walker={x:lanes[i]-3.2,z:at(i)+8.7}
  if(interruption) walkers[1]=walker
  function tick() {
    trafic.step(c,dt)
    const p=road.pose(r)
    for(const truck of road.obstacles(r)) {
      for(const semi of trafic.obstacles(c)) assert.ok(!overlaps(truck,semi),'Conflit du trafic '+JSON.stringify([r,semi]))
      if(walkers[1]) assert.ok(!overlaps(truck,rect(walker.x,walker.z,0,.32,.32)))
    }
    assert.ok(trafic.valid(c.traffic) && road.valid(r,i))
    if(road.entry(r) && c.traffic.entry===1) entry=true
    if(road.exit(r) && c.traffic.exit===1) exit=true
    if(p.reverse && p.v>0) reverse=true
    return p
  }
  for(const returning of [false,true]) {
    if(returning) {
      for(let j=0;j<12*30;j++) tick()
      c.imports.trip.phase='out'
      c.job.phase='livre'
    }
    for(let frame=0;frame<120*30;frame++) {
      const before=tick(),point={...r}
      const done=road.step(c,r,returning,dt)
      if(!returning && before.distance>85 && walkers[1] && r.blocked && ++stopped>45) walkers[1]=null
      const next=road.pose(r)
      if(point.leg===1 && r.leg===2) shunt=r.s
      assert.ok(Math.hypot(next.x-before.x,next.z-before.z)<.16)
      assert.ok(road.valid(road.interpolate(point,r,.5),i))
      if(frame%43===0) {
        const saved=JSON.parse(JSON.stringify(point))
        assert.equal(road.step(c,saved,returning,dt),done)
        assert.equal(JSON.stringify(r),JSON.stringify(saved))
      }
      if(!done) continue
      assert.ok(road.valid(r,i))
      if(!returning) {
        stop=r.s
        const work=road.pose(r)
        assert.ok(nearly(work.x,lanes[i]-3.20) && nearly(work.z,at(i)+5.70))
        assert.ok(nearly(work.a,pi/2) && nearly(work.b,pi/2))
        c.imports.trip.phase='pads'
      } else departed=true
      break
    }
    assert.ok(stop && (!returning || departed),'Itinéraire bloqué '+JSON.stringify(c))
  }
  assert.ok(entry && exit && reverse && shunt && !road.pose(r).visible && !road.obstacles(r).length)
  if(interruption) assert.ok(stopped>45)
  c.imports.trip=null
  for(let n=0;n<20*30;n++) trafic.step(c,dt)
  assert.ok(c.traffic.l1.s>0 || c.traffic.bypass.s>0)
  return [stop,shunt,r.s]
}
for(let i=0;i<3;i++) {
  measure(i,...scenario(i,false,0,true))
  for(const delay of [14,27,42]) scenario(i,true,delay)
}
console.log('Portails, L1 stationné, navette engagée, freinage piéton, pluie, marche arrière, reprise et sortie OK')
