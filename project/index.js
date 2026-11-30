const X = 0
const Y = 1
const Z = 2

async function main() {
  const { gl } = setupWebGL()
  addLight(gl, [0, 10, 10], [0.7, 0.7, 0.7])
  addLight(gl, [-10.5, -13.5, -10.5], RED, 0.15)
  addLight(gl, [-14.2, -6, -10.5], GREEN, 0.1)
  addLight(gl, [-10.5, -7, -14.2], BLUE, 0.1)
  

  let room = cube()
  room.normals = room.normals.map((n) => -n)
  room = makeShape(gl, room)
  const box = makeShape(gl, cube())
  const tube = makeShape(gl, cylinder(30))
  const ball = makeShape(gl, sphere(30))
  const fadeSphere = sphere(30)
  fadeSphere.colors = []
  for (let i = 0; i < fadeSphere.vertices.length; i += 3) {
    const t = (fadeSphere.vertices[i + 1] + 1) / 2
    fadeSphere.colors.push(t, 1 - t, 0.5, 1)
  }
  const fadeBall = makeShape(gl, fadeSphere)
  const tree = makeShape(gl, cone(30))
  const treeLight = makeShape(gl, cone(6))

  const [sky, blue, redO, blueO] = await Promise.all([
    loadTexture(gl, "resources/sky.jpg"),
    loadTexture(gl, "resources/blueflower.jpg"),
    loadTexture(gl, "resources/red-ornament.png"),
    loadTexture(gl, "resources/blue-ornament.png")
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
  const balls = [redBall, skyBall, gradBall]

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
    ...treeColiders
  ]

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

    model.setTranslate(redBall.pos[X], redBall.pos[Y], redBall.pos[Z]).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, RED, 100)

    model.setTranslate(skyBall.pos[X], skyBall.pos[Y], skyBall.pos[Z]).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, sky, 0)

    model.setTranslate(gradBall.pos[X], gradBall.pos[Y], gradBall.pos[Z]).scale(0.5, 0.5, 0.5)
    drawPart(gl, fadeBall, vp, model, 100)

    model.setTranslate(-13, -6, -13).scale(2, 6, 2)
    drawPart(gl, tree, vp, model, [0.05, 0.35, 0.12, 1])

    model.setTranslate(-13, -15, -13).scale(0.8, 3, 0.8)
    drawPart(gl, tube, vp, model, [0.55, 0.3, 0.1, 1])

    model.setTranslate(redOrnament.pos[X], redOrnament.pos[Y], redOrnament.pos[Z]).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, redO, 100)

    model.setTranslate(blueOrnament.pos[X], blueOrnament.pos[Y], blueOrnament.pos[Z]).scale(0.5, 0.5, 0.5)
    drawPart(gl, ball, vp, model, blueO, 100)

    for (const light of treeLights) {
      model.setTranslate(light.pos[X], light.pos[Y], light.pos[Z]).scale(0.15, 0.15, 0.15)
      drawPart(gl, treeLight, vp, model, light.color)
    }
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

    if (key == " ") {
      const heldBall = balls.find((b) => b.held)
      if (heldBall) {
        heldBall.held = false

        const back = upperArmColliders[upperArmColliders.length - 1].pos
        const dir = [magnet[X] - back[X], magnet[Y] - back[Y], magnet[Z] - back[Z]]
        const len = Math.hypot(dir[X], dir[Y], dir[Z])

        const SPEED = 1.0
        for (let a = 0; a < 3; a++) {
          heldBall.vel[a] = dir[a] / len * SPEED
        }
      } else {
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
    if (!ornamentsFallen) {
      for (const c of colliders) {
        if (c.object == "tree" && c.hit) {
          balls.push(redOrnament, blueOrnament)
          ornamentsFallen = true
          break
        }
      }
    }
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
  }
}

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
function checkCollisions(ball, colliders) {
  for (const c of colliders) {
    if (c.type == "plane") {
      const a = c.axis
      if (c.stay == "above" && ball.pos[a] - 0.5 <= c.value) {
        ball.pos[a] = c.value + 0.5
        ball.vel[a] *= -0.8
        c.hit = true
      }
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