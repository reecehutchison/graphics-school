const X = 0
const Y = 1
const Z = 2

async function main() {
  const { gl } = setupWebGL()
  addLight(gl, [0, 10, 10], WHITE)

  let room = cube()
  room.normals = room.normals.map((n) => -n)
  room = makeShape(gl, room)
  const box = makeShape(gl, cube())
  const tube = makeShape(gl, cylinder(30))
  const ball = makeShape(gl, sphere(30))

  // const [sky, blue, pink, red, yellow, orange] = await Promise.all([
  //   loadTexture(gl, "resources/sky.jpg"),
  //   loadTexture(gl, "resources/blueflower.jpg")
  // ])

  const cam = { eye: [13, 11, 13], at: [0, 0, 0], yaw: -0.785, fov: 60, near: 0.1, far: 50, pitch: 1.38 }

  gl.clearColor(0.45, 0.95, 1.0, 1.0)
  gl.enable(gl.DEPTH_TEST)

  const model = new Matrix4()

  const redBall = new Ball(-5, -8, 5)
  redBall.vel[X] = 0.2
  redBall.vel[Z] = 0.15

  const colliders = [
    { axis: Y, value: -15, stay: "above" },
    { axis: Y, value: 15, stay: "below" },
    { axis: X, value: -15, stay: "above" },
    { axis: X, value: 15, stay: "below" },
    { axis: Z, value: -15, stay: "above" },
    { axis: Z, value: 15, stay: "below" }
  ]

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

    if (key.startsWith("arrow")) { ev.preventDefault() }
  }

  function tick() {
    simulateFrame([redBall], colliders)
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
  }
}

/**
 * @param {[Ball]} balls
 * @param {{axis: number, value: number, stay: "above" | "below"}[]} colliders
 */
function simulateFrame(balls, colliders) {
  for (const ball of balls) {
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
   * @param {{axis: number, value: number, stay: "above" | "below"}[]} colliders
   */
function checkCollisions(ball, colliders) {
  for (const c of colliders) {
    const a = c.axis
    if (c.stay == "above" && ball.pos[a] - 0.5 <= c.value) {
      ball.pos[a] = c.value + 0.5
      ball.vel[a] *= -0.8
    }
    if (c.stay == "below" && ball.pos[a] + 0.5 >= c.value) {
      ball.pos[a] = c.value - 0.5
      ball.vel[a] *= -0.8
    }
  }
}