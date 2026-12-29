// Offline rig check. Use the game's own Three.js and the actual grip path.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const THREE = require('../public/three.min.js')
const world = vm.createContext({ THREE, performance, scene: new THREE.Scene(), ground: 0,
  walking: { state: { x: 0, z: 0, face: 0 } } })
for (const name of ['cariste.js', 'transpalette.js']) {
  vm.runInContext(readFileSync(join(__dirname, '../public', name), 'utf8'), world, { filename: name })
}
const { createOperator, operatorHands, jack } = vm.runInContext('({createOperator, operatorHands, jack})', world)
const camera = new THREE.PerspectiveCamera(68, 16 / 9, .04, 110)
const palm = glove => glove.localToWorld(new THREE.Vector3(0, -.331, 0))
function floorGap(model) {
  let low = Infinity
  model.updateMatrixWorld(true)
  model.traverseVisible(node => {
    if (!node.isMesh) return
    const m = node.matrixWorld.elements, points = node.geometry.attributes.position.array
    for (let i = 0; i < points.length; i += 3)
      low = Math.min(low, m[13] + m[1] * points[i] + m[5] * points[i + 1] + m[9] * points[i + 2])
  })
  return low
}
for (const guest of [false, true]) {
  const { model, pose } = createOperator(guest)
  const belt = model.getObjectByName('ceinture')
  for (const tool of ['hands', 'jack', 'scanner', 'film']) {
    pose(0, 0, .1, 0, 0, 0, 0, 1, { id: 'idle', tool, progress: 0 })
    for (const [part, selected] of [['scan', 'scanner'], ['wrap', 'film']]) {
      const stowed = belt.getObjectByName(part)
      assert.equal(stowed.visible, tool !== selected)
      let copies = 0
      model.traverseVisible(node => { if (node.geometry === stowed.geometry) copies++ })
      assert.equal(copies, 1, selected)
    }
  }
  pose(0, 0, .1, 0, 0, 0, 1)
  assert.equal(belt.visible, false)
  for (const id of ['jack-grab', 'jack-release']) for (let i = 0; i <= 200; i++) {
    const progress = i / 200, t = id === 'jack-grab' ? progress : 1 - progress
    const action = { id, tool: 'jack', progress }
    pose(0, 0, 1.65 / 200, 0, -.24, 0, 0, 1, action)
    operatorHands(camera, true, guest, action)
    const grips = jack.gesture(id, progress)
    for (const [side, grip] of [[-1, grips.left], [1, grips.right]]) {
      const hand = palm(model.getObjectByName('gant' + side))
      if (t > .25 && t < .32) assert.ok(hand.x < -.18, 'Gant derrière le dos')
      if (t >= (side === 1 ? .36 : .70)) {
        assert.ok(hand.distanceTo(grip) < .005, 'Prise du timon en suivi')
        assert.ok(palm(operatorHands.view.hands[side === 1 ? 1 : 0]).distanceTo(grip) < .005, 'Prise en vue subjective')
      }
    }
  }
  const head = model.getObjectByName('casque')
  const position = () => head.getWorldPosition(new THREE.Vector3())
  for (const force of [0, .54, 1]) {
    const hit = t => pose(0, 0, 1 / 60, 0, 0, 0, 0, 1, null, { t, force, side: guest ? -1 : 1 })
    let impact
    for (const t of [0, .22, .39, .48, .55, .62, .7, .85, 1, 1.5, 2.65, 2.8, 3, 3.32, 3.54, 3.85, 4.12]) {
      hit(t)
      const gap = floorGap(model)
      assert.ok(gap > -.005 && (t < 1.5 || gap < .005), 'Appui au sol à ' + t + ' s')
      if (t === .39) assert.ok(position().x > .47, 'Projection vers l’avant')
      if (t === .7) impact = position()
      if (t === 1.5) assert.ok(position().y < .27, 'Chute au sol')
      if (t === 3.54) assert.ok(position().y > .89 && position().y < 1.24, 'Appui sur un genou')
    }
    // A client first seeing the hit mid-fall must reproduce the same pose.
    hit(.7)
    assert.ok(position().distanceTo(impact) < 1e-8)
    hit(4.2)
    assert.ok(Math.abs(floorGap(model)) < 1e-6 && position().y > 1.49)
  }
}
