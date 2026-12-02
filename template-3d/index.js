async function main() {
  // 1. setup: canvas + gl + the 3D shaders
  const { gl } = setupWebGL()
  // lightOff(gl)
  addLight(gl, [0, 10, 10], WHITE)
  addLight(gl, [-4, 1, 3], MAGENTA)

  // 2. shapes onto the gpu ONCE: all fit in -1..1 around 0, 0, 0 (scale = radius / half the size)
  const box = makeShape(gl, cube())
  const ball = makeShape(gl, sphere(30))
  const tube = makeShape(gl, cylinder(30))
  const pointy = makeShape(gl, cone(30))
  const fadeSphere = sphere(30)
  fadeSphere.colors = []
  for (let i = 0; i < fadeSphere.vertices.length; i += 3) {
    const t = (fadeSphere.vertices[i + 1] + 1) / 2
    fadeSphere.colors.push(t, 0, 1 - t, 1)
  }
  const fadeBall = makeShape(gl, fadeSphere)
  const rainbowBox = makeShape(gl, {
    ...cube(),
    colors: [
      ...RED, ...BLUE, ...YELLOW, ...PURPLE,
      ...RED, ...BLUE, ...YELLOW, ...PURPLE,
      ...RED, ...BLUE, ...YELLOW, ...PURPLE,
      ...RED, ...BLUE, ...YELLOW, ...PURPLE,
      ...RED, ...BLUE, ...YELLOW, ...PURPLE,
      ...RED, ...BLUE, ...YELLOW, ...PURPLE
    ]
  })
  const gem = makeShape(gl, {
    vertices: [
      0,  1,  0,    1,  0,  0,    0,  0,  1,
      0,  1,  0,    0,  0,  1,   -1,  0,  0,
      0,  1,  0,   -1,  0,  0,    0,  0, -1,
      0,  1,  0,    0,  0, -1,    1,  0,  0,
      0, -1,  0,    0,  0,  1,    1,  0,  0,
      0, -1,  0,   -1,  0,  0,    0,  0,  1,
      0, -1,  0,    0,  0, -1,   -1,  0,  0,
      0, -1,  0,    1,  0,  0,    0,  0, -1
    ],
    normals: [
       1,  1,  1,    1,  1,  1,    1,  1,  1,
      -1,  1,  1,   -1,  1,  1,   -1,  1,  1,
      -1,  1, -1,   -1,  1, -1,   -1,  1, -1,
       1,  1, -1,    1,  1, -1,    1,  1, -1,
       1, -1,  1,    1, -1,  1,    1, -1,  1,
      -1, -1,  1,   -1, -1,  1,   -1, -1,  1,
      -1, -1, -1,   -1, -1, -1,   -1, -1, -1,
       1, -1, -1,    1, -1, -1,    1, -1, -1
    ],
    indices: [
       0,  1,  2,
       3,  4,  5,
       6,  7,  8,
       9, 10, 11,
      12, 13, 14,
      15, 16, 17,
      18, 19, 20,
      21, 22, 23
    ]
  })

  const [sky, blue, pink, red, yellow, orange] = await Promise.all([
    loadTexture(gl, "resources/sky.jpg"),
    loadTexture(gl, "resources/blueflower.jpg"),
    loadTexture(gl, "resources/pinkflower.jpg"),
    loadTexture(gl, "resources/redflower.jpg"),
    loadTexture(gl, "resources/yellowflower.jpg"),
    loadTexture(gl, "resources/orange.jpg")
  ])

  // 3. camera: the keys change these, then draw() again
  //   yaw = which way the camera faces (0 = looking down -z, into the screen), at gets worked out from it
  const cam = { eye: [0, 2, 10], at: [0, 0, 0], yaw: 0, pitch: 0.2, fov: 30, near: 1, far: 30 }

  // 4. background (sky) + depth test (closest thing wins, not last drawn)
  gl.clearColor(0.45, 0.95, 1.0, 1.0)
  gl.enable(gl.DEPTH_TEST)

  const model = new Matrix4()
  let spin = 0

  // 5. draw the whole scene, call again whenever something changes
  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    cam.at = [cam.eye[0] + Math.sin(cam.yaw), cam.eye[1] - cam.pitch, cam.eye[2] - Math.cos(cam.yaw)]
    const vp = viewProjMatrix(gl, cam)

    model.setTranslate(0, -1, -1.5).scale(6, 0.01, 4)
    drawPart(gl, box, vp, model, GREY, 0)

    model.setTranslate(-3, 0, 0).scale(0.6, 0.6, 0.6)
    drawPart(gl, box, vp, model, RED)

    model.setTranslate(-1, 0, 0).scale(0.7, 0.7, 0.7)
    drawPart(gl, fadeBall, vp, model, undefined, 0)

    model.setTranslate(1, 0, 0).scale(0.7, 0.7, 0.7)
    drawPart(gl, ball, vp, model, sky, 100)

    model.setTranslate(3, 0, 0).scale(0.5, 0.8, 0.5)
    drawPart(gl, tube, vp, model, [orange, GREY, GREY])

    model.setTranslate(-3, 0, -3).rotate(spin, 0, 1, 0).scale(0.6, 0.6, 0.6)
    drawPart(gl, box, vp, model, [blue, pink, red, yellow, orange, sky])

    model.setTranslate(-1, 0, -3).rotate(30, 1, 1, 0).scale(0.6, 0.6, 0.6)
    drawPart(gl, box, vp, model, [RED, GREEN, WHITE, YELLOW, BLUE, ORANGE])

    model.setTranslate(1, 0, -3).rotate(30, 1, 1, 0).scale(0.6, 0.6, 0.6)
    drawPart(gl, rainbowBox, vp, model)

    model.setTranslate(3, 0, -3).scale(0.6, 0.9, 0.6)
    drawPart(gl, pointy, vp, model, [pink, YELLOW])

    model.setTranslate(0, 1.6, -1.5).scale(0.4, 0.7, 0.4)
    drawPart(gl, gem, vp, model, CYAN)
  }

  // 6. keys: change the camera, then redraw
  //   w a s d = move (forward = the way the camera faces)   up / down = camera up / down   left / right = turn
  //   = / - = fov   n / m = near   f / g = far
  const STEP = 0.3
  const TURN = 0.05
  const PITCH_STEP = 0.1
  document.onkeydown = (ev) => {
    const key = ev.key.toLowerCase()
    const forward = [Math.sin(cam.yaw), -Math.cos(cam.yaw)]
    const right = [Math.cos(cam.yaw), Math.sin(cam.yaw)]

    if (key == "w") { cam.eye[0] += forward[0] * STEP; cam.eye[2] += forward[1] * STEP }
    if (key == "s") { cam.eye[0] -= forward[0] * STEP; cam.eye[2] -= forward[1] * STEP }
    if (key == "d") { cam.eye[0] += right[0] * STEP; cam.eye[2] += right[1] * STEP }
    if (key == "a") { cam.eye[0] -= right[0] * STEP; cam.eye[2] -= right[1] * STEP }
    if (key == "arrowup") { cam.eye[1] += STEP }
    if (key == "arrowdown") { cam.eye[1] -= STEP }
    if (key == "arrowleft") { cam.yaw -= TURN }
    if (key == "arrowright") { cam.yaw += TURN }
    if (key == "q") { cam.pitch += PITCH_STEP }
    if (key == "e") { cam.pitch -= PITCH_STEP }

    if (key == "=") { cam.fov = Math.min(cam.fov + 1, 170) }
    if (key == "-") { cam.fov = Math.max(cam.fov - 1, 1) }
    if (key == "n") { cam.near = Math.max(cam.near - 0.5, 0.1) }
    if (key == "m") { cam.near += 0.5 }
    if (key == "f") { cam.far = Math.max(cam.far - 2, cam.near + 0.1) }
    if (key == "g") { cam.far += 2 }

    if (key.startsWith("arrow")) { ev.preventDefault() }
  }

  function tick() {
    spin = (spin + 0.1) % 360
    draw()
    requestAnimationFrame(tick)
  }
  tick()
}
