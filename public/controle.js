// The host rechecks the physical load at completion. A reusable model slot
// alone is never the identity of a parcel, on disk or over the network.
const controlDesk=(()=>{
  const strap=1,wrap=2,secured=new Map(),decorated=new Map()
  const stock=new Map()
  let previous=null
  const pack=p=>p.special?.sku || 'box'
  const canWrap=sku=>['box','FU','PD','SA'].includes(sku)
  const films={
    TU:'Extrémités ouvertes. Préférez les sangles autour du faisceau.',
    BO:'Les flasques du touret doivent rester accessibles.',
    CI:'Gardez la vanne et le niveau de la citerne visibles.',
    VI:'Conservez les prises du chevalet et les chants du verre dégagés.',
    MA:'Laissez le moteur et les commandes accessibles.'
  }
  function flags(p) {
    const row=secured.get(p.id)
    return row && p.bill?.number===row[1]?row[2]:0
  }
  // Friction and lashing attenuate new loads only. Recovery, balance,
  // impact history and the permanent damage of a rescue lot stay intact.
  function strain(p,stress,shock) {
    const mask=flags(p)
    if(!mask) return stress+shock
    const tension=stress>0?stress*(mask&strap?.60:1)*(mask&wrap?.90:1):stress
    return tension+shock*(mask&wrap?.65:1)
  }
  const impact=p=>flags(p)&wrap?.65:1
  function mobility(p) {
    if(p.special.sku==='CI') return 1 // The liquid is free inside the cage.
    const mask=flags(p)
    return (mask&strap?.70:1)*(mask&wrap?.75:1)
  }
  function intact(p) {
    return p?.active && p.bill && !p.shipped && !p.lost && !p.fall && !p.loose?.broken && !p.lanBroken
  }
  function available(p) {
    if(!intact(p) || p.inbound || p.outbound || p.destination || p.lanMoving ||
       !handling.stable(p) || jack.carries(p)) return false
    const j=handling.current()
    return !handling.taskLoad(p) || !j || !semi.is(j) ||
      !semi.docks.some(d=>j[semi.feedKey(d)]===-p.bill.number)
  }
  // Measure from the nearest point of the rotated load, not its centre.
  // This includes the overhang of the pipes and both ends of a double pallet.
  function find(actor,guest) {
    if(!actor || actor.seat || actor.board || jack.held(guest)) return null
    let best=null,score=Infinity
    const yaw=actor.yaw??actor.face
    for(const p of pallets) {
      if(!p.active || p.tier>1 || Math.abs(actor.x-p.x)>3 || Math.abs(actor.z-p.z)>3 || !available(p)) continue
      const r=footprint(p),dx=actor.x-p.x,dz=actor.z-p.z
      const u=clamp(dx*r.c+dz*r.s,-r.w,r.w),v=clamp(dz*r.c-dx*r.s,-r.d,r.d)
      const point=offset(r,u,v)
      const d=Math.hypot(point.x-actor.x,point.z-actor.z)
      const aim=(-dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.01,Math.hypot(dx,dz))
      const weight=d-.68*aim+.13*(p.tier && actor.pitch>.1?-1:p.tier)
      if(d>1.65 || weight>=score) continue
      // The collision box of an entire rack is solid to a pedestrian.
      // Test line of sight to its opening while retaining the actual reach
      // to the parcel. The side posts and any loose stock still block it.
      const rack=p.bay?.row.bounds
      if(rack && Math.abs(point.z-rack.z)<rack.d) {
        const side=Math.sign(actor.z-rack.z)
        if(side*(point.z-rack.z)<0 || Math.abs(actor.z-rack.z)<rack.d) continue
        point.z=rack.z+side*rack.d
      }
      if(!passages.accessible(actor,point,guest)) continue
      score=weight
      best={p,x:point.x,z:point.z,d}
    }
    return best
  }
  const token=(action,p)=>action+'-'+p.id+'-'+p.bill.number
  function actions(actor,guest=false) {
    const hit=find(actor,guest)
    if(!hit) return []
    const {p,x,z,d}=hit,mask=flags(p),sku=pack(p)
    const result=[]
    function offer(kind,label,hint,seconds,disabled) {
      result.push({id:token(kind,p),label,hint:p.bill.ref+' · '+hint,seconds,x,z,
        ...(disabled?{disabled}:{})})
    }
    offer('scan','Scanner l’étiquette','Référence, commande, destination et délai.',.68)
    const reach=p.tier?'Redescendez la palette au sol.':d>.92?'Rapprochez-vous de la palette.':''
    offer('inspect','Inspecter la charge','État, équilibre et conseils de prise.',1.15,reach)
    const stop=reach || (p.bill.half?'Regroupez les deux demi-lots à l’atelier.':'')
    offer('strap','Renforcer le sanglage','Moins d’usure quand la charge penche.',2.35,
      stop || (mask&strap?'Sangles de renfort déjà posées.':''))
    offer('wrap','Filmer la palette','Limite les efforts brusques et maintient le lot.',2.85,
      stop || films[sku] || (mask&wrap?'Film déjà posé.':''))
    return result
  }
  function location(p) {
    if(p.bay) return p.bay.id+(p.tier?' · niveau '+p.tier:' · sol')
    const inlet=inlets.find(d=>overlaps(d.area,footprint(p)))
    return inlet?.id || 'Au sol'
  }
  function describe(p,scan) {
    const b=p.bill,item=productFor(b),mask=flags(p)
    const rows=[]
    const add=(label,value)=>rows.push([label,String(value)])
    let hint=p.special?.handling || 'Centrez les fourches et gardez la charge basse en déplacement.'
    if(scan) {
      add('Client',b.client || 'Non attribué')
      add('Commande',b.code || (handling.taskLoad(p)?'Mission':b.dock?'Expédition directe':'Réserve'))
      if(handling.taskLoad(p)) {
        const job=handling.current()
        const target=job && handling.plan(job).to[-1-b.number]
        add('Destination',target?.label || 'Inventaire sur place')
        if(b.s01) add('Tournée',(b.semiDock || 'E03')+' · '+b.s01)
      } else {
        add('Destination',b.dock || 'Stock disponible')
        add('Échéance',b.due ? (b.day?'J'+(b.dueDay||b.day)+' · ':'')+b.due:'Aucune')
      }
      add('Valeur',euros.format(b.value))
      add('Masse',b.mass+' kg')
      add('Emplacement',location(p))
      if(!p.special) hint='Inspectez la charge au sol pour vérifier son maintien et son équilibre.'
    } else {
      add('Masse',b.mass+' kg')
      add('Fragilité',b.fragility)
      add('Choc enregistré',p.hit?'Oui':'Non')
      add('Usure des sangles',Math.round(100*p.damage)+' %')
      add('Renfort',mask&strap?'Sangles posées':'Aucun')
      add('Film',mask&wrap?'Posé':canWrap(pack(p))?'Absent':'Non adapté')
      const lateral=Math.round(100*p.cg.z),longitudinal=Math.round(100*p.cg.x)
      const offset=[lateral && Math.abs(lateral)+' cm à '+(lateral>0?'droite':'gauche'),
        longitudinal && Math.abs(longitudinal)+' cm '+(longitudinal>0?'vers l’avant':'vers l’arrière')].filter(Boolean)
      add('Centre de masse',offset.join(' · ') || 'Centré')
      if(b.incident) hint='Sangles déjà endommagées. Les renforts limitent l’usure sans réparer la charge.'
      else if(b.half) hint='Demi-lot. Rejoignez l’atelier avant de renforcer le chargement.'
      else if(!p.special && item?.glass) hint='Verre fragile. Filmez le lot et évitez les freinages brusques.'
      else if(!p.special && p.damage>.25) hint='Renforcez les sangles avant de repartir. Évitez les virages serrés.'
      else if(!p.special && mask) hint='Les protections limitent les contraintes sans empêcher une chute.'
    }
    return {title:(scan?'Étiquette':'Inspection')+' · '+b.ref,subtitle:b.goods,rows,hint}
  }
  function perform(id,actor,guest=false) {
    if(lanRole==='guest') return false
    const offer=actions(actor,guest).find(a=>a.id===id)
    if(!offer || offer.disabled) return false
    const [kind,slot]=id.split('-'),p=pallets[Number(slot)-1]
    const b=p.bill
    if(kind==='scan' || kind==='inspect') {
      // The final inventory scan can immediately recycle its own pallet.
      previous={id,report:describe(p,kind==='scan')}
      if(kind==='scan' && handling.scan(p)) return b.ref+' · Inventaire mis à jour.'
      return b.ref+(kind==='scan'?' · Étiquette lue.':' · Inspection terminée.')
    }
    const mask=flags(p)|(kind==='strap'?strap:wrap)
    secured.set(p.id,[p.id,b.number,mask])
    return b.ref+(kind==='strap'?' · Sangles de renfort posées.':' · Film de maintien posé.')
  }
  function report(id) {
    if(previous?.id===id) return previous.report
    const p=pallets[Number(id.split('-')[1])-1]
    if(!intact(p) || ![token('scan',p),token('inspect',p)].includes(id)) return null
    return describe(p,id.startsWith('scan-'))
  }
  function recycle(p) {
    if(secured.delete(p.id)) floorWork.changed()
    decorated.get(p.id)?.removeFromParent()
    decorated.delete(p.id)
  }
  function reset() {
    previous=null
    secured.clear()
    for(const root of decorated.values()) root.removeFromParent()
    decorated.clear()
  }
  function save() {
    if(!secured.size) return null
    const rows=[]
    for(const row of secured.values()) {
      const p=pallets[row[0]-1]
      if(intact(p) && flags(p)) rows.push([...row])
    }
    return rows.length?rows:null
  }
  function valid(data,loads) {
    if(data==null) return true
    if(!Array.isArray(data) || data.length>poolLimit) return false
    const seen=new Set(),numbers=new Set()
    for(const row of data) {
      if(!Array.isArray(row) || row.length!==3) return false
      const [id,n,mask]=row
      if(!Number.isInteger(id) || id<1 || id>poolLimit || seen.has(id) ||
         !Number.isSafeInteger(n) || !n || numbers.has(n) || ![1,2,3].includes(mask)) return false
      seen.add(id)
      numbers.add(n)
      if(loads) {
        const p=loads[id-1]
        if(!intact(p) || p.id!==id || p.bill.number!==n || p.bill.half || p.inbound) return false
        const item=productFor(p.bill)
        if((mask&wrap) && item?.special && !canWrap(item.sku)) return false
      }
    }
    return true
  }
  function sync(data) {
    secured.clear()
    if(data) for(const row of data) secured.set(row[0],[...row])
  }
  function restore(data) {
    reset()
    sync(data)
  }

  // One shared PBR set. Warp and weft belong to the orange webbing, long
  // translucent ridges follow the direction of the stretch film. No lights,
  // shadow casters or per-frame textures are added to the warehouse.
  let finishes
  function materials() {
    if(finishes) return finishes
    const n=128
    function texture(pixel,color=false) {
      const data=new Uint8Array(n*n*4)
      for(let y=0;y<n;y++) for(let x=0;x<n;x++) data.set(pixel(x,y),(y*n+x)*4)
      const map=new THREE.DataTexture(data,n,n)
      map.wrapS=map.wrapT=THREE.RepeatWrapping
      map.magFilter=THREE.LinearFilter
      map.minFilter=THREE.LinearMipmapLinearFilter
      if(color) map.colorSpace=THREE.SRGBColorSpace
      map.generateMipmaps=true
      map.needsUpdate=true
      return map
    }
    function yarn(x,y) {
      const w=(x+y)%8<4?18:-12
      const border=Math.min(x,n-1-x)
      if(border<6) return [105+w,41+w,18,255]
      if(border<12 && y%24<14) return [255,227,153,255]
      return [245+w*.5,119+w,18+w,255]
    }
    const web=new THREE.MeshStandardMaterial({map:texture(yarn,true),bumpMap:texture(yarn),
      bumpScale:.00038,roughness:.82,side:THREE.DoubleSide})
    const ripples=(x,y)=>{
      const a=2*Math.PI*x/n
      const t=y+1.9*Math.sin(a)+.9*Math.sin(2*a+y*.09817)
      const folds=Math.pow(.5+.5*Math.cos(t*Math.PI/16),14)
      const wrinkle=12*Math.sin(2.11*t)+6*Math.sin(1.47*t)
      return [157+wrinkle,225+wrinkle,239+wrinkle,48+wrinkle+105*folds]
    }
    const film=new THREE.MeshStandardMaterial({map:texture(ripples,true),
      bumpMap:texture(ripples),bumpScale:.0018,roughness:.28,metalness:.06,
      transparent:true,depthWrite:false,opacity:.91})
    const metal=new THREE.MeshStandardMaterial({roughness:.38,metalness:.46,vertexColors:true})
    finishes={web,film,metal}
    return finishes
  }
  // Coordinates from the pallet base. Each kind has a bearing surface of
  // its own. Never run webbing through an axle, a valve or the glass panes.
  function routing(sku) {
    switch(sku) {
      case 'TU': return {band:.335,path:[[.563,.489],[.23,1.044]]}
      case 'VI': return {band:.476,path:[[.651,.432],[.593,.455]]}
      case 'CI': return {band:.396,path:[[.607,1.27],[.572,1.293]]}
      case 'BO': {
        const path=[]
        for(let i=0;i<=12;i++) {
          const a=.38+(Math.PI/2-.38)*i/12
          path.push([.411*Math.cos(a),.84+.411*Math.sin(a)])
        }
        return {band:.323,path}
      }
      case 'MA': return {band:.269,path:[[.632,.504],[.621,.994],[.578,1.093],[.462,1.246],[.22,1.337]],
        rear:[[.628,.499],[.101,1.099]],rearLeft:[[.628,.499],[.476,1.099]]}
      case 'PD': return {band:.864,path:[[.648,1.232],[.611,1.268]],film:[.648,1.164,1.235,.055]}
      case 'FU': return {band:.407,path:[[.636,1.277],[.594,1.304]],film:[.636,.636,1.258,.142]}
      case 'SA': return {band:.469,path:[[.643,1.209],[.586,1.269]],film:[.644,.642,1.225,.112]}
      default: return {band:.537,path:[[.651,1.342],[.62,1.381]],film:[.649,.649,1.338,.036]}
    }
  }
  function geometry(vertices,uv,indices) {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  const both=[-1,1]
  function webbing({band,path,rear,rearLeft}) {
    const vertices=[],uv=[],indices=[]
    for(const s of both) {
      const top=s<0 && rear?rear:path
      const left=s<0 && rearLeft?rearLeft:top
      const line=[[-.683,.277],...left.map(([x,y])=>[-x,y]),...[...top].reverse(),[.683,.277]]
      let total=0
      for(let i=0;i<line.length;i++) {
        const [x,y]=line[i],k=vertices.length/3
        if(i) {
          total+=Math.hypot(x-line[i-1][0],y-line[i-1][1])
          indices.push(k-2,k-1,k,k,k-1,k+1)
        }
        for(const z of both) vertices.push(x,y,s*band+.032*z)
        uv.push(0,total*8,1,total*8)
      }
    }
    return geometry(vertices,uv,indices)
  }
  function sleeves([w,d,h,r]) {
    const vertices=[],uv=[],indices=[]
    const perimeter=[]
    for(let i=0;i<4;i++) for(let j=0;j<=4;j++) {
      const a=(i+j/4)*Math.PI/2
      perimeter.push([(i===0 || i===3?w-r:r-w)+r*Math.cos(a),
        (i<2?d-r:r-d)+r*Math.sin(a)])
    }
    perimeter.push(perimeter[0])
    let distance=0
    for(let i=0;i<perimeter.length;i++) {
      const [x,z]=perimeter[i],k=vertices.length/3
      if(i) {
        distance+=Math.hypot(x-perimeter[i-1][0],z-perimeter[i-1][1])
        for(let j=0;j<3;j++) {
          const a=k-4+j
          indices.push(a,a+1,a+4,a+4,a+1,a+5)
        }
      }
      // A folded edge catches the light at the top and the bottom.
      for(const [y,b] of [[.257,1.004],[.284,1],[h-.018,1],[h,1.004]]) {
        vertices.push(x*b,y,z*b)
        uv.push(distance*.89,y*1.52)
      }
    }
    return geometry(vertices,uv,indices)
  }
  // Fixed end plates, pawl, axle and short blue handle. All hardware on
  // one parcel shares one draw call, and only the near model carries it.
  function buckles({band}) {
    const cube=new THREE.BoxGeometry(),pos=cube.attributes.position,vertices=[],rgb=[]
    const tint=new THREE.Color()
    function section(x,y,z,w,h,d,c) {
      tint.setHex(c)
      for(let i=0;i<cube.index.count;i++) {
        const n=cube.index.getX(i)
        vertices.push(x+w*pos.getX(n),y+h*pos.getY(n),z+d*pos.getZ(n))
        rgb.push(tint.r,tint.g,tint.b)
      }
    }
    for(const s of both) for(const t of both) {
      const z=band*t
      section(.688*s,.293,z,.033,.075,.106,0x344452)
      for(const edge of both) section(.702*s,.333,z+.046*edge,.043,.115,.012,0xc0ccd6)
      section(.706*s,.356,z,.033,.027,.109,0x65727a)
      section(.724*s,.31,z,.015,.022,.107,0x29b7c8)
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals()
    return g
  }
  // The anchors stay on the deck. Apply the same lateral displacement
  // as the moving load to the textile above them. Geometry stays shared
  // across slots, while every mesh has its own two blend weights.
  function follow(g,sku) {
    if(!['BO','FU','SA'].includes(sku)) return
    const a=g.attributes.position,dx=[],dz=[]
    for(let i=0;i<a.count;i++) {
      const h=Math.max(0,a.getY(i)-.32)
      const weight=sku==='BO'?(h>0?1:0):sku==='FU'?h:Math.min(1,h/.92)
      dx.push(weight,sku==='FU'?-a.getX(i)*weight:0,0)
      dz.push(0,sku==='FU'?-a.getZ(i)*weight:0,weight)
    }
    g.morphTargetsRelative=true
    g.morphAttributes.position=[dx,dz].map(data=>new THREE.Float32BufferAttribute(data,3))
  }
  function rig(sku) {
    if(!stock.has(sku)) {
      const style=routing(sku)
      const web=webbing(style),film=style.film && sleeves(style.film)
      follow(web,sku)
      if(film) follow(film,sku)
      stock.set(sku,{web,metal:buckles(style),film})
    }
    const root=new THREE.Group(),paint=materials()
    root.name=sku
    for(const [name,shape] of Object.entries(stock.get(sku))) {
      if(!shape) continue
      const mesh=new THREE.Mesh(shape,paint[name])
      mesh.name=name
      mesh.receiveShadow=true
      root.add(mesh)
    }
    return root
  }
  function range(p) {
    const eye=walking.state || {x,z}
    return Math.hypot(p.x-eye.x,p.z-eye.z)
  }
  const near=p=>!!flags(p) && range(p)<7
  function draw() {
    for(const [id,root] of decorated) {
      const p=pallets[id-1]
      if(intact(p) && flags(p) && pack(p)===root.name) continue
      root.removeFromParent()
      decorated.delete(id)
    }
    for(const [id] of secured) {
      const p=pallets[id-1]
      if(!intact(p)) continue
      const mask=flags(p)
      if(!mask) continue
      const distance=range(p)
      let root=decorated.get(id)
      if(!root) {
        if(distance>15) continue
        root=rig(pack(p))
        p.model.add(root)
        decorated.set(id,root)
      }
      const m=p.surfaces[0]
      root.visible=distance<15 && p.box.visible && m.visible &&
        m.opacity>=(m.userData.originalOpacity??1)-.01
      if(root.visible) for(const part of root.children) {
        part.visible=part.name==='film'?!!(mask&wrap) && distance<9:
          !!(mask&strap) && (part.name==='web' || distance<5)
        if(part.visible && part.morphTargetInfluences && p.motion) {
          part.morphTargetInfluences[0]=p.motion[0]
          part.morphTargetInfluences[1]=p.motion[2]
        }
      }
    }
  }
  return {actions,perform,report,save,restore,sync,reset,recycle,valid,strain,impact,mobility,near,draw}
})()
