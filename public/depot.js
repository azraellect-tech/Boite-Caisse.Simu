// Coordonnées en mètres. L'origine et le mur sud du hall restent fixes.
function northFor(count) {
  return compactNorth-Math.max(0,count-2)*expansionDepth
}
const depotPlan=(()=>{
  const left=-12.2,right=2.6,axis=-4.8,entryL=-8,entryR=-1.6,bottom=28
  // Les passages se mesurent entre faces libres, le bardage finit à l'axe des poteaux.
  const entryPostWidth=.23,entryPostL=entryL-entryPostWidth/2,entryPostR=entryR+entryPostWidth/2
  const staffZ=18.75,staffHalf=.705,staffPostWidth=.096,staffPostAxis=staffHalf+staffPostWidth/2
  // Lecteur sur le mur extérieur, à gauche en arrivant de l'accueil.
  // Le garde-corps passe sous le boîtier. On badge depuis la passerelle.
  const timeClock={x:left-.46,z:staffZ-1}
  function nearClock(p) {
    return !!p && p.x<=left && staff(p.x,p.z) && Math.hypot(p.x-timeClock.x,p.z-timeClock.z)<=1.68
  }
  const gateZ=-12.6,gateWidth=6.4,gateHeight=4.5
  const gatePostWidth=.232,gatePostAxis=(gateWidth+gatePostWidth)/2
  // Le premier panneau emporte le joint, y compris dans le coude du rail.
  const seal={y:-.332,h:.085,d:.173}
  function gateSection(travel,i) {
    const s=(i+.5)*gateHeight/6+travel
    const a=Math.max(0,Math.min(Math.PI/2,(s-4.15)/.55))
    return {a,y:Math.min(s,4.15)+.55*Math.sin(a),
      z:.55*(1-Math.cos(a))+Math.max(0,s-4.15-.55*Math.PI/2)}
  }
  function gateClearance(travel) {
    if(!travel) return 0
    const {a,y}=gateSection(travel,0)
    return Math.min(gateHeight,y+(seal.y-seal.h/2)*Math.cos(a)-seal.d/2*Math.sin(a))
  }
  const approach={x:axis,z:5.05,a:0,w:3.2,d:2.95,s:0,c:1}
  function slot(id,guest=false) {
    // Le premier véhicule de chaque cariste est personnel. Le T18
    // et l’E25 permutent leurs places selon le départ de la carrière.
    const n=+guest
    if(id==='elec' || id==='base') {
      if(n===3) return {num:9,x:-10.66,z:10.05+4*2.9,heading:0}
      if(n===(id==='elec'?1:2)) return {num:'03B',x:1.06,z:10.05+4*2.9,heading:Math.PI}
    }
    const num=id==='base'?(n?2:1):id==='elec'?(n?2:3):({gerbeur:4,retract:5,diesel:6,pince:7,tracteur:8})[id]
    if(num===8) return {num,x:axis,z:21.72,heading:-Math.PI/2,
      trailer:{x:axis,z:25.52,heading:-Math.PI/2,attached:false}}
    const west=num>=5
    // Les fourches restent dans l’axe du marquage. Avancer les deux
    // contrepoids les plus longs pour laisser le mur ouest dégagé.
    const x=id==='diesel'?-10.10:id==='pince'?-10.50:west?-10.66:1.06
    return {num,x,z:10.05+((num-1)%4)*2.9,heading:west?0:Math.PI}
  }
  function inside(x,z,back=annexNorth) {
    return z>=back && z<=bottom && (z<=south?Math.abs(x)<=sideWall:x>=left && x<=right)
  }
  // L’accès du personnel est réservé au cariste à pied. Le mur du garage
  // reste plein pour les engins, les colis et le transpalette manuel.
  function staff(x,z) {
    return Number.isFinite(x) && Number.isFinite(z) && (x>=-48 && x<=-19 && z>=3 && z<=26 ||
      x>=-19 && x<=left && Math.abs(z-staffZ)<=staffHalf)
  }
  function validPoint(x,z,back=annexNorth) {
    if(!Number.isFinite(x) || !Number.isFinite(z)) return false
    return inside(x,z,back) || cour.exterior(x,z) || (Math.abs(x)>sideWall && Math.abs(x)<=sideWall+semi.gap+semi.length &&
      Math.abs(z-(x<0?westDockZ:sideDockZ))<=semi.half)
  }
  // Créés après les constantes du hall. Les mêmes obstacles servent aux
  // piétons, aux engins, aux impacts et aux corps libres sous Cannon.
  function walls() {
    const span=(a,b)=>rect((a+b)/2,south,0,(b-a)/2,.2)
    return [span(-sideWall,entryL),span(entryR,sideWall),
      ...[left,right].map(x=>rect(x,(south+bottom)/2,0,.2,(bottom-south)/2)),
      rect(axis,bottom,0,(right-left)/2,.2)]
  }
  return {left,right,axis,entryL,entryR,bottom,gateZ,gateWidth,gateHeight,gatePostWidth,gatePostAxis,
    entryPostL,entryPostR,entryPostWidth,staffZ,staffHalf,staffPostAxis,staffPostWidth,
    timeClock,nearClock,seal,gateSection,gateClearance,approach,slot,inside,staff,validPoint,walls}
})()

