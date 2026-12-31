// Accessoires de ceinture. La poignée et le pivot restent communs à tous
// les modèles. +X pointe vers le lecteur, -X vers l'écran et le cariste.
// Toutes les pièces sont intégrées à la géométrie indexée du lecteur.
function makeScanner(kit,[id,body,trim]) {
  const {shape,patch,oval,casing,cloth,leather,plastic,tape,metal,rubber,canvas,stitch,ink,sole,white,alloy}=kit
  const brass=0xe6b552,red=0xff4b37,glass=0x14384c,signal=0x6df2dc
  const sides=[-1,1]
  function shell(c,x,y,z,w,h,d,r=6,m=plastic) {
    casing(c,m,x,y,z,w,h,d,r)
  }
  function bulb(c,x,y,z,w,h,d,m=plastic) {
    oval(c,m,x,y,z,w,h,d,Math.max(w,h,d)<=10?8:12)
  }
  // Flat normals on the thin stripes, grille fins and barcode. Do not
  // interpolate a metallic highlight across a sharp right-angle crease.
  function strip(c,x,y,z,w,h,d,m=plastic) {
    for(const s of sides) {
      patch(1,1,m,(u,v)=>[x+s*w/2,y+(v-.5)*h,z+s*(u-.5)*d,c])
      patch(1,1,m,(u,v)=>[x+s*(u-.5)*w,y+s*h/2,z+(v-.5)*d,c])
      patch(1,1,m,(u,v)=>[x+(v-.5)*w,y+s*(u-.5)*h,z+s*d/2,c])
    }
  }
  // Half-buried turned parts, with a bright chamfer around a flat face.
  // Keep the outside diameter and projection of the original fittings.
  function hub(c,x,y,z,r,h,m=metal) {
    const side=Math.sign(z),radii=[0,.78*r,r,r],depth=[h,h,.48*h,-h]
    patch(3,r>10?12:8,m,(u,v,i,j)=>{
      const a=2*Math.PI*u,d=radii[j]
      return [x+d*Math.cos(a),y+d*Math.sin(a),z+side*depth[j],c]
    },side<0)
  }
  function screw(y,z) {
    const depth=[-97,-97,-96,-90],radii=[0,2.4,3.2,3.2]
    patch(3,8,metal,(u,v,i,j)=>{
      const a=2*Math.PI*u,r=radii[j]
      return [depth[j],y+r*Math.sin(a),z+r*Math.cos(a),alloy]
    })
    patch(1,1,rubber,(u,v)=>[-97.15,y+v-.5,z+(u-.5)*4,ink],true)
  }
  function keycap(z) {
    const corners=[[-8,-4],[8,-4],[9.5,-2.5],[9.5,2.5],[8,4],[-8,4],[-9.5,2.5],[-9.5,-2.5]]
    const depth=[-101,-101,-99.5,-90],scale=[0,.8,1,1]
    patch(3,8,rubber,(u,v,i,j)=>{
      const [a,b]=corners[i%8],f=scale[j]
      return [depth[j],71+f*b,z+f*a,z?ink:trim]
    })
    // Etched arrows and a short raised bar on the middle key.
    if(z) patch(1,2,plastic,(u,v)=>[-101.2,69+4*u,z+(v-.5)*1.6+Math.sign(z)*(1.5-6*Math.abs(u-.5)),white])
    else patch(1,1,plastic,(u,v)=>[-101.2,70+2*u,8*v-4,white])
  }
  function disc(c,x,y,z,r,h,m=plastic,n=12) {
    shape(c,m,[[y,0,0,x,z],[y,r,r,x,z],[y+h,r,r,x,z],[y+h,0,0,x,z]],n)
  }
  function lens(x=114,y=110) {
    shell(ink,x,y,0,14,54,93,5,rubber)
    shell(glass,x+7,y,0,5,38,78,2,tape)
    strip(red,x+11,y,0,3,13,68,tape)
    strip(0xffc7a6,x+13,y+2,0,2,3,61,tape)
  }
  // Everything above the fingers is interchangeable, including the bezel.
  // Leave the trigger at the bend in the index finger in every edition.
  shell(body,27,42,0,18,29,25,5)
  shell(trim,0,-94,0,74,25,69,7,rubber)
  shell(body,0,-105,0,67,9,63,3)
  shell(ink,0,65,0,80,15,62,4,rubber)
  let frame=trim
  switch(id) {
    case 0: // Optique 07
      shell(body,12,108,0,184,99,118,15)
      shell(trim,85,110,0,67,102,125,13,rubber)
      for(const s of sides) {
        shell(ink,6,112,s*59,53,48,8,4,leather)
        for(let j=0;j<4;j++) strip(0x50687d,-9+j*10,112,s*64,4,33,5,metal)
      }
      break
    case 1: // Turbo V8, deux bancs de cylindres et filtre chromé
      shell(body,9,99,0,202,77,106,11)
      shell(sole,3,137,0,159,12,113,4,rubber)
      for(const s of sides) for(let j=0;j<4;j++) {
        const x=-51+35*j,z=36*s
        disc(trim,x,142,z,15,21,metal)
        disc(alloy,x,163,z,13,5,metal)
        disc(ink,x,168,z,9,2,rubber)
        bulb(alloy,x,113,s*52,11,20,10,metal)
      }
      disc(ink,0,143,0,23,26)
      disc(body,0,169,0,28,8)
      disc(alloy,0,177,0,9,4,metal,6)
      break
    case 2: // Lance à eau, raccords métalliques et voyant de pression
      shell(body,-10,109,0,176,93,110,16)
      for(const x of [51,84,108]) shell(x===84?trim:alloy,x,110,0,27,77,94,12,metal)
      for(const s of sides) {
        hub(trim,-15,112,54*s,31,9)
        hub(white,-15,112,59*s,23,6,plastic)
        for(let i=-3;i<=3;i++) {
          const a=i*Math.PI/5
          strip(i>1?red:ink,-15+15*Math.sin(a),112+15*Math.cos(a),65*s,2.4,2.4,1)
        }
        strip(ink,-15,118,65*s,2.5,12,2)
        hub(red,-15,112,66*s,4,2)
      }
      disc(ink,-23,151,0,30,9,rubber)
      bulb(red,-23,164,0,24,21,24,tape)
      shell(trim,-57,144,0,17,49,116,7)
      break
    case 3: // Une carrosserie de rallye avec aileron
      shell(body,8,96,0,207,69,105,14)
      shell(glass,-12,134,0,91,36,93,13,tape)
      shell(body,-12,153,0,73,11,94,5)
      for(const s of sides) {
        strip(trim,75,131,s*14,71,3,10)
        strip(trim,-12,160,s*14,62,3,10)
        strip(ink,-69,155,s*38,9,23,7,metal)
        for(const x of [-43,65]) {
          hub(sole,x,88,s*51,24,14,rubber)
          hub(alloy,x,88,s*60,14,7)
          hub(trim,x,88,s*66,7,3)
        }
      }
      shell(trim,-68,169,0,28,9,125,4)
      frame=body
      break
    case 4: // Sous-marin, périscope et hublots
      bulb(body,10,111,0,102,55,66)
      for(const s of sides) for(let i=0;i<3;i++) {
        const x=-29+38*i,z=(i===1?64:60)*s
        hub(trim,x,111,z,16,6)
        bulb(glass,x,111,z+s*4,11,11,4,tape)
        bulb(signal,x-3,116,z+s*6,5,2,2,tape)
      }
      disc(trim,0,157,0,28,14,metal)
      disc(body,0,171,0,12,29,metal)
      shell(trim,13,199,0,47,24,24,6,metal)
      bulb(glass,37,199,0,3,9,9,tape)
      shell(trim,104,111,0,19,64,96,9)
      frame=body
      break
    case 5: // Mini-cabine, suspension et galets de câble
      shell(body,9,111,0,199,96,113,14)
      shell(glass,10,128,0,200,40,118,9,tape)
      shell(trim,8,154,0,209,14,125,6)
      strip(trim,9,93,0,200,9,115)
      for(const s of sides) {
        for(const x of [-27,13,53]) strip(body,x,128,58*s,7,43,5)
        strip(trim,0,178,s*33,12,38,9,metal)
        hub(ink,0,197,s*34,13,7,rubber)
      }
      strip(alloy,0,197,0,7,7,91,metal)
      frame=body
      break
    case 6: // Un petit jardin suspendu
      shell(body,4,103,0,205,83,106,18)
      shell(trim,0,138,0,183,16,115,7,rubber)
      shape(body,plastic,[[144,24,24],[176,36,36],[178,39,39],[184,39,39],[184,0,0]],20)
      disc(0x523b2e,0,184,0,32,3,leather)
      disc(0x53a455,0,184,0,4,34)
      for(const s of sides) {
        bulb(0x75ba4d,0,193,23*s,13,9,23,cloth)
        for(let i=0;i<3;i++) bulb(trim,-25+38*i,107,s*52,9,13,4)
      }
      for(let j=0;j<6;j++) bulb(trim,13*Math.cos(j*Math.PI/3),215,13*Math.sin(j*Math.PI/3),10,7,10)
      bulb(0xffb327,0,220,0,10,7,10)
      frame=body
      break
    case 7: // Grille-pain, tranches grillées et commande à ressort
      shell(body,10,111,0,201,96,118,18)
      shell(alloy,5,154,0,175,14,105,6,metal)
      for(const s of sides) {
        const z=24*s
        shell(sole,4,162,z,131,5,28,2)
        shell(0xab5826,4,176,z,99,31,17,7,leather)
        shell(0xe9aa58,4,192,z,109,15,20,7,cloth)
        shell(0xffdc90,4,179,z+8*s,88,22,4,2,cloth)
        strip(ink,35,111,s*59,11,47,4)
        shell(trim,35,125,s*64,36,9,10,4)
        hub(trim,-7,109,s*58,17,8,rubber)
        strip(white,-7,117,s*66,3,10,2)
      }
      break
    case 8: // Comptoir de saloon et insigne étoilé
      shell(body,9,110,0,205,90,111,13,leather)
      for(const x of [-53,69]) shell(trim,x,110,0,15,99,119,6,metal)
      for(const s of sides) {
        for(let j=0;j<4;j++) strip(0x593929,7,83+17*j,s*56,106,3,3,leather)
        hub(ink,7,111,s*57,33,5,leather)
        // Ten alternating points make a stamped, five-point sheriff star.
        patch(2,10,metal,(u,v,i,j)=>{
          const a=u*Math.PI*2,r=(i%2?12:26)*[0,.91,1][j]
          return [7+r*Math.sin(a),111+r*Math.cos(a),s*[66,64,61][j],brass]
        },s>0)
      }
      disc(trim,6,155,0,38,7,metal)
      disc(body,6,162,0,24,13,leather)
      break
    case 9: // Appareil photo avec deux molettes et objectif à bagues
      shell(body,-1,111,0,161,96,116,10,leather)
      shell(trim,-1,151,0,164,17,119,6,metal)
      for(const s of sides) {
        disc(ink,-14,159,33*s,16,10,rubber)
        disc(s===1?red:alloy,-14,169,33*s,12,6,metal)
        for(let i=0;i<3;i++) strip(trim,28+9*i,109,s*59,4,56,4,rubber)
      }
      for(const x of [75,85,95,105]) shell(x===95?trim:ink,x,110,0,7,78,94,3,metal)
      shell(sole,88,110,0,52,68,80,12,leather)
      break
    case 10: // Orbiteur, verrière et propulseurs jumelés
      bulb(body,4,110,0,102,54,58)
      bulb(glass,8,155,0,48,25,34,tape)
      for(const s of sides) {
        bulb(trim,-6,106,s*49,80,23,17)
        bulb(alloy,-65,106,s*54,26,24,16,metal)
        bulb(signal,-85,106,s*55,7,14,12,tape)
        strip(trim,-38,144,s*43,26,45,7,metal)
      }
      shell(trim,93,111,0,38,73,95,12)
      frame=body
      break
    case 11: { // Console de mixage et boule à facettes
      shell(body,9,103,0,205,85,112,13,tape)
      disc(ink,10,145,0,23,10)
      const radii=[16,27,34,34,27,16]
      for(let j=0;j<5;j++) {
        const h=153+11*j,r=radii[j],next=radii[j+1]
        for(let i=0;i<10;i++) {
          const a=i*Math.PI*.2
          shape([trim,alloy,body,0x68dccc][(i+j)%4],metal,
            [[h,r,r,10],[h+11,next,next,10]],1,a,a+Math.PI*.2)
        }
      }
      disc(alloy,10,208,0,16,1,metal)
      for(const s of sides) for(let i=0;i<6;i++) {
        const h=[19,38,23,14,28,41][i]
        strip(i%2?trim:signal,-33+i*15,83+h*.5,s*56,9,h,3,tape)
      }
      break
    }
    case 12: // Coffre de bord et ferrures
      shell(body,6,97,0,207,68,112,8,leather)
      shell(body,6,141,0,203,48,107,16,leather)
      shell(body,6,153,0,199,37,85,13,leather)
      shell(trim,6,124,0,207,12,120,4,metal)
      for(const s of sides) {
        shell(trim,6+s*65,121,0,14,108,119,6,metal)
        for(const y of [86,102,139]) strip(0x553320,6,y,s*(y<124?56:54),184,2,2,leather)
        shell(trim,12,115,s*61,28,33,6,3,metal)
        hub(ink,12,118,s*64,6,3)
        strip(ink,12,111,s*65,5,10,2)
        for(const x of [-52,68]) hub(brass,x,124,s*60,5,4)
      }
      frame=body
      break
    case 13: // Visière de ninja et bandages
      shell(body,8,106,0,204,82,107,14,leather)
      shell(trim,17,127,0,198,23,114,8,canvas)
      shell(ink,1,145,0,149,14,113,5,leather)
      for(const s of sides) {
        for(let i=0;i<3;i++) {
          strip(alloy,-40+i*12,102,s*54,5,23,4,metal)
          strip(trim,36+i*12,152,s*31,5,8,42,stitch)
        }
        bulb(trim,-65,134,s*54,15,14,12,canvas)
        bulb(trim,-78,154,s*49,9,21,8,canvas)
      }
      frame=body
      break
    case 14: // Grenouille
    case 15: { // Canard
      const frog=id===14
      bulb(body,12,111,0,106,54,67)
      for(const s of sides) {
        const z=34*s
        bulb(body,10,159,z,30,30,28)
        bulb(white,-5,166,z,19,19,19)
        bulb(sole,-19,168,z,10,11,11,tape)
        bulb(white,-27,173,z+3,4,4,4,tape)
        bulb(frog?0xf69981:trim,23,115,s*59,28,16,9)
        if(frog) bulb(trim,58,87,s*50,33,15,13,rubber)
      }
      shell(trim,103,108,0,53,frog?47:33,111,13,rubber)
      if(!frog) shell(trim,102,85,0,47,12,105,5,rubber)
      lens(130,108)
      frame=body
      break
    }
    case 16: { // Petit colis scellé, étiquette et renforts
      shell(body,8,111,0,204,104,116,6,canvas)
      strip(trim,9,111,0,205,107,27,tape)
      strip(trim,22,111,0,23,108,119,tape)
      for(const s of sides) {
        strip(white,-22,115,s*58,54,39,3,cloth)
        for(let j=0;j<7;j++) strip(ink,-40+6*j,114,s*60,j%3?2:4,23,2)
      }
      frame=body
      break
    }
    case 17: // Sceptre du roi du quai
      shell(body,7,104,0,201,84,110,17,leather)
      disc(trim,6,142,0,48,10,metal)
      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4,x=6+38*Math.cos(a),z=38*Math.sin(a)
        shape(trim,metal,[[150,16,16,x,z],[164,11,11,x,z],[189,3,3,x,z]],8)
        bulb(j%2?trim:0xcb4163,x,190,z,7,7,7,tape)
      }
      bulb(body,6,158,0,34,23,34,cloth)
      for(const s of sides) {
        bulb(trim,15,106,s*54,21,27,7,metal)
        bulb(0x38cabe,15,106,s*59,14,19,6,tape)
      }
      break
    case 18: { // Seau de plage, sable, anse et pelle
      // The reader is on the wall of the pail. Preserve the screen,
      // lower grip and trigger of the ordinary scanner in both views.
      const {PI,cos,sin}=Math
      const cx=9
      shape(body,plastic,[[67,0,0,cx],[67,61,55,cx],[70,66,59,cx],[83,67,61,cx],
        [162,84,76,cx],[174,84,76,cx],[174,77,69,cx],[149,73,65,cx],[149,0,0,cx]],28)
      shape(trim,plastic,[[157,83,75,cx],[161,89,81,cx],[173,89,81,cx],
        [178,86,78,cx],[178,76,68,cx],[173,76,68,cx]],28)
      shape(trim,plastic,[[69,64,58,cx],[70,68,61,cx],[78,69,62,cx],[80,66,59,cx]],28)
      shell(trim,90,110,0,52,61,85,9)
      for(const s of sides) {
        bulb(trim,cx,142,s*74,15,15,9)
        hub(alloy,cx,142,s*83,8,5)
      }
      // Moulded waves on the tapered wall, clear of the pivots.
      kit.patch(2,56,plastic,(u,v)=>{
        const a=u*2*PI,y=102+v*12+4.2*cos(a*10)
        return [cx+cos(a)*(69+(y-83)*.215),y,sin(a)*(63+(y-83)*.19),white]
      })
      kit.patch(24,8,plastic,(u,v)=>{
        const a=v*PI,t=u*2*PI,r=v>.36 && v<.64?9:5
        const arc=81+r*sin(t)
        return [cx+20*sin(a)+r*cos(t),142+arc*sin(a),arc*cos(a),r>5?body:trim]
      })
      // The shovel leans towards the reader, leaving space for the handle.
      bulb(0xe4b577,cx,164,0,76,17,68,cloth)
      bulb(0xffda92,-11,171,13,51,18,42,cloth)
      shape(red,plastic,[[173,6,6,-13,-23],[210,6,6,-26,-23],[226,6,6,-32,-23]],10)
      for(const s of sides) shape(red,plastic,[[222,6,6,-31,-23],[243,5,5,-39,-23+s*13]],8)
      shell(red,-39,244,-23,10,9,35,3)
      break
    }
  }
  if(id!==14 && id!==15) lens()
  // Common read-out stays visible at the same angle in first person.
  shell(frame,-72,111,0,45,98,122,11,rubber)
  shell(alloy,-94,112,0,13,77,102,4,metal)
  shell(glass,-103,112,0,8,70,95,3)
  for(const s of sides) for(const y of [79,145]) screw(y,54.5*s)
  for(const z of [-29,0,29]) keycap(z)
}

