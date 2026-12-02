async function main() {
  const { gl } = setupWebGL()
  addLight(gl, [0, 10, 10], WHITE)

  const box = makeShape(gl, cube())
  const pyra = makeShape(gl, {
    ...pyramid(),
    colors: [
      ...BLUE, ...BLUE, ...RED, 
      ...BLUE, ...BLUE, ...RED, 
      ...BLUE, ...BLUE, ...RED, 
      ...BLUE, ...BLUE, ...RED, 
      ...BLUE, ...BLUE, ...BLUE, ...BLUE
    ]
  })
  
  const halfPyra = makeShape(gl, {
    vertices: [
      1, 0, 1,    1, 0, -1,   -1, 0, 1,
      -1, 0, -1,     1, 0, -1,   -1, 0, 1,
      0.5, 0.5, 0.5,    0.5, 0.5, -0.5,   -0.5, 0.5, 0.5,
      -0.5, 0.5, -0.5,     0.5, 0.5, -0.5,   -0.5, 0.5, 0.5,
      1, 0, 1,    -1, 0, 1,    0, 0.5, 0.5,
      -1, 0, 1,  -0.5, 0.5, 0.5,   0, 0.5, 0.5, 
      1, 0, 1,  0.5, 0.5, 0.5,   0, 0.5, 0.5, 
      -1, 0, -1,    -1, 0, 1,    -0.5, 0.5, 0,
      -0.5, 0.5, 0, -1, 0, 1,   -0.5, 0.5, 0.5,
      -1, 0, -1,  -0.5, 0.5, 0, -0.5, 0.5, -0.5,
      1, 0, -1,    -1, 0, -1,    0, 0.5, -0.5,
      -1, 0, -1,  -0.5, 0.5, -0.5,   0, 0.5, -0.5, 
      1, 0, -1,  0.5, 0.5, -0.5,   0, 0.5, -0.5, 
      

      1, 0, -1,    1, 0, 1,    0.5, 0.5, 0,
      0.5, 0.5, 0, 1, 0, 1,   0.5, 0.5, 0.5,
      1, 0, -1,  0.5, 0.5, 0, 0.5, 0.5, -0.5,
    ],
    normals: [
      0, -1, 0,  0, -1, 0,  0, -1, 0,
      0, -1, 0,  0, -1, 0,  0, -1, 0,
      0, 1, 0,    0, 1, 0,    0, 1, 0,
      0, 1, 0,    0, 1, 0,    0, 1, 0,
      0, 1, 1,   0, 1, 1,   0, 1, 1, 
      0, 1, 1,   0, 1, 1,   0, 1, 1, 
      0, 1, 1,   0, 1, 1,   0, 1, 1, 
      -1, 1, 0,  -1, 1, 0,   -1, 1, 0,
      -1, 1, 0,  -1, 1, 0,   -1, 1, 0,
      -1, 1, 0,  -1, 1, 0,   -1, 1, 0,
      0, 1, -1,  0, 1, -1,  0, 1, -1,
      0, 1, -1,  0, 1, -1,  0, 1, -1,
      0, 1, -1,  0, 1, -1,  0, 1, -1,
      1, 1, 0, 1, 1, 0, 1, 1, 0,
      1, 1, 0, 1, 1, 0, 1, 1, 0,
      1, 1, 0, 1, 1, 0, 1, 1, 0
    ],
    indices: [
      0, 1, 2,
      3, 4, 5, 
      6, 7, 8, 
      9, 10, 11,
      12, 13, 14, 
      15, 16, 17, 
      18, 19, 20, 
      21, 22, 23, 
      24, 25, 26,
      27, 28, 29,
      30, 31, 32, 
      33, 34, 35, 
      36, 37, 38, 
      39, 40, 41, 
      42, 43, 44, 
      45, 46, 47
    ],
    colors: [ 
      ...WHITE, ...WHITE, ...WHITE,
      ...WHITE, ...WHITE, ...WHITE,
      ...BLACK, ...BLACK, ...BLACK,
      ...BLACK, ...BLACK, ...BLACK,
      ...WHITE, ...WHITE, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
      ...WHITE, ...WHITE, ...BLACK,
      ...BLACK, ...WHITE, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
      ...WHITE, ...WHITE, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
      ...WHITE, ...WHITE, ...BLACK,
      ...BLACK, ...WHITE, ...BLACK,
      ...WHITE, ...BLACK, ...BLACK,
    ]
  })

  const cam = { eye: [0, 5, 13], at: [0, 0, 0], yaw: 0, pitch: 0.4, fov: 30, near: 1, far: 30 }

  gl.clearColor(0.45, 0.95, 1.0, 1.0)
  gl.enable(gl.DEPTH_TEST)

  const model = new Matrix4()

  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    cam.at = [cam.eye[0] + Math.sin(cam.yaw), cam.eye[1] - cam.pitch, cam.eye[2] - Math.cos(cam.yaw)]
    const vp = viewProjMatrix(gl, cam)

    model.setTranslate(0, -1, -1).scale(6, 0.01, 4)
    drawPart(gl, box, vp, model, GREY)

    model.setTranslate(0, 0.8, 0).scale(0.58, 0.3, 0.58).rotate(spin, 0, 1, 0)
    drawPart(gl, pyra, vp, model)

    model.setTranslate(0, 0, 0).scale(1, 1, 1).rotate(-spin, 0, 1, 0)
    drawPart(gl, halfPyra, vp, model)
  }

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

  let spin = 0
  function tick() {
    spin = (spin + 0.5) % 360
    draw()
    requestAnimationFrame(tick)
  }
  tick()
}