// L'ancien module D occupait les 12 m derrière le mur sud. Les deux
// morceaux d'allée se rejoignent désormais entre C et D. Une translation
// commune conserve l'orientation de chaque charge et de ses corps libres.
function migrateDepot(s) {
  // L’allongement du diesel et du chariot à pinces modifierait leur
  // position par rapport au mur. Ne reprendre que l’ancien repère exact,
  // pour les engins à vide, garés ou occupés.
  function realign(p,id) {
    if(!p || p.x!==-10.66 || p.heading!==0 || p.load || p.cargo || !['diesel','pince'].includes(id)) return
    const bay=depotPlan.slot(id)
    if(p.z===bay.z) p.x=bay.x
  }
  for(const p of s.yard?.parked || []) realign(p,p.id)
  realign(s,s.yard?.active?.[0])
  realign(s.fleet?.guest,s.yard?.active?.[1])
  yard.migrate(s)
  if(s.depotLayout!==undefined) return
  s.depotLayout=2
  if(!s.purchases.some(item=>item.id==='annex')) return
  const oldRow=south+expansionDepth/2
  const shift=storageRows[3].z-oldRow
  function distance(p) {
    if(!p || !Number.isFinite(p.z) || p.z<=south || p.z>south+expansionDepth) return 0
    return p.z>=oldRow-halfDepth?shift:shift+expansionDepth
  }
  // A truck can straddle the future south partition even when its centre
  // is still in the hall. Move the cab and its forks as a single unit.
  function vehicle(p,trailer=false) {
    if(!p) return 0
    const d=distance(p)
    if(d || p.z>south || p.z<south-3.6) return d
    const f=rect(p.x,p.z,p.heading)
    const area=trailer?offset(f,.35,0,2.25,.97):offset(f,.575,0,1.825,.71)
    return garageWalls.some(w=>overlaps(w,area))?shift+expansionDepth:0
  }
  function move(p,d=distance(p)) {
    if(p && d) p.z+=d
  }
  const carrying=new Map()
  const drivers=[s,s.fleet?.guest,...(s.fleet?.extra || []).map(e=>e?.guest)]
  for(const [i,t] of drivers.entries()) {
    if(!t) continue
    const tow=s.yard?.trailer?.attached && s.yard.active[i]==='tracteur'?s.yard.trailer:null
    const load=t.cargo || t.load
    const d=vehicle(t) || vehicle(tow,true) || distance(load && s.pallets[load.id-1])
    move(t,d)
    if(tow) move(tow,d)
    if(load) carrying.set(load.id,d)
    if(!jack.saved(s.field?.tools).some(tool=>tool.owner===i)) move(t.pedestrian)
  }
  for(const p of s.yard?.parked || []) move(p,vehicle(p))
  if(!s.yard?.trailer?.attached) move(s.yard?.trailer,vehicle(s.yard?.trailer,true))
  for(const p of [s.yard?.job?.stop,s.yard?.job?.load,s.field?.pickup,...(s.field?.pickups||[])]) move(p)
  for(const tool of jack.saved(s.field?.tools)) {
    const owner=drivers[tool.owner]
    const d=distance(tool) || distance(tool.load && s.pallets[tool.load-1])
    if(owner?.pedestrian) move(owner.pedestrian,d)
    move(tool,d)
    if(tool.load) carrying.set(tool.load,d)
  }
  for(const p of s.pallets) {
    const d=carrying.get(p.id) ?? distance(p)
    if(!d) continue
    move(p,d)
    for(const point of [p.loose?.body[0],p.loose?.carton?.[0],p.fall?.position])
      if(point) point[2]+=d
  }
  for(const dock of s.exits)
    if(dock.load && baseExits.some(d=>d.id===dock.id)) dock.startZ-=expansionDepth
}
