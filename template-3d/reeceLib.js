const VS_3D = `
  attribute vec4 a_Position;
  attribute vec4 a_Normal;
  uniform mat4 u_MvpMatrix;
  uniform mat4 u_ModelMatrix;
  uniform mat4 u_NormalMatrix;
  varying vec3 v_Position;
  varying vec3 v_Normal;
  void main() {
    gl_Position = u_MvpMatrix * a_Position;
    v_Position = vec3(u_ModelMatrix * a_Position);
    v_Normal = vec3(u_NormalMatrix * a_Normal);
  }
`

const FS_3D = `
  precision mediump float;
  uniform vec4 u_FragColor;
  uniform vec3 u_LightPosition;
  uniform vec3 u_LightColor;
  uniform vec3 u_AmbientLight;
  varying vec3 v_Position;
  varying vec3 v_Normal;
  void main() {
    vec3 normal = normalize(v_Normal);
    vec3 lightDirection = normalize(u_LightPosition - v_Position);
    float nDotL = max(dot(lightDirection, normal), 0.0);
    vec3 diffuse = u_LightColor * u_FragColor.rgb * nDotL;
    vec3 ambient = u_AmbientLight * u_FragColor.rgb;
    gl_FragColor = vec4(diffuse + ambient, u_FragColor.a);
  }
`

function setupWebGL() {
  const canvas = document.getElementById("webgl")
  if (canvas == null) { throw new Error("Couldn't get canvas") }

  const gl = getWebGLContext(canvas, false)
  if (gl == null) { throw new Error("Couldn't get gl context") }

  if (!initShaders(gl, VS_3D, FS_3D)) { throw new Error("Couldn't init shaders") }

  setLight(gl, [0, 10, 10])

  return { canvas, gl }
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {string} name e.g. "a_Position"
 */
function getAttrib(gl, name) {
  const slot = gl.getAttribLocation(gl.program, name)
  if (slot < 0) { throw new Error(`Could not get ${name}`) }
  return slot
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {string} name e.g. "u_FragColor"
 */
function getUniform(gl, name) {
  const location = gl.getUniformLocation(gl.program, name)
  if (location == null) { throw new Error(`Could not get ${name}`) }
  return location
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number[]} position [x, y, z]
 */
function setLight(gl, position) {
  gl.uniform3fv(getUniform(gl, "u_LightPosition"), position)
  gl.uniform3f(getUniform(gl, "u_LightColor"), 1.0, 1.0, 1.0)
  gl.uniform3f(getUniform(gl, "u_AmbientLight"), 0.3, 0.3, 0.3)
}

/**
 * @param {WebGLRenderingContext} gl
 */
function lightOff(gl) {
  gl.uniform3f(getUniform(gl, "u_LightColor"), 0.0, 0.0, 0.0)
  gl.uniform3f(getUniform(gl, "u_AmbientLight"), 1.0, 1.0, 1.0)
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} type gl.ARRAY_BUFFER or gl.ELEMENT_ARRAY_BUFFER
 * @param {Float32Array | Uint16Array} data
 */
function makeBuffer(gl, type, data) {
  const buffer = gl.createBuffer()
  if (!buffer) { throw new Error("Failed creating buffer") }
  gl.bindBuffer(type, buffer)
  gl.bufferData(type, data, gl.STATIC_DRAW)
  return buffer
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {{vertices: number[], normals: number[], indices: number[]}} shape
 */
function makeShape(gl, shape) {
  return {
    buffer: makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.vertices)),
    normalBuffer: makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.normals)),
    indexBuffer: makeBuffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(shape.indices)),
    n: shape.indices.length,
    a_Position: getAttrib(gl, "a_Position"),
    a_Normal: getAttrib(gl, "a_Normal"),
    u_MvpMatrix: getUniform(gl, "u_MvpMatrix"),
    u_ModelMatrix: getUniform(gl, "u_ModelMatrix"),
    u_NormalMatrix: getUniform(gl, "u_NormalMatrix"),
    u_FragColor: getUniform(gl, "u_FragColor")
  }
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {Object} shape from makeShape
 * @param {Matrix4} viewProj from viewProjMatrix
 * @param {Matrix4} model translate / rotate / scale
 * @param {number[]} color [r, g, b, a]
 */
