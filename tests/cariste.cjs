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
}
