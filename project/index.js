const X = 0
const Y = 1
const Z = 2

async function main() {
  const { gl } = setupWebGL()
  const bulbLight = addLight(gl, [0, 10.9, 0], [0.7, 0.7, 0.7])
  addLight(gl, [-10.5, -13.5, -10.5], RED, 0.15)
  addLight(gl, [-14.2, -6, -10.5], GREEN, 0.1)
  addLight(gl, [-10.5, -7, -14.2], BLUE, 0.1)
  

  let room = cube()
  room.normals = room.normals.map((n) => -n)
  room = makeShape(gl, room)
  const box = makeShape(gl, cube())
  const tube = makeShape(gl, cylinder(30))  
  const ball = makeShape(gl, sphere(30))
  let bulb = sphere(30)
  bulb.normals = bulb.normals.map((n) => -n)
  bulb = makeShape(gl, bulb)
  const fadeSphere = sphere(30)
  fadeSphere.colors = []
  for (let i = 0; i < fadeSphere.vertices.length; i += 3) {
    const t = (fadeSphere.vertices[i + 1] + 1) / 2
    fadeSphere.colors.push(t, 1 - t, 0.5, 1)
  }
  const fadeBall = makeShape(gl, fadeSphere)
  const stripeSphere = sphere(30)
  stripeSphere.colors = []
  for (let i = 0; i <= 30; i++) {
    const color = Math.floor(i / 5) % 2 == 0 ? WHITE : PURPLE
    for (let j = 0; j <= 30; j++) {
      stripeSphere.colors.push(...color)
    }
  }
  const stripeBall = makeShape(gl, stripeSphere)
  const tree = makeShape(gl, cone(30))
  const treeLight = makeShape(gl, cone(6))

  const [sky, blue, redO, blueO, mona] = await Promise.all([
    loadTexture(gl, "resources/sky.jpg"),
    loadTexture(gl, "resources/blueflower.jpg"),
    loadTexture(gl, "resources/red-ornament.png"),
    loadTexture(gl, "resources/blue-ornament.png"),
    loadTexture(gl, "resources/mona-lisa.jpg")
  ])

  const cam = { eye: [13, 11, 13], at: [0, 0, 0], yaw: -0.785, fov: 60, near: 0.1, far: 50, pitch: 1.38 }

  gl.clearColor(0.45, 0.95, 1.0, 1.0)
  gl.enable(gl.DEPTH_TEST)

  const model = new Matrix4()

  // balls
  const redBall = new Ball(1, -2, 0)
  const skyBall = new Ball(-4, -4, 3)
  const gradBall = new Ball(3, 4, 5)
  const redOrnament = new Ball(-12.15, -8, -11.5)
  redOrnament.vel = [0.04, 0, 0.07]
  const blueOrnament = new Ball(-11.75, -5, -13)
  let ornamentsFallen = false
  const bulbBall = new Ball(0, 10.9, 0)
  let bulbFallen = false
  const balls = [redBall, skyBall, gradBall]
  const foundText = document.getElementById("found")
  const prizeBall = new Ball(14.3, 0, 0)
  let targetHit = false
  const monaBall = new Ball(0, -2.5, -14.4)
  let paintingHit = false
  const cuckooBall = new Ball(0, -6.8, 12.3)
  let clockHit = false
  let clockTime = 0
  const moonBall = new Ball(-14.3, -4, 3)
  let windowHit = false

  const magnet = [-0.45, -7.3, 0]

  const lowerArmColliders = [
    { type: "sphere", along: 0.5, pos: [0, 0, 0], radius: 0.4, object: "crane", hit: false },
    { type: "sphere", along: 1.5, pos: [0, 0, 0], radius: 0.4, object: "crane", hit: false },
    { type: "sphere", along: 2.5, pos: [0, 0, 0], radius: 0.4, object: "crane", hit: false },
    { type: "sphere", along: 3.5, pos: [0, 0, 0], radius: 0.4, object: "crane", hit: false }
  ]

  const upperArmColliders = [
    { type: "sphere", along: 0.2, pos: [0, 0, 0], radius: 0.35, object: "crane", hit: false },
    { type: "sphere", along: 1.0, pos: [0, 0, 0], radius: 0.3, object: "crane", hit: false },
    { type: "sphere", along: 1.8, pos: [0, 0, 0], radius: 0.3, object: "crane", hit: false },
    { type: "sphere", along: 2.6, pos: [0, 0, 0], radius: 0.3, object: "crane", hit: false },
    { type: "sphere", along: 2.9, pos: [0, 0, 0], radius: 0.34, object: "crane", hit: false }
  ]

  const treeColiders = [
    { type: "sphere", pos: [-13, -13.5, -13], radius: 0.8, object: "tree", hit: false },
    { type: "sphere", pos: [-13, -11, -13], radius: 1.8, object: "tree", hit: false },
    { type: "sphere", pos: [-13, -8.5, -13], radius: 1.4, object: "tree", hit: false },
    { type: "sphere", pos: [-13, -6, -13], radius: 1.0, object: "tree", hit: false },
    { type: "sphere", pos: [-13, -3.5, -13], radius: 0.6, object: "tree", hit: false },
    { type: "sphere", pos: [-13, -1.5, -13], radius: 0.3, object: "tree", hit: false }
  ]

  const fixtureColliders = [
    { type: "sphere", pos: [0, 14.9, 0], radius: 0.8, object: "fixture", hit: false },
    { type: "sphere", pos: [0, 13.4, 0], radius: 0.2, object: "fixture", hit: false },
    { type: "sphere", pos: [0, 11.7, 0], radius: 0.4, object: "fixture", hit: false }
  ]

  const bulbCollider = { type: "sphere", pos: [0, 10.9, 0], radius: 0.5, object: "bulb", hit: false }

  const ceilingColliders = []
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    ceilingColliders.push({ type: "sphere", pos: [2.5 * Math.cos(angle), 15, 2.5 * Math.sin(angle)], radius: 1, object: "bulb", hit: false })
  }

  const targetCollider = { type: "sphere", pos: [15, 0, 0], radius: 2, object: "target", hit: false }

  const paintingCollider = { type: "sphere", pos: [0, 0, -15], radius: 2, object: "painting", hit: false }

  const clockColliders = [
    { type: "sphere", pos: [0, -14, 13.9], radius: 0.8, object: "clock", hit: false },
    { type: "sphere", pos: [0, -12.3, 13.9], radius: 0.8, object: "clock", hit: false },
    { type: "sphere", pos: [0, -10.6, 13.9], radius: 0.8, object: "clock", hit: false },
    { type: "sphere", pos: [0, -7.8, 13.9], radius: 1, object: "clock", hit: false }
  ]

  const windowCollider = { type: "sphere", pos: [-15, -4, 3], radius: 2.5, object: "window", hit: false }

  // EXPLAIN #3 - the collider list
  // - the 6 planes are the room walls
  // - everything else is built from invisible spheres: tree, light, target, painting, clock, window
  // - each one has an object name and a hit flag
  // - some are just bumpers (tree, fixture), some are triggers for secrets
  const colliders = [
    { type: "plane", axis: Y, value: -15, stay: "above", object: "floor", hit: false },
    { type: "plane", axis: Y, value: 15, stay: "below", object: "ceiling", hit: false },
    { type: "plane", axis: X, value: -15, stay: "above", object: "leftWall", hit: false },
    { type: "plane", axis: X, value: 15, stay: "below", object: "rightWall", hit: false },
    { type: "plane", axis: Z, value: -15, stay: "above", object: "backWall", hit: false },
    { type: "plane", axis: Z, value: 15, stay: "below", object: "frontWall", hit: false },
    { type: "sphere", pos: [0, -15, 0], radius: 1.5, object: "crane", hit: false },
    ...lowerArmColliders,
    ...upperArmColliders,
    ...treeColiders,
    ...fixtureColliders,
    bulbCollider,
    ...ceilingColliders,
    targetCollider,
    paintingCollider,
    ...clockColliders,
    windowCollider
  ]

  // EXPLAIN #4 - the crane can hit balls
  // - the arm is a chain of spheres placed along each arm piece
  // - uses the SAME translate/rotate chain as drawing the arm, so they follow it
  // - elements[12..14] of the matrix = where that point ended up in the world
  // - the magnet position comes from the same chain, at the tip
  function updateCraneColliders() {
    const m = new Matrix4()
    for (const s of lowerArmColliders) {
      m.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, s.along, 0)
      s.pos = [m.elements[12], m.elements[13], m.elements[14]]
    }
    for (const s of upperArmColliders) {
      m.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 4, 0).rotate(elbowAngle, 0, 0, 1).translate(0, s.along, 0)
      s.pos = [m.elements[12], m.elements[13], m.elements[14]]
    }
    m.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 4, 0).rotate(elbowAngle, 0, 0, 1).translate(0, 3.74, 0)
    magnet[X] = m.elements[12]
    magnet[Y] = m.elements[13]
    magnet[Z] = m.elements[14]
  }

  const treeLights = []
  const lightColors = [RED, GREEN, BLUE]
  for (let i = 0; i < 30; i++) {
    const y = -11.5 + i * 0.33
    const r = -y / 6 + 0.05
    const angle = i * 2.4
    treeLights.push({
      pos: [-13 + r * Math.cos(angle), y, -13 + r * Math.sin(angle)],
      color: lightColors[i % 3]
    })
  }

  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    cam.at = [cam.eye[0] + Math.sin(cam.yaw), cam.eye[1] - cam.pitch, cam.eye[2] - Math.cos(cam.yaw)]
    const vp = viewProjMatrix(gl, cam)

    model.setTranslate(0, 0, 0).scale(15, 15, 15)
    drawPart(gl, room, vp, model, [WHITE, WHITE, WHITE, WHITE, GREY, WHITE], 0)


    model.setTranslate(0, -14.9, 0).scale(1.5, 0.1, 1.5)
    drawPart(gl, tube, vp, model, BLACK)

    const boltLocations = [
      [1.27, 0], [0.9, 0.9], [0, 1.27], [-0.9, 0.9],
      [-1.27, 0], [-0.9, -0.9], [0, -1.27], [0.9, -0.9]
    ]
    for (const [x, z] of boltLocations) {
      model.setTranslate(x, -14.8, z).scale(0.1, 0.06, 0.1)
      drawPart(gl, tube, vp, model, GREY)
    }

    model.setTranslate(0, -14.9, 0).scale(1.0, 0.5, 1.0).rotate(baseAngle, 0, 1, 0)
    drawPart(gl, tube, vp, model, BLUE)

    model.setTranslate(0, -14.3, 0).scale(0.6, 0.2, 0.6).rotate(baseAngle, 0, 1, 0)
    drawPart(gl, box, vp, model, BLACK)

    model.setTranslate(0, -14, 0).scale(0.5, 0.5, 0.5).rotate(baseAngle, 0, 1, 0).rotate(90, 1, 0, 0).rotate(tiltAngle, 0, 1, 0)
    drawPart(gl, tube, vp, model, GREY)

    // EXPLAIN #8 - the crane hierarchy
    // - each piece starts with its parent's transforms, then adds its own
    // - base rotate -> lower arm tilt -> move up 4 -> elbow rotate -> upper arm
    // - so turning the base moves everything above it
    // - painting and clock hands use the same trick: move to a pivot, rotate, move back
    model.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 2, 0.25).scale(0.3, 2, 0.1)
    drawPart(gl, box, vp, model, BLUE)

    model.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 2, -0.25).scale(0.3, 2, 0.1)
    drawPart(gl, box, vp, model, BLUE)

    model.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 4, 0).rotate(90, 1, 0, 0).scale(0.3, 0.5, 0.3)
    drawPart(gl, tube, vp, model, GREY)

    model.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 4, 0).rotate(elbowAngle, 0, 0, 1).translate(0, 1.5, 0).scale(0.25, 1.5, 0.15)
    drawPart(gl, box, vp, model, BLUE)

    model.setTranslate(0, -14, 0).rotate(baseAngle, 0, 1, 0).rotate(tiltAngle, 0, 0, 1).translate(0, 4, 0).rotate(elbowAngle, 0, 0, 1).translate(0, 3.12, 0).scale(0.5, 0.12, 0.5)
    drawPart(gl, tube, vp, model, YELLOW)

    model.setTranslate(redBall.pos[X], redBall.pos[Y], redBall.pos[Z]).rotate(redBall.rollX, 1, 0, 0).rotate(redBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, RED, 100)

    model.setTranslate(skyBall.pos[X], skyBall.pos[Y], skyBall.pos[Z]).rotate(skyBall.rollX, 1, 0, 0).rotate(skyBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, sky, 0)

    model.setTranslate(gradBall.pos[X], gradBall.pos[Y], gradBall.pos[Z]).rotate(gradBall.rollX, 1, 0, 0).rotate(gradBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, fadeBall, vp, model, 100)

    const ringColor = targetHit ? GREEN : RED

    model.setTranslate(14.95, 0, 0).rotate(90, 0, 0, 1).scale(2, 0.05, 2)
    drawPart(gl, tube, vp, model, ringColor)

    model.setTranslate(14.9, 0, 0).rotate(90, 0, 0, 1).scale(1.5, 0.05, 1.5)
    drawPart(gl, tube, vp, model, WHITE)

    model.setTranslate(14.85, 0, 0).rotate(90, 0, 0, 1).scale(1, 0.05, 1)
    drawPart(gl, tube, vp, model, ringColor)

    model.setTranslate(14.8, 0, 0).rotate(90, 0, 0, 1).scale(0.5, 0.05, 0.5)
    drawPart(gl, tube, vp, model, WHITE)

    const tilt = paintingHit ? 20 : 0

    model.setTranslate(0, 2.05, -14.95).rotate(tilt, 0, 0, 1).translate(0, -2.05, 0).scale(1.45, 2.05, 0.05)
    drawPart(gl, box, vp, model, BLACK)

    model.setTranslate(0, 2.05, -14.9).rotate(tilt, 0, 0, 1).translate(0, -2.05, 0).scale(1.2, 1.8, 0.05)
    drawPart(gl, box, vp, model, mona, 0)

    if (paintingHit) {
      model.setTranslate(monaBall.pos[X], monaBall.pos[Y], monaBall.pos[Z]).rotate(monaBall.rollX, 1, 0, 0).rotate(monaBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
      drawPart(gl, ball, vp, model, mona, 0)
    }

    const WOOD = [0.4, 0.22, 0.1, 1]

    model.setTranslate(0, -12, 13.9).scale(1, 3, 0.6)
    drawPart(gl, box, vp, model, WOOD)

    model.setTranslate(0, -7.8, 13.9).scale(1.2, 1.2, 0.7)
    drawPart(gl, box, vp, model, WOOD)

    model.setTranslate(0, -7.8, 13.17).rotate(90, 1, 0, 0).scale(0.9, 0.03, 0.9)
    drawPart(gl, tube, vp, model, WHITE)

    model.setTranslate(0, -7.8, 13.12).rotate(clockTime * 2, 0, 0, 1).translate(0, 0.35, 0).scale(0.04, 0.35, 0.02)
    drawPart(gl, box, vp, model, BLACK)

    model.setTranslate(0, -7.8, 13.1).rotate(clockTime / 6, 0, 0, 1).translate(0, 0.22, 0).scale(0.06, 0.22, 0.02)
    drawPart(gl, box, vp, model, BLACK)

    const swing = 15 * Math.sin(clockTime * 0.05)

    model.setTranslate(0, -9.3, 13.25).rotate(swing, 0, 0, 1).translate(0, -1.5, 0).scale(0.04, 1.5, 0.02)
    drawPart(gl, box, vp, model, GREY)

    model.setTranslate(0, -9.3, 13.25).rotate(swing, 0, 0, 1).translate(0, -3, 0).rotate(90, 1, 0, 0).scale(0.3, 0.03, 0.3)
    drawPart(gl, tube, vp, model, YELLOW, 100)

    model.setTranslate(-14.95, -4, 3).scale(0.05, 2.2, 2.7)
    drawPart(gl, box, vp, model, WHITE)

    model.setTranslate(-14.9, -4, 3).scale(0.05, 2, 2.5)
    drawPart(gl, box, vp, model, windowHit ? [0.05, 0.05, 0.2, 1] : sky, 0)

    model.setTranslate(-14.8, -4, 3).scale(0.05, 2, 0.08)
    drawPart(gl, box, vp, model, WHITE)

    model.setTranslate(-14.8, -4, 3).scale(0.05, 0.08, 2.5)
    drawPart(gl, box, vp, model, WHITE)

    if (windowHit) {
      model.setTranslate(moonBall.pos[X], moonBall.pos[Y], moonBall.pos[Z]).rotate(moonBall.rollX, 1, 0, 0).rotate(moonBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
      drawPart(gl, ball, vp, model, [0.85, 0.85, 0.8, 1], 0)
    }

    if (clockHit) {
      model.setTranslate(cuckooBall.pos[X], cuckooBall.pos[Y], cuckooBall.pos[Z]).rotate(cuckooBall.rollX, 1, 0, 0).rotate(cuckooBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
      drawPart(gl, ball, vp, model, YELLOW, 100)
    }

    if (targetHit) {
      model.setTranslate(prizeBall.pos[X], prizeBall.pos[Y], prizeBall.pos[Z]).rotate(prizeBall.rollX, 1, 0, 0).rotate(prizeBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
      drawPart(gl, stripeBall, vp, model, 100)
    }

    model.setTranslate(-13, -6, -13).scale(2, 6, 2)
    drawPart(gl, tree, vp, model, [0.05, 0.35, 0.12, 1])

    model.setTranslate(-13, -15, -13).scale(0.8, 3, 0.8)
    drawPart(gl, tube, vp, model, [0.55, 0.3, 0.1, 1])

    model.setTranslate(redOrnament.pos[X], redOrnament.pos[Y], redOrnament.pos[Z]).rotate(redOrnament.rollX, 1, 0, 0).rotate(redOrnament.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, redO, 100)

    model.setTranslate(blueOrnament.pos[X], blueOrnament.pos[Y], blueOrnament.pos[Z]).rotate(blueOrnament.rollX, 1, 0, 0).rotate(blueOrnament.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, blueO, 100)

    for (const light of treeLights) {
      model.setTranslate(light.pos[X], light.pos[Y], light.pos[Z]).scale(0.15, 0.15, 0.15)
      drawPart(gl, treeLight, vp, model, light.color)
    }

    model.setTranslate(0, 14.9, 0).scale(0.8, 0.1, 0.8)
    drawPart(gl, tube, vp, model, GREY)

    model.setTranslate(0, 13.4, 0).scale(0.06, 1.4, 0.06)
    drawPart(gl, tube, vp, model, BLACK)

    model.setTranslate(0, 11.7, 0).scale(0.35, 0.3, 0.35)
    drawPart(gl, tube, vp, model, GREY)

    model.setTranslate(bulbBall.pos[X], bulbBall.pos[Y], bulbBall.pos[Z]).rotate(bulbBall.rollX, 1, 0, 0).rotate(bulbBall.rollZ, 0, 0, 1).scale(0.5, 0.5, 0.5)
    drawPart(gl, bulb, vp, model, YELLOW, 0)
  }


  let baseAngle = 0
  const ANGLE_STEP = 2

  let tiltAngle = -25
  const TILT_STEP = 1

  let elbowAngle = 60
  const ELBOW_STEP = 1

  const CAM_STEP = 0.3
  const PITCH_STEP = 0.1
  const TURN = 0.05

  document.onkeydown = (ev) => {
    const key = ev.key.toLowerCase()
    const forward = [Math.sin(cam.yaw), -Math.cos(cam.yaw)]
    const right = [Math.cos(cam.yaw), Math.sin(cam.yaw)]

    if (key == "z") { baseAngle += ANGLE_STEP }
    if (key == "x") { baseAngle -= ANGLE_STEP }

    if (key == "c") { tiltAngle += TILT_STEP }
    if (key == "v") { tiltAngle -= TILT_STEP }
    tiltAngle = Math.max(-60, Math.min(60, tiltAngle))

    if (key == "b") { elbowAngle += ELBOW_STEP }
    if (key == "n") { elbowAngle -= ELBOW_STEP }
    elbowAngle = Math.max(-90, Math.min(90, elbowAngle))

    if (key == "w") { cam.eye[0] += forward[0] * CAM_STEP; cam.eye[2] += forward[1] * CAM_STEP }
    if (key == "s") { cam.eye[0] -= forward[0] * CAM_STEP; cam.eye[2] -= forward[1] * CAM_STEP }
    if (key == "d") { cam.eye[0] += right[0] * CAM_STEP; cam.eye[2] += right[1] * CAM_STEP }
    if (key == "a") { cam.eye[0] -= right[0] * CAM_STEP; cam.eye[2] -= right[1] * CAM_STEP }
    if (key == "arrowup") { cam.eye[1] += CAM_STEP }
    if (key == "arrowdown") { cam.eye[1] -= CAM_STEP }
    if (key == "arrowleft") { cam.yaw -= TURN }
    if (key == "arrowright") { cam.yaw += TURN }
    if (key == "q") { cam.pitch += PITCH_STEP }
    if (key == "e") { cam.pitch -= PITCH_STEP }

    if (key == "=") { cam.fov = Math.min(cam.fov + 1, 170) }
    if (key == "-") { cam.fov = Math.max(cam.fov - 1, 1) }
    if (key == "[") { cam.near = Math.max(cam.near - 0.5, 0.1) }
    if (key == "]") { cam.near += 0.5 }
    if (key == "f") { cam.far = Math.max(cam.far - 2, cam.near + 0.1) }
    if (key == "g") { cam.far += 2 }

    // EXPLAIN #5 - grab and throw (space)
    // - not holding anything: grab the closest ball within 10 units of the magnet
    // - holding a ball: let go and throw it the way the upper arm points
    // - direction = magnet minus back of the arm, divided by its length (just the direction)
    // - times SPEED (0.7), just enough to reach the roof straight up
    if (key == " ") {
      const heldBall = balls.find((b) => b.held)
      if (heldBall) {
        heldBall.held = false

        // aim along the upper arm: from its back end to the magnet
        const back = upperArmColliders[upperArmColliders.length - 1].pos
        const dir = [magnet[X] - back[X], magnet[Y] - back[Y], magnet[Z] - back[Z]]
        const len = Math.hypot(dir[X], dir[Y], dir[Z]) 

        // normalize the direction, then scale it to the throw speed
        const SPEED = 0.7
        for (let a = 0; a < 3; a++) {
          heldBall.vel[a] = dir[a] / len * SPEED
        }
      } else {
        // grab: pick the closest ball within 10 units of the magnet
        let nearest = null
        let nearestDist = 10
        for (const b of balls) {
          const d = Math.hypot(b.pos[X] - magnet[X], b.pos[Y] - magnet[Y], b.pos[Z] - magnet[Z])
          if (d < nearestDist) {
            nearest = b
            nearestDist = d
          }
        }
        if (nearest) { nearest.held = true }
      }
      ev.preventDefault()
    }

    if (key.startsWith("arrow")) { ev.preventDefault() }
  }

  function tick() {
    updateCraneColliders()
    simulateFrame(balls, colliders, magnet)
    // EXPLAIN #6 - secrets
    // - each secret checks if its collider got hit (c.hit from #2)
    // - if so: push its hidden ball into balls, so physics takes over
    // - a flag (like targetHit) makes it only happen once
    // - each also changes something: target goes green, painting tilts, clock spins, window goes night
    // - balls found = balls.length - 3 (the 3 we started with)
    if (!ornamentsFallen) {
      for (const c of colliders) {
        if (c.object == "tree" && c.hit) {
          balls.push(redOrnament, blueOrnament)
          ornamentsFallen = true
          break
        }
      }
    }
    // EXPLAIN #7 - the light bulb
    // - the white light sits inside the bulb, bulb normals are flipped so it looks lit
    // - hit the bulb or the roof around it and it drops as a ball
    // - light.position = bulbBall.pos is the same array, so the light follows the ball
    // - light gets dimmer + ambient drops = room goes dark
    if (!bulbFallen && (bulbCollider.hit || ceilingColliders.some((c) => c.hit))) {
      colliders.splice(colliders.indexOf(bulbCollider), 1)
      for (const c of ceilingColliders) {
        colliders.splice(colliders.indexOf(c), 1)
      }
      balls.push(bulbBall)
      bulbLight.position = bulbBall.pos
      bulbLight.color = [0.2, 0.2, 0.15]
      setAmbient(gl, 0.1)
      bulbFallen = true
    }
    clockTime += clockHit ? 10 : 1
    if (!clockHit && clockColliders.some((c) => c.hit)) {
      cuckooBall.vel = [0, 0.15, -0.25]
      balls.push(cuckooBall)
      clockHit = true
    }
    if (!windowHit && windowCollider.hit) {
      colliders.splice(colliders.indexOf(windowCollider), 1)
      moonBall.vel = [0.25, 0.1, 0]
      balls.push(moonBall)
      windowHit = true
    }
    if (!paintingHit && paintingCollider.hit) {
      colliders.splice(colliders.indexOf(paintingCollider), 1)
      monaBall.vel = [0, 0.1, 0.15]
      balls.push(monaBall)
      paintingHit = true
    }
    if (!targetHit && targetCollider.hit) {
      colliders.splice(colliders.indexOf(targetCollider), 1)
      prizeBall.vel = [-0.3, 0.2, 0]
      balls.push(prizeBall)
      targetHit = true
    }
    foundText.textContent = balls.length - 3
    draw()
    requestAnimationFrame(tick)
  }
  tick()
}

class Ball {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  constructor(x, y, z) {
    this.pos = [x, y, z]
    this.vel = [0, 0, 0]
    this.held = false
    this.rollX = 0
    this.rollZ = 0
  }
}

// EXPLAIN #1 - how balls move every tick
// - every ball has a pos and a vel (just [x, y, z] arrays)
// - each frame: check collisions, add gravity (vel y -= 0.01), then pos += vel
// - on the floor, friction slows x/z by 2% so balls stop rolling eventually
// - rolling: spin angle = distance moved / radius, turned into degrees
/**
 * @param {[Ball]} balls
 * @param {{axis: number, value: number, stay: "above" | "below"}[]} colliders
 * @param {number[]} magnet
 */
function simulateFrame(balls, colliders, magnet) {
  for (const ball of balls) {
    if (ball.held) {
    for (let a = 0; a < 3; a++) {
      ball.pos[a] += (magnet[a] - ball.pos[a]) * 0.05
    }
    continue
  }

    checkCollisions(ball, colliders)
    
    // gravity
    ball.vel[Y] -= 0.01

    // friction
    if (ball.pos[Y] <= -14.5) {
      ball.vel[X] *= 0.98
      ball.vel[Z] *= 0.98
      ball.rollZ -= ball.vel[X] / 0.5 * 180 / Math.PI
      ball.rollX += ball.vel[Z] / 0.5 * 180 / Math.PI
    }

    // apply velocity
    ball.pos[X] += ball.vel[X]
    ball.pos[Y] += ball.vel[Y]
    ball.pos[Z] += ball.vel[Z]
  }
}

 /**
   * @param {Ball} ball
   * @param {Object[]} colliders
   */
// EXPLAIN #2 - collisions
// - two kinds of colliders: planes (walls/floor/ceiling) and spheres (everything else)
// - plane: if the ball's edge passed it, push it back and flip that speed (keep 80%)
// - sphere: if centres are closer than both radii, push the ball out along the line between them
// - bounce = flip the part of the velocity going into the sphere
// - any hit sets c.hit = true, that's what triggers the secrets later
function checkCollisions(ball, colliders) {
  for (const c of colliders) {
    if (c.type == "plane") {
      // 0.5 = ball radius
      const a = c.axis
      // went through the plane? put it back, bounce, lose a bit of speed
      if (c.stay == "above" && ball.pos[a] - 0.5 <= c.value) {
        ball.pos[a] = c.value + 0.5
        ball.vel[a] *= -0.8
        c.hit = true
      }
      // same but from the other side
      if (c.stay == "below" && ball.pos[a] + 0.5 >= c.value) {
        ball.pos[a] = c.value - 0.5
        ball.vel[a] *= -0.8
        c.hit = true
      }
    }

    if (c.type == "sphere") {
      // check if touch
      const d = [ball.pos[X] - c.pos[X], ball.pos[Y] - c.pos[Y], ball.pos[Z] - c.pos[Z]] 
      const dist = Math.hypot(d[X], d[Y], d[Z]) 
      const minDist = 0.5 + c.radius

      if (dist < minDist && dist > 0) {
        c.hit = true

        // snap ball outside sphere
        const n = [d[X] / dist, d[Y] / dist, d[Z] / dist]

        for (let a = 0; a < 3; a++) {
          ball.pos[a] = c.pos[a] + n[a] * minDist
        }

        // bounce off
        // negative = moving into it
        const vDotN = ball.vel[X] * n[X] + ball.vel[Y] * n[Y] + ball.vel[Z] * n[Z]
        if (vDotN < 0) {
          for (let a = 0; a < 3; a++) {
            ball.vel[a] -= 1.8 * vDotN * n[a]
          }
          c.hit = true
        }
      }
    }
  }
}