function drawPart(gl, shape, viewProj, model, color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer)
  gl.vertexAttribPointer(shape.a_Position, 3, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(shape.a_Position)

  gl.bindBuffer(gl.ARRAY_BUFFER, shape.normalBuffer)
  gl.vertexAttribPointer(shape.a_Normal, 3, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(shape.a_Normal)

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.indexBuffer)

  const mvp = new Matrix4(viewProj).multiply(model)
  const normalMatrix = new Matrix4().setInverseOf(model).transpose()
  gl.uniformMatrix4fv(shape.u_MvpMatrix, false, mvp.elements)
  gl.uniformMatrix4fv(shape.u_ModelMatrix, false, model.elements)
  gl.uniformMatrix4fv(shape.u_NormalMatrix, false, normalMatrix.elements)
  gl.uniform4fv(shape.u_FragColor, color)

  gl.drawElements(gl.TRIANGLES, shape.n, gl.UNSIGNED_SHORT, 0)
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {{eye: number[], at: number[], fov: number, near: number, far: number}} cam
 */
function viewProjMatrix(gl, cam) {
  const m = new Matrix4()
  m.setPerspective(cam.fov, gl.canvas.width / gl.canvas.height, cam.near, cam.far)
  m.lookAt(...cam.eye, ...cam.at, 0, 1, 0)
  return m
}

function cube() {
  const vertices = [
     1,  1,  1,   -1,  1,  1,   -1, -1,  1,    1, -1,  1,
     1,  1,  1,    1, -1,  1,    1, -1, -1,    1,  1, -1,
     1,  1,  1,    1,  1, -1,   -1,  1, -1,   -1,  1,  1,
    -1,  1,  1,   -1,  1, -1,   -1, -1, -1,   -1, -1,  1,
    -1, -1, -1,    1, -1, -1,    1, -1,  1,   -1, -1,  1,
     1, -1, -1,   -1, -1, -1,   -1,  1, -1,    1,  1, -1
  ]
  const faces = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]]
  const normals = []
  const indices = []
  for (let f = 0; f < 6; f++) {
    normals.push(...faces[f], ...faces[f], ...faces[f], ...faces[f])
    const p = 4 * f
    indices.push(p, p + 1, p + 2,   p, p + 2, p + 3)
  }
  return { vertices, normals, indices }
}

/**
 * @param {number} n slices (30 = smooth)
 */
function sphere(n) {
  const vertices = []
  const indices = []
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * i / n
    for (let j = 0; j <= n; j++) {
      const b = 2 * Math.PI * j / n
      vertices.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b))
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const p = i * (n + 1) + j
      const below = p + n + 1
      indices.push(p, below, p + 1,   p + 1, below, below + 1)
    }
  }
  return { vertices, normals: vertices, indices }
}

/**
 * @param {number} n slices (30 = smooth)
 */
function cylinder(n) {
  const vertices = []
  const normals = []
  const indices = []
  for (let k = 0; k <= n; k++) {
    const angle = 2 * Math.PI * k / n
    const x = Math.cos(angle)
    const z = Math.sin(angle)
    vertices.push(x, -1, z,   x, 1, z)
    normals.push(x, 0, z,   x, 0, z)
  }
  for (let k = 0; k < n; k++) {
    const p = 2 * k
    indices.push(p, p + 1, p + 2,   p + 2, p + 1, p + 3)
  }
  for (const y of [-1, 1]) {
    const centre = vertices.length / 3
    vertices.push(0, y, 0)
    normals.push(0, y, 0)
    for (let k = 0; k <= n; k++) {
      const angle = 2 * Math.PI * k / n
      vertices.push(Math.cos(angle), y, Math.sin(angle))
      normals.push(0, y, 0)
    }
    for (let k = 0; k < n; k++) {
      indices.push(centre, centre + 1 + k, centre + 2 + k)
    }
  }
  return { vertices, normals, indices }
}

/**
 * @param {number} n slices (30 = smooth)
 */
function cone(n) {
  const vertices = []
  const normals = []
  const indices = []
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n
    const b = 2 * Math.PI * (k + 1) / n
    const mid = (a + b) / 2
    const p = vertices.length / 3
    vertices.push(Math.cos(a), -1, Math.sin(a),   Math.cos(b), -1, Math.sin(b),   0, 1, 0)
    normals.push(2 * Math.cos(a), 1, 2 * Math.sin(a),   2 * Math.cos(b), 1, 2 * Math.sin(b),   2 * Math.cos(mid), 1, 2 * Math.sin(mid))
    indices.push(p, p + 1, p + 2)
  }
  const centre = vertices.length / 3
  vertices.push(0, -1, 0)
  normals.push(0, -1, 0)
  for (let k = 0; k <= n; k++) {
    const angle = 2 * Math.PI * k / n
    vertices.push(Math.cos(angle), -1, Math.sin(angle))
    normals.push(0, -1, 0)
  }
  for (let k = 0; k < n; k++) {
    indices.push(centre, centre + 1 + k, centre + 2 + k)
  }
  return { vertices, normals, indices }
}

const RED     = [1.0, 0.0, 0.0, 1.0]
const GREEN   = [0.0, 1.0, 0.0, 1.0]
const BLUE    = [0.0, 0.0, 1.0, 1.0]
const YELLOW  = [1.0, 1.0, 0.0, 1.0]
const CYAN    = [0.0, 1.0, 1.0, 1.0]
const MAGENTA = [1.0, 0.0, 1.0, 1.0]
const ORANGE  = [1.0, 0.5, 0.0, 1.0]
const PURPLE  = [0.5, 0.0, 1.0, 1.0]
const WHITE   = [1.0, 1.0, 1.0, 1.0]
const GREY    = [0.5, 0.5, 0.5, 1.0]
const BLACK   = [0.0, 0.0, 0.0, 1.0]