// One personal display travels between the two camera rigs. Other players
// and the holster keep the dark glass, never the operator's report.
function showScannerScreen(tool,action,layer) {
  const data=action?.reader
  let mesh=showScannerScreen.panel
  if(!data) {
    if(mesh?.parent===tool) mesh.visible=false
    return
  }
  if(!mesh) {
    const canvas=document.createElement('canvas')
    canvas.width=384
    canvas.height=288
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=4
    mesh=new THREE.Mesh(new THREE.PlaneGeometry(.092,.068),
      new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false}))
    mesh.name='Écran de la scanette'
    mesh.position.set(-.108,.112,0)
    mesh.rotation.y=-Math.PI/2
    showScannerScreen.panel=mesh
  }
  if(mesh.parent!==tool) {
    tool.add(mesh)
    mesh.layers.set(layer)
  }
  mesh.visible=true
  const {mode,status,result}=data
  const percent=status==='busy'?Math.min(99,Math.floor(action.progress*100)):0
  const key=[mode,status,percent,result?.ref,result?.destination,result?.health,result?.mass].join('|')
  if(mesh.userData.label===key) return
  mesh.userData.label=key
  const map=mesh.material.map,ctx=map.image.getContext('2d')
  const bg='#061826',white='#effaff',green='#62efb7',amber='#ffbd48',blue='#6be4ff'
  const ready=status==='ready',busy=status==='busy',scan=mode==='scan'
  const accent=result?green:ready||busy?blue:amber
  function box(color,x,y,w,h) {
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function caption(color,value,y,size) {
    ctx.font='800 '+size+'px system-ui'
    ctx.textAlign='center'
    ctx.fillStyle=color
    ctx.fillText(value,192,y,354)
  }
  box(bg,0,0,384,288)
  box(accent,0,0,384,78)
  caption(bg,result?scan?'SCAN  ✓':'INSPECTION  ✓':scan?'SCAN':'INSPECTION',59,57)
  if(result) {
    caption(white,result.ref,186,112)
    const dest=result.destination
    const line=scan?(dest.length>6?dest:dest+' · '+result.mass+' kg'):'État '+result.health
    caption(accent,line,261,59)
  } else if(busy) {
    caption(white,percent+' %',198,112)
    box('#30485c',24,230,336,32)
    box(accent,24,230,336*percent/100,32)
  } else {
    // Viewfinder corners enclose the barcode or the inspection lens.
    for(const x of [70,314]) for(const y of [100,183]) {
      box(accent,x,y,x<192?32:-32,y<130?8:-8)
      box(accent,x,y,x<192?8:-8,y<130?26:-26)
    }
    if(scan) {
      for(let i=0;i<15;i++) box(white,97+i*13,110,i%3?6:11,64)
    } else {
      ctx.strokeStyle=white
      ctx.lineWidth=12
      ctx.beginPath()
      ctx.arc(180,134,29,0,Math.PI*2)
      ctx.moveTo(200,154)
      ctx.lineTo(225,179)
      ctx.stroke()
    }
    caption(ready?white:accent,ready?'PRÊT':status==='blocked'?'BLOQUÉ':'EN ATTENTE',264,69)
  }
  map.needsUpdate=true
}
