async function main() {
  const { gl } = setupWebGL()
  // lightOff(gl)
  // setLight(gl, [0, 10, 10])

  const box = makeShape(gl, cube())
  const tile = makeShape(gl, {
    vertices: [
       1,  1, 0,
       1, -1, 0,
      -1, -1, 0,
      -1,  1, 0
    ],
    normals: [
      0, 0, 1,
      0, 0, 1,
      0, 0, 1,
      0, 0, 1
    ],
    texCoords: [
      1, 1,
      1, 0,
      0, 0,
      0, 1
    ],
    indices: [
      0, 1, 2,
      0, 2, 3
    ]
  })

  const sky = await loadTexture(gl, "resources/sky.jpg")

  const cam = { eye: [0, 2, 10], at: [0, 0, 0], yaw: 0, fov: 30, near: 1, far: 30 }

  gl.clearColor(0.45, 0.95, 1.0, 1.0)
  gl.enable(gl.DEPTH_TEST)

  const model = new Matrix4()

  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    cam.at = [cam.eye[0] + Math.sin(cam.yaw), cam.eye[1] - 0.2, cam.eye[2] - Math.cos(cam.yaw)]
    const vp = viewProjMatrix(gl, cam)

    model.setTranslate(0, -1, -1.5).scale(6, 0.01, 4)
    drawPart(gl, box, vp, model, GREY)

    model.setTranslate(0, 0.5, 0)
    drawPart(gl, tile, vp, model, sky)
  }

  const STEP = 0.3
  const TURN = 0.05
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

    if (key == "=") { cam.fov = Math.min(cam.fov + 1, 170) }
    if (key == "-") { cam.fov = Math.max(cam.fov - 1, 1) }
    if (key == "n") { cam.near = Math.max(cam.near - 0.5, 0.1) }
    if (key == "m") { cam.near += 0.5 }
    if (key == "f") { cam.far = Math.max(cam.far - 2, cam.near + 0.1) }
    if (key == "g") { cam.far += 2 }

    if (key.startsWith("arrow")) { ev.preventDefault() }
  }

  function tick() {
    draw()
    requestAnimationFrame(tick)
  }
  tick()
}
