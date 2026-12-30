// Cour 17.7 — cinématique, priorité au portail et arrêt de sécurité de L1.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../public',name+'.js'),'utf8')
const jeu=read('jeu'),walkers=[null,null]
const context={x:0,z:0,walking:{other:guest=>walkers[+guest]},lanOther:null,
  pallets:[],yard:{solids:[]},jack:{solids:()=>[]}}
const {trafic,rect,overlaps}=vm.runInNewContext(
  jeu.slice(jeu.indexOf('function rect('),jeu.indexOf('function obstructs('))+
  read('trafic')+';({trafic,rect,overlaps})',context)
const next=(c,seconds)=>{
  for(let i=0;i<Math.round(60*seconds);i++) {
    trafic.step(c,1/60)
    assert.ok(trafic.valid(c.traffic))
  }
}
for(const rain of [false,true]) {
  const c={rain,traffic:trafic.initial(),job:{kind:'lateral',phase:'attente'}}
  assert.ok(!trafic.ready(c))
  next(c,.75)
  assert.ok(c.traffic.l1.v===0 && c.traffic.entry<1)
  walkers[1]={x:95,z:-57}
  next(c,12)
  const blocked=c.traffic.l1
  assert.ok(blocked.v===0 && blocked.s<24.5 && blocked.s>20 && blocked.brake)
  assert.equal(c.traffic.bypass.s,-5)
  walkers[1]=null
  next(c,33)
  assert.ok(trafic.ready(c))
  assert.ok(Math.abs(trafic.slot(c).z+41.62)<1e-6)
  assert.equal(trafic.obstacles(c).filter(b=>b.l1).length,1)
  const copy=JSON.parse(JSON.stringify(c))
  c.job.phase=copy.job.phase='quai'
  next(c,55)
  next(copy,55)
  assert.ok(trafic.ready(c))
  assert.equal(JSON.stringify(c.traffic),JSON.stringify(copy.traffic))
  context.yard.solids=[rect(59,-36,0,1.9,.97)]
  c.job.phase='livre'
  next(c,5)
  assert.ok(trafic.ready(c) && c.traffic.l1.brake)
  context.yard.solids=[]
  next(c,.5)
  assert.ok(!trafic.ready(c) && c.traffic.l1.curtain>0 && c.traffic.l1.v===0)
  next(c,6)
  assert.ok(c.traffic.l1.curtain===0 && trafic.slot(c).x<60)
  for(const key of ['l1','bypass']) {
    const bad=structuredClone(c.traffic)
    bad[key].s=NaN
    assert.equal(trafic.valid(bad),false)
  }
  let angle=0,passed=0
  for(let i=0;i<10000;i++) {
    const before=c.traffic.bypass.s
    trafic.step(c,1/30)
    const {l1,bypass}=c.traffic
    if(bypass.s<before) passed++
    const boxes=trafic.obstacles(c).filter(b=>b.d===1.275 && b.w>=2.6)
    if(l1.s>-5 && bypass.s>-5) {
      assert.equal(boxes.length,4)
      for(const a of boxes.slice(0,2)) for(const b of boxes.slice(2)) assert.ok(!overlaps(a,b))
      assert.ok(l1.s>37 || bypass.s>37)
      assert.ok(l1.s<90 || bypass.s<79)
      angle=Math.max(angle,boxes[0].a-boxes[1].a)
    }
  }
  assert.ok(angle>.51 && angle<.53)
  assert.ok(passed>=4)
}
console.log('Trafic routier 17.7 · piéton, freinage sec/pluie, L1, contournement, priorités et reprise OK')
