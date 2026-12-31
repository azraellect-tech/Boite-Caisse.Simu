// Les quatre surfaces sont des propriétés de collision. Aucune dépendance
// aux noms des textures, au niveau de détail, au regroupement ou aux GLB.
const impactContacts=(()=>{
  // Chercher la première intersection pendant le pas refusé. Au contact
  // frontal on obtient un segment, sur un angle un point, et au levage
  // toute l'empreinte en appui sur la tablette.
  function patch(next,solid,before) {
    if(!overlaps(next,solid)) return null
    let t=1,b=next
    if(before && !overlaps(before,solid)) {
      let lo=0
      for(let i=0;i<12;i++) {
        const f=(t+lo)*.5
        const part=rect(before.x+(next.x-before.x)*f,before.z+(next.z-before.z)*f,
          before.a+(next.a-before.a)*f,next.w,next.d)
        if(overlaps(part,solid)) { b=part; t=f }
        else lo=f
      }
    } else if(before) t=0
    const points=clippedFootprint(b,solid)
    if(!points.length) return null
    let u=0,v=0
    for(const [a,d] of points) { u+=a; v+=d }
    const {x,z}=offset(solid,u/points.length,v/points.length)
    let nx=0,nz=0,depth=Infinity
    const radius=(p,i,j)=>p.w*Math.abs(i*p.c+j*p.s)+p.d*Math.abs(j*p.c-i*p.s)
    for(const {c,s} of [b,solid]) for(const [i,j] of [[c,s],[-s,c]]) {
      const gap=(b.x-solid.x)*i+(b.z-solid.z)*j
      const overlap=radius(b,i,j)+radius(solid,i,j)-Math.abs(gap)
      if(overlap<depth) {
        depth=overlap
        nx=i*Math.sign(gap)
        nz=j*Math.sign(gap)
      }
    }
    return {t,x,z,nx,ny:0,nz}
  }
  function partHeight(parts,b,point) {
    if(b===parts.chassis) return .23
    if(b===parts.load) return ground+lift-slack+.28
    const along=(point.x-b.x)*b.c+(point.z-b.z)*b.s
    return pivotY+lift*Math.cos(mastTilt)+(.68+along/Math.cos(mastTilt))*Math.sin(mastTilt)-.04
  }
  // Une lame peut effleurer plusieurs volumes pendant le même pas. Seuls
  // les contacts simultanés du premier obstacle doivent apparaître.
  function first(hits) {
    hits.sort((a,b)=>a.t-b.t)
    const result=[]
    for(const {t,...hit} of hits) {
      if(t>hits[0].t+.001 || result.length===2) break
      if(!result.some(p=>p.part===hit.part)) result.push(hit)
    }
    return result
  }
  function boundaries() {
    const walls=[]
    for(const dock of semi.docks) {
      const {side,z}=dock
      if(semi.open(dock)) {
        const depth=semi.gap+semi.length
        for(const s of [-1,1]) {
          walls.push(rect(side*(sideWall+.8),z+s*(40+semi.half),0,1,40))
          walls.push(rect(side*(sideWall+depth/2),z+s*(semi.half+.06),0,depth/2,.06))
        }
        walls.push(rect(side*(sideWall+depth-.06),z,0,.06,semi.half))
      } else walls.push(rect(side*(sideWall-.2+1),0,0,1,80))
    }
    walls.push(rect(0,north+.2-1,0,sideWall,1),...garageWalls)
    return walls
  }
  function scenery(b,before,add,other) {
    if(charger.visible) for(const base of stationBases) if(obstructs(b,base,before)) add(base,'metal')
    for(const solid of rackSolids) if(obstructs(b,solid,before)) add(solid,'metal')
    if(other) for(const solid of other.all) if(obstructs(b,solid,before)) add(solid,'metal')
    if(!outside(b)) return
    if(cour.east(b)) {for(const wall of cour.obstacles) add(wall,'metal');return}
    for(const wall of boundaries()) add(wall,'mineral')
    add(housing,'metal')
    for(const exit of exits) if(exit.area) add(exit.area,'metal')
    for(const inlet of inlets) if(inlet.load) add(inlet.area,'metal')
  }
  function palletSurface(point,solid,height) {
    if(height<=.32 || solid.w<.635) return 'wood'
    // Le carton est en retrait de 65 mm par rapport à la planche.
    const dx=point.x-solid.x,dz=point.z-solid.z
    const reach=freight.bodyDepth(solid)/2
    const {x,z}=offset(solid,clamp(dx*solid.c+dz*solid.s,-.635,.635),
      clamp(dz*solid.c-dx*solid.s,-reach,reach))
    point.x=x
    point.z=z
    return solid.special?.surface || 'cardboard'
  }
  function truck(parts,previous,{other,pallets,vertical=0}={}) {
    const candidates=[]
    function record(b,solid,surface,{shelf,base}={}) {
      const part=parts.all.indexOf(b)
      const owner=other?.remotes?.find(r=>r.load===solid)
      if(owner) base=ground+Math.max(0,owner.vehicleState.lift-slack)
      const point=patch(b,solid,previous?.all[part])
      if(!point) return
      let y=partHeight(parts,b,point)
      if(shelf!==undefined) {
        if(vertical) {
          y=vertical>0?shelf-deck:shelf
          point.nx=point.nz=0
          point.ny=-Math.sign(vertical)
        } else y=clamp(y,shelf-deck,shelf)
      }
      if(base!==undefined) {
        y=clamp(y,base,base+palletHeight)
        surface=palletSurface(point,solid,y-base)
      }
      candidates.push({...point,y,part,surface})
    }
    if(pallets) {
      for(const p of pallets) hits(parts,footprint(p),p.tier,previous,(b,solid)=>
        record(b,solid,'wood',{base:ground+tiers[p.tier]}))
    } else {
      if(!vertical) {
        parts.all.forEach((b,i)=>scenery(b,previous.all[i],(solid,surface)=>record(b,solid,surface),other))
        for(const row of rows) record(parts.chassis,row.bounds,'metal')
      }
      intersectsDeck(parts,lift,(b,shelf)=>{
        for(const row of rows) record(b,row.bounds,'metal',{shelf})
      })
    }
    return first(candidates)
  }
  function sliding(p,b,before,parts,other,others) {
    const candidates=[]
    function add(solid,surface) {
      const point=patch(b,solid,before)
      if(point) candidates.push({...point,y:ground+tiers[p.tier]+.28,part:3,surface})
    }
    scenery(b,before,add,other)
    for(const q of others) if(q!==p && q.tier===p.tier && obstructs(b,footprint(q),before)) add(footprint(q),'wood')
    hits(parts,b,p.tier,null,(part,solid)=>{
      const old=rect(solid.x+before.x-b.x,solid.z+before.z-b.z,solid.a,solid.w,solid.d)
      const point=patch(solid,part,old)
      if(!point) return
      point.nx*=-1
      point.nz*=-1
      const y=partHeight(parts,part,point)
      const surface=palletSurface(point,solid,y-ground-tiers[p.tier])
      candidates.push({...point,y,part:parts.all.indexOf(part),surface})
    })
    return first(candidates)
  }
  return {truck,sliding}
})()

