// Local, shared geometry. Each live pallet keeps its own labels and movable
// components. Dimensions are in metres from the top of the wooden deck.
const freightModels=(()=>{
  const geo=new Map(),templates=new Map()
  function shape(key,make) {
    if(!geo.has(key)) geo.set(key,make())
    return geo.get(key)
  }
  function model(item) {
    const group=new THREE.Group()
    const steel=material(0x899aa4,'metal'),iron=material(0x304052,'metal')
    const oak=material(0xe4ac69,'wood1'),darkWood=material(0x98592c,'woodBlock')
    const paint=material(0xf8ac21,'paint'),black=material(0x242f39,'rubber')
    const blue=material(0x29748c,'paint'),red=material(0xc5482c,'paint')
    function child(name,x,y,z) {
      const o=new THREE.Group()
      o.name=name
      o.position.set(x,y,z)
      group.add(o)
      return o
    }
    function bar(x,y,z,w,h,d,m,parent=group) {
      return box(parent,x,y,z,w,h,d,m)
    }
    function cyl(x,y,z,r,h,m,axis='y',parent=group,n=28) {
      const g=shape('c'+n,()=>new THREE.CylinderGeometry(1,1,1,n))
      const obj=part(parent,x,y,z,m,g)
      obj.scale.set(r,h,r)
      if(axis==='z') obj.rotation.x=Math.PI/2
      if(axis==='x') obj.rotation.z=Math.PI/2
      return obj
    }
    function ring(x,y,z,r,tube,m,parent=group) {
      return part(parent,x,y,z,m,shape('r'+r+'/'+tube,()=>new THREE.TorusGeometry(r,tube,8,36)))
    }
    const sides=[-1,1]
    if(item.sku==='TU') {
      // Open steel pipes with a dark bore, bright cut ends and load binders.
      const tube=shape('tube',()=>new THREE.CylinderGeometry(.116,.116,2.52,24,1,true))
      const bore=new THREE.MeshPhongMaterial({color:0x283a45,side:THREE.BackSide})
      for(const row of [0,1,2]) for(let i=0;i<4-row;i++) {
        const x=(i-(3-row)/2)*.241,y=.173+row*.21
        part(group,x,y,0,steel,tube).rotation.x=Math.PI/2
        const inside=part(group,x,y,0,bore,tube)
        inside.rotation.x=Math.PI/2
        inside.scale.set(.87,1,.87)
        for(const s of sides) ring(x,y,s*1.252,.108,.008,steel)
      }
      for(const s of sides) {
        const z=s*.49
        bar(0,.026,z,1.15,.052,.11,darkWood)
        bar(0,.72,z,.46,.032,.055,paint)
        for(const k of sides) {
          bar(.51*k,.101,z,.07,.17,.11,oak)
          bar(.356*k,.425,z,.034,.655,.055,paint).rotation.z=k*.464
        }
      }
    } else if(item.sku==='BO') {
      const reel=child('tour',0,.52,0)
      const cable=material(0xa34b20,'paint')
      cyl(0,0,0,.382,.84,black,'z',reel,40)
      for(let j=-9;j<=9;j++) ring(0,0,j*.042,.379,.021,cable,reel)
      for(const s of sides) {
        cyl(0,0,s*.439,.504,.062,oak,'z',reel,40)
        ring(0,0,s*.458,.493,.012,darkWood,reel)
        cyl(0,0,s*.472,.14,.026,steel,'z',reel)
        cyl(0,0,s*.49,.068,.018,black,'z',reel)
        for(let i=0;i<6;i++) {
          const a=Math.PI*i/3
          cyl(.2*Math.cos(a),.2*Math.sin(a),s*.474,.023,.013,iron,'z',reel,6)
        }
        bar(.35,0,s*.472,.2,.04,.008,red,reel)
        for(const k of sides) bar(s*.52,.059,k*.44,.145,.12,.17,darkWood)
      }
    } else if(item.sku==='FU') {
      const rack=child('futs',0,0,0)
      for(const a of sides) for(const b of sides) {
        const x=a*.312,z=b*.312,coat=a===b?blue:iron
        cyl(x,.475,z,.288,.95,coat,'y',rack)
        for(const y of [.023,.302,.656,.944]) cyl(x,y,z,.299,.028,steel,'y',rack)
        cyl(x,.958,z,.263,.01,coat,'y',rack)
        cyl(x+.151,.978,z,.04,.031,red,'y',rack,12)
        for(const s of sides) bar(x,.476,z+s*.288,.17,.117,.009,paint,rack)
      }
      for(const y of [.22,.793]) for(const s of sides) {
        bar(s*.617,y,0,.02,.046,1.24,paint,rack)
        bar(0,y,s*.617,1.24,.046,.02,paint,rack)
      }
    } else if(item.sku==='CI') {
      bar(0,.055,0,1.2,.11,1.2,iron)
      const shell=new THREE.MeshPhongMaterial({color:0xccf5ff,transparent:true,opacity:.2,depthWrite:false,shininess:85})
      bar(0,.535,0,1.12,.85,1.12,shell)
      const fluid=child('liquide',0,.383,0)
      // Vertices on the free surface move, the bottom remains flat.
      bar(0,0,0,1.106,.54,1.106,new THREE.MeshPhongMaterial({color:0x258fa8,shininess:95}),fluid)
      for(const y of [.15,.39,.66,.94]) for(const s of sides) {
        bar(0,y,s*.58,1.18,.022,.021,steel)
        bar(s*.58,y,0,.021,.022,1.18,steel)
      }
      for(let i=-3;i<=3;i++) for(const s of sides) {
        bar(i*.19,.525,s*.571,.018,.884,.018,steel)
        bar(s*.571,.525,i*.19,.018,.884,.018,steel)
      }
      cyl(0,.981,0,.183,.043,black)
      cyl(0,1.016,0,.156,.036,red)
      cyl(.592,.193,0,.079,.125,black,'x')
      bar(.62,.27,0,.072,.064,.16,red)
    } else if(item.sku==='VI') {
      const glass=new THREE.MeshPhongMaterial({color:0x97e2e8,specular:0xffffff,
        shininess:120,transparent:true,opacity:.37,depthWrite:false})
      for(const s of sides) {
        bar(.45*s,.052,0,.087,.104,1.25,iron)
        for(const k of sides) bar(.45*s,.549,.156*k,.069,1.07,.06,iron).rotation.x=-k*.22
        bar(0,.102,s*.372,1.29,.052,.205,black)
        for(let j=0;j<4;j++) {
          const z=s*(.223+j*.031)
          bar(0,.569,z,1.21,.962,.026,glass).rotation.x=-s*.22
          bar(0,1.04,z-s*.105,1.213,.016,.028,blue)
        }
        for(const k of sides) {
          bar(k*.404,.555,s*.35,.055,1.02,.024,paint).rotation.x=-s*.22
          bar(k*.404,1.053,0,.055,.028,.508,paint)
        }
      }
      bar(0,.935,0,1.25,.07,.094,steel)
    } else if(item.sku==='BL') {
      // Bloc usiné posé sur deux madriers, sanglé sur son berceau.
      for(const s of sides) {
        bar(.39*s,.061,0,.17,.122,1.22,oak)
        for(const k of sides) bar(.39*s,.161,.55*k,.17,.087,.108,darkWood)
      }
      bar(0,.248,0,1.14,.252,.97,iron)
      for(const s of sides) {
        bar(.33*s,.25,0,.048,.263,.99,paint)
        bar(.33*s,.39,0,.076,.031,.13,steel)
        for(const k of sides) {
          cyl(.49*s,.379,.39*k,.046,.017,steel)
          cyl(.49*s,.39,.39*k,.024,.009,black)
        }
      }
      cyl(0,.396,0,.176,.045,steel)
      cyl(0,.42,0,.116,.006,black)
    } else if(item.sku==='MA') {
      bar(0,.081,0,1.24,.162,1.23,iron)
      bar(0,.245,.21,1.11,.185,.73,blue)
      cyl(.001,.593,.22,.337,.77,blue,'x')
      for(let i=-4;i<=4;i++) cyl(i*.076,.593,.22,.368,.034,iron,'x')
      for(const s of sides) {
        cyl(.418*s,.593,.22,.319,.091,steel,'x')
        cyl(.5*s,.593,.22,.165,.135,iron,'x')
        cyl(.582*s,.593,.22,.07,.06,steel,'x')
        bar(.63*s,.084,.14,.014,.135,.099,paint)
      }
      bar(-.19,.47,-.352,.533,.59,.395,blue)
      bar(-.19,.47,-.556,.481,.505,.024,steel)
      for(let i=0;i<5;i++) bar(-.19,.307+i*.05,-.578,.31,.022,.032,iron)
      for(const s of sides) cyl(-.2+s*.099,.627,-.585,.042,.032,s===1?red:paint,'z')
      bar(0,.97,.2,.43,.075,.19,paint)
    } else if(item.sku==='PD') {
      for(const s of sides) {
        const z=s*.59
        bar(0,.457,z,1.194,.913,1.102,oak)
        for(const k of sides) {
          bar(k*.593,.448,z,.045,.838,.08,darkWood).rotation.x=.85
          bar(0,.455,z+k*.55,1.2,.111,.032,darkWood)
          for(const y of [.062,.853]) bar(k*.611,y,z,.046,.106,1.115,darkWood)
          bar(k*.38,.466,z,.051,.937,1.125,iron)
          bar(.635*k,.065,s*.79,.025,.13,.115,paint)
        }
      }
      for(const s of sides) bar(.618*s,.3,0,.04,.067,2.264,steel)
    } else {
      const sack=shape('sac',()=>{
        const g=new THREE.SphereGeometry(1,18,12)
        const a=g.attributes.position
        const soften=v=>Math.sign(v)*Math.pow(Math.abs(v),.49)
        for(let i=0;i<a.count;i++) a.setXYZ(i,soften(a.getX(i)),soften(a.getY(i)),soften(a.getZ(i)))
        g.computeVertexNormals()
        return g
      })
      const canvas=new THREE.MeshLambertMaterial({color:0xf7deab,map:finish.paper})
      for(let i=0;i<5;i++) {
        const row=child('rang'+i,0,.104+i*.18,0)
        if(i%2) row.rotation.y=Math.PI/2
        for(const side of sides) {
          const obj=part(row,.305*side,0,0,canvas,sack)
          obj.scale.set(.31,.109,.611)
          bar(.305*side,.025,.603,.474,.018,.043,darkWood,row)
          for(const k of sides) bar(.305*side,.103,k*.21,.418,.01,.04,blue,row)
        }
      }
      for(const s of sides) bar(.315*s,.474,0,.058,.948,1.238,blue)
    }
    group.position.y=-.52
    group.traverse(configureShadows)
    return group
  }
  function install(p,item) {
    // The carton keeps its five original labels while it is off the scene.
    // Reusing the slot later never leaves a strap or plate on the next unit.
    if(!p.standard) p.standard={children:[...p.box.children],surfaces:p.surfaces}
    p.box.clear()
    p.rig=null
    const twin=item?.sku==='PD'
    for(const node of p.model.children) {
      if(node.userData.planks) node.scale.z=twin?2.34:1.4
      if(node.position.y===.12 && node.isMesh && node.position.z) node.position.z=Math.sign(node.position.z)*(twin?.79:.61)
    }
    if(!item) {
      p.box.add(...p.standard.children)
      p.surfaces=p.standard.surfaces
      graphics.apply(p.model)
      graphics.update(p.surfaces)
      return
    }
    p.rigs??=new Map()
    if(!p.rigs.has(item.sku)) {
      if(!templates.has(item.sku)) templates.set(item.sku,model(item))
      const object=templates.get(item.sku).clone()
      const rig={object,items:{}}
      object.traverse(node=>{if(node.name) rig.items[node.name]=node})
      if(rig.items.liquide) {
        const water=rig.items.liquide.children[0]
        water.geometry=water.geometry.clone()
        rig.liquid=water.geometry.attributes.position
      }
      const paper=new THREE.MeshBasicMaterial({map:p.ticket})
      // Tags on the reel follow its rotation. The other placards stand on
      // fixed metal brackets, clear of the moving loads and the drive shaft.
      const mount=rig.items.tour ?? object
      const label=(x,y,z,angle,w)=>{
        const tag=part(mount,x,y,z,paper,ticketShape)
        tag.rotation.y=angle
        tag.scale.set(w,w*2/3,1)
      }
      for(const side of [-1,1]) {
        const distances={BO:.409,TU:.51,VI:.635,PD:.65}
        const d=distances[item.sku] || .65
        const y=rig.items.tour?0:item.sku==='SA'?.398:.519
        const width=item.sku==='TU'?.34:.46
        if(y) barPlate(object,(d-.017)*side,y/2,0,.026,y,.038)
        barPlate(mount,d*side,y,0,.012,width*.71,width*1.04)
        label((d+.009)*side,y,0,side*Math.PI/2,width)
        const end=item.sku==='BO'?.51:item.sku==='VI'?.454:freight.bodyDepth(p)/2+.012
        if(y && end<.7) barPlate(object,0,y/2,(end-.017)*side,.038,y,.026)
        barPlate(mount,0,y,end*side,width*1.04,width*.71,.012)
        label(0,y,(end+.009)*side,side<0?Math.PI:0,width)
      }
      rig.surfaces=fadeMaterials(object)
      for(const m of rig.surfaces) if(m.transparent) m.userData.originalOpacity=m.opacity
      p.rigs.set(item.sku,rig)
    }
    p.rig=p.rigs.get(item.sku)
    p.box.add(p.rig.object)
    p.surfaces=p.rig.surfaces
    graphics.apply(p.model)
    graphics.update(p.surfaces)
    fade(p.surfaces,1)
  }
  function barPlate(parent,x,y,z,w,h,d) {
    box(parent,x,y,z,w,h,d,material(0x31414c,'metal'))
  }
  function motion(p,dx,dz) {
    const {items,liquid}=p.rig
    if(items.tour) {
      items.tour.position.x=dx
      items.tour.rotation.z=-dx/.504
    } else if(liquid) {
      for(let i=0;i<liquid.count;i++) if(liquid.getY(i)>0)
        liquid.setY(i,.5+clamp((dx*liquid.getX(i)+dz*liquid.getZ(i))*1.4,-.23,.23))
      liquid.needsUpdate=true
    } else if(items.futs) {
      items.futs.rotation.set(dz,0,-dx)
    } else {
      for(let i=0;i<5;i++) {
        const layer=items['rang'+i]
        layer.position.x=dx*(i+1)/5
        layer.position.z=dz*(i+1)/5
      }
    }
  }
  return {install,motion}
})()
