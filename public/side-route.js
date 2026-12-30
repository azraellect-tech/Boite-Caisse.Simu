// Porte-conteneur à bogie directeur. La seule abscisse s (en mètres à la
// sellette) pilote la conduite, l’attelage, les obstacles et le rendu LAN.
const sideRoute=(()=>{
  const pi=Math.PI,half=pi/2,radius=15,turn=12,bogie=8
  const start=-5,queue=12.45,west=18+half*radius+80
  // Au point d’inversion (X=60), toute la semi est droite sur la voie
  // de contournement. À la sortie, l’arrière dépasse le portail de 10 cm.
  const shunt=west-60,exitTurn=west-42,end=exitTurn+half*radius+18+13
  const bays=[27.5,34.5,41.5].map((x,i)=>{
    const lane=x-3.20,z=-23.61-(i===2?6.06:12.19)/2+5.70
    const corner=west-lane-turn
    return {corner,stop:corner+half*turn+z+53-turn}
  })
  // 0 = arrivée, 1 = dégagement en marche arrière, 2 = reprise en avant.
  const initial=i=>({i,s:start,v:0,leg:0,brake:false,blocked:false})
  const valid=(r,i)=>!!r && Number.isInteger(i) && i>=0 && i<3 && r.i===i &&
    [0,1,2].includes(r.leg) && Number.isFinite(r.s) && r.s>=(r.leg===0?start:shunt) &&
    r.s<=(r.leg===2?end:bays[i].stop) && Number.isFinite(r.v) && r.v>=0 && r.v<=4.45 &&
    typeof r.brake==='boolean' && typeof r.blocked==='boolean'
  const parked=r=>r.leg===0 && r.s===bays[r.i].stop && r.v===0
  function path(i,s,out) {
    if(s<=18) return {x:95,z:-86+s,a:half}
    if(s<west-80) {
      const t=(s-18)/radius
      return {x:80+radius*Math.cos(t),z:-68+radius*Math.sin(t),a:half+t}
    }
    const corner=out?exitTurn:bays[i].corner
    if(s<=corner) return {x:west-s,z:-53,a:pi}
    const R=out?radius:turn,sign=out?1:-1,d=s-corner
    if(d>=half*R) return {x:west-corner-R,z:-53-sign*(R+d-half*R),a:pi+sign*half}
    const t=d/R
    return {x:west-corner-R*Math.sin(t),z:-53-sign*R*(1-Math.cos(t)),a:pi+sign*t}
  }
  // Le centre du bogie suit la courbe de la sellette à 8 m de corde,
  // et non à 8 m d’arc. On retrouve le point par convergence, y compris
  // à la jonction d’un virage et d’une droite ou lors de la marche arrière.
  function frame(i,s,out) {
    const p=path(i,s,out)
    let d=bogie,q
    for(let n=0;n<5;n++) {
      q=path(i,s-d,out)
      const error=bogie-Math.hypot(p.x-q.x,p.z-q.z)
      if(Math.abs(error)<1e-6) break
      d+=error
    }
    const b=Math.atan2(p.z-q.z,p.x-q.x)
    p.b=b<0?b+2*pi:b
    p.rearSteering=q.a-p.b
    return p
  }
  const visible=r=>r.s>start && (r.leg!==2 || r.s<end)
  function pose(r) {
    const {i,s,v,leg,brake}=r,out=leg===2
    const p=frame(i,s,out)
    const steering=Math.atan(3.29*(path(i,s+.55,out).a-path(i,s-.55,out).a)/1.1)
    return {...p,distance:s,steering,v,brake,reverse:leg===1,visible:visible(r)}
  }
  function body(r,s,pad) {
    const p=frame(r.i,s,r.leg===2)
    return [offset(rect(p.x,p.z,p.a),1.9,0,2.60+pad,1.275+pad),
      offset(rect(p.x,p.z,p.b),-5.70,0,7.20+pad,1.275+pad)]
  }
  const obstacles=r=>visible(r)?body(r,r.s,0):[]
  const entry=r=>r.leg===0 && r.s>=queue-.001 && r.s<33
  const exit=r=>r.leg===2 && r.s>=end-49 && r.s<end-16
  function interpolate(a,b,t) {
    if(!a || !b || a.leg!==b.leg || a.i!==b.i) return b
    return {...b,s:a.s+(b.s-a.s)*t,v:a.v+(b.v-a.v)*t}
  }
  // Les capteurs couvrent l’avant ET le déport de l’arrière au braquage.
  // Une palette posée dans le conteneur voisin reste hors du gabarit.
  function clearance(r,sign,reach) {
    const p=path(r.i,r.s,r.leg===2)
    const nearby=trafic.sensors(-9).filter(b=>Math.abs(p.x-b.x)<=reach+18 && Math.abs(p.z-b.z)<=reach+18)
    if(!nearby.length) return Infinity
    for(let d=0;d<=reach;d+=.25) {
      const [cab,bed]=body(r,r.s+sign*d,.25)
      if(nearby.some(b=>overlaps(cab,b)||overlaps(bed,b))) return Math.max(0,d-.7)
    }
    return Infinity
  }
  function step(c,r,returning,dt) {
    if(returning && r.leg===0) r.leg=1
    const t=c.traffic
    // Les semi engagées peuvent terminer leur course. Une L1 en attente
    // de chargement est en dehors de notre trajectoire, même rideau ouvert.
    if(t.bypass.s>start || t.l1.s>start && !t.l1.docked) {
      r.blocked=r.brake=true
      r.v=0
      return false
    }
    const sign=r.leg===1?-1:1,goal=[bays[r.i].stop,shunt,end][r.leg]
    let remaining=(goal-r.s)*sign
    if(r.leg===0 && t.entry<1 && r.s<=queue) remaining=queue-r.s
    if(r.leg===2 && t.exit<1 && r.s<=end-36) remaining=end-36-r.s
    const decel=c.rain?2.45:3.40
    const clear=clearance(r,sign,Math.min(remaining+.7,2+r.v*r.v/(2*decel)))
    const gap=Math.min(remaining,clear)
    const limit=r.leg===1?2.55:c.rain?3.45:4.45
    const target=Math.min(limit,Math.sqrt(Math.max(0,2*decel*gap)))
    r.brake=target<r.v-.005 || gap<.01
    r.v=Math.max(r.v-decel*dt,Math.min(target,r.v+1.52*dt))
    const advance=Math.min(gap,r.v*dt)
    if(advance>=gap) r.v=0
    r.blocked=clear<remaining && r.v<.01
    r.s+=sign*advance
    if(r.s!==goal) return false
    r.brake=true
    if(r.leg===1) {r.leg=2;return false}
    return true
  }
  function sound(r,channels) {
    if(!visible(r)) return
    const p=pose(r),speed=r.v*(p.reverse?-1:1),effort=r.v/4.45
    const engine={x:p.x+3*Math.cos(p.a),z:p.z+3*Math.sin(p.a),
      vx:speed*Math.cos(p.a),vz:speed*Math.sin(p.a)}
    channels.push(['side-diesel','dieselIdle',.19-.06*effort,.92+.69*effort,engine],
      ['side-pull','dieselPull',.31*effort,(.92+.69*effort)/1.74,engine])
  }
  return {initial,valid,parked,step,entry,exit,pose,obstacles,interpolate,sound}
})()