// Atlas RGBA linéaire de quatre vignettes procédurales. Le grain suit
// l'éclat lors de sa rotation. L'atlas n'est créé qu'au premier impact.
function impactAtlas() {
  const size=64,bytes=new Uint8Array(4*size*size*4)
  let seed=127
  const noise=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)-.5
  const soft=(x,w)=>Math.max(0,Math.min(1,.5+x/w))
  function pixel(tile,i,j,r,g,b,a) {
    let k=4*((4*j+tile)*size+i)
    for(const c of [r,g,b,a]) bytes[k++]=Math.round(255*Math.max(0,Math.min(1,c)))
  }
  for(let j=0;j<size;j++) {
    const v=(j+.5)/32-1,fibre=noise(),tear=noise()*.14
    for(let i=0;i<size;i++) {
      const u=(i+.5)/32-1,n=noise()
      // Étincelle effilée, cœur blanc et halo ambre.
      const r=Math.hypot(u,v*4.8)
      const glow=Math.exp(-2.6*r*r)*soft(.93-Math.abs(u),.14)
      const core=Math.exp(-13*r*r)
      pixel(0,i,j,1,.32+.65*core,.036+.64*core,Math.min(1,glow*1.35))
      // Bois fendu, veinage longitudinal et extrémités en biseau.
      const edge=.24-.085*u-Math.abs(v+.04*u)+.033*n
      const wood=soft(Math.min(edge,.83-Math.abs(u-v*.42)+tear),.045)
      const vein=.85+.32*fibre+.12*Math.sin(v*70+u*1.9)+.09*n
      pixel(1,i,j,.83*vein,.48*vein,.19*vein,wood)
      // Kraft déchiré, cannelures et une tranche plus claire.
      const strip=Math.min(.48+.09*u-Math.abs(v-.06*Math.sin(6*u))+.085*n,.67-Math.abs(u+v*.32)+tear)
      const kraft=.79+.26*n+.15*Math.sin(32*u+v)+.42*soft(.09-strip,.06)
      pixel(2,i,j,.63*kraft,.28*kraft,.088*kraft,soft(strip,.045))
      // Nuage floconneux pour la sciure et le béton.
      const distance=Math.hypot(u,v)+.085*Math.sin(9*u+3*v)*Math.cos(8*v)
      pixel(3,i,j,1,1,1,soft(.55-distance,.78)**2*(.85+.30*n))
    }
  }
  const texture=new THREE.DataTexture(bytes,4*size,size)
  texture.magFilter=texture.minFilter=THREE.LinearFilter
  texture.needsUpdate=true
  return texture
}
