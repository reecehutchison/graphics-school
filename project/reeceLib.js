const VS_3D = `
  attribute vec4 a_Position;
  attribute vec4 a_Normal;
  attribute vec4 a_Color;
  attribute vec2 a_TexCoord;
  uniform mat4 u_MvpMatrix;
  uniform mat4 u_ModelMatrix;
  uniform mat4 u_NormalMatrix;
  varying vec3 v_Position;
  varying vec3 v_Normal;
  varying vec4 v_Color;
  varying vec2 v_TexCoord;
  void main() {
    gl_Position = u_MvpMatrix * a_Position;
    v_Position = vec3(u_ModelMatrix * a_Position);
    v_Normal = vec3(u_NormalMatrix * a_Normal);
    v_Color = a_Color;
    v_TexCoord = a_TexCoord;
  }
`

const MAX_LIGHTS = 8

const FS_3D = `
  precision mediump float;
  uniform int u_NumLights;
  uniform vec3 u_LightPositions[${MAX_LIGHTS}];
  uniform vec3 u_LightColors[${MAX_LIGHTS}];
  uniform float u_LightFades[${MAX_LIGHTS}];
  uniform vec3 u_AmbientLight;
  uniform vec3 u_EyePosition;
  uniform float u_Shininess;
  uniform bool u_UseTexture;
  uniform sampler2D u_Sampler;
  varying vec3 v_Position;
  varying vec3 v_Normal;
  varying vec4 v_Color;
  varying vec2 v_TexCoord;
  void main() {
    vec4 base = u_UseTexture ? texture2D(u_Sampler, v_TexCoord) : v_Color;
    vec3 normal = normalize(v_Normal);
    vec3 toEye = normalize(u_EyePosition - v_Position);
    vec3 color = u_AmbientLight * base.rgb;
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
      if (i >= u_NumLights) { break; }
      vec3 lightVec = u_LightPositions[i] - v_Position;
      vec3 toLight = normalize(lightVec);
      float d = length(lightVec);
      float fade = 1.0 / (1.0 + u_LightFades[i] * d * d);
      float nDotL = max(dot(toLight, normal), 0.0);
      vec3 diffuse = base.rgb * nDotL;
      vec3 specular = vec3(0.0);
      if (u_Shininess > 0.0 && nDotL > 0.0) {
        vec3 reflected = reflect(-toLight, normal);
        specular = vec3(pow(max(dot(reflected, toEye), 0.0), u_Shininess));
      }
      color += u_LightColors[i] * (diffuse + specular) * fade;
    }
    gl_FragColor = vec4(color, base.a);
  }
`

function setupWebGL() {
  const canvas = document.getElementById("webgl")
  if (canvas == null) { throw new Error("Couldn't get canvas") }

  const gl = getWebGLContext(canvas, false)
  if (gl == null) { throw new Error("Couldn't get gl context") }

  if (!initShaders(gl, VS_3D, FS_3D)) { throw new Error("Couldn't init shaders") }

  gl.loc = {
    a_Position: getAttrib(gl, "a_Position"),
    a_Normal: getAttrib(gl, "a_Normal"),
    a_Color: getAttrib(gl, "a_Color"),
    a_TexCoord: getAttrib(gl, "a_TexCoord"),
    u_MvpMatrix: getUniform(gl, "u_MvpMatrix"),
    u_ModelMatrix: getUniform(gl, "u_ModelMatrix"),
    u_NormalMatrix: getUniform(gl, "u_NormalMatrix"),
    u_UseTexture: getUniform(gl, "u_UseTexture"),
    u_Sampler: getUniform(gl, "u_Sampler"),
    u_NumLights: getUniform(gl, "u_NumLights"),
    u_LightPositions: getUniform(gl, "u_LightPositions"),
    u_LightColors: getUniform(gl, "u_LightColors"),
    u_LightFades: getUniform(gl, "u_LightFades"),
    u_AmbientLight: getUniform(gl, "u_AmbientLight"),
    u_EyePosition: getUniform(gl, "u_EyePosition"),
    u_Shininess: getUniform(gl, "u_Shininess")
  }
  gl.uniform1i(gl.loc.u_Sampler, 0)

  gl.lights = []
  gl.lightsOff = false
  gl.ambient = [0.3, 0.3, 0.3]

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
 * @param {string} name e.g. "u_LightColor"
 */
function getUniform(gl, name) {
  const location = gl.getUniformLocation(gl.program, name)
  if (location == null) { throw new Error(`Could not get ${name}`) }
  return location
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number[]} position [x, y, z]
 * @param {number[]} color e.g. WHITE, RED
 * @param {number} [fade] 0 = reaches everywhere, bigger = dies off faster with distance (try 0.05 - 0.5)
 * @returns {{position: number[], color: number[], fade: number}} change .position / .color / .fade any time
 */
function addLight(gl, position, color, fade = 0) {
  if (gl.lights.length >= MAX_LIGHTS) { throw new Error(`Only ${MAX_LIGHTS} lights allowed`) }
  const light = { position, color, fade }
  gl.lights.push(light)
  return light
}

/**
 * @param {WebGLRenderingContext} gl
 */
function lightOff(gl) {
  gl.lightsOff = true
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} amount how bright unlit sides are, 0 = black, 1 = full (default 0.3)
 */
function setAmbient(gl, amount) {
  gl.ambient = [amount, amount, amount]
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number[]} eye camera position
 */
function sendLights(gl, eye) {
  const { u_NumLights, u_LightPositions, u_LightColors, u_LightFades, u_AmbientLight, u_EyePosition } = gl.loc
  const positions = gl.lights.flatMap((light) => light.position.slice(0, 3))
  const colors = gl.lights.flatMap((light) => light.color.slice(0, 3))
  const fades = gl.lights.map((light) => light.fade)
  gl.uniform1i(u_NumLights, gl.lightsOff ? 0 : gl.lights.length)
  if (gl.lights.length > 0) {
    gl.uniform3fv(u_LightPositions, positions)
    gl.uniform3fv(u_LightColors, colors)
    gl.uniform1fv(u_LightFades, fades)
  }
  gl.uniform3fv(u_AmbientLight, gl.lightsOff ? [1, 1, 1] : gl.ambient)
  gl.uniform3fv(u_EyePosition, eye)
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
 * @param {{vertices: number[], normals: number[], indices: number[], colors?: number[], texCoords?: number[], faces?: number[]}} shape
 *   colors: 3 or 4 per vertex (gradient)   texCoords: 2 per vertex (s, t)   faces: how many indices each face uses, in order
 */
function makeShape(gl, shape) {
  const vertexCount = shape.vertices.length / 3
  const faceSizes = shape.faces ?? [shape.indices.length]
  const total = faceSizes.reduce((sum, count) => sum + count, 0)
  if (total != shape.indices.length) { throw new Error(`faces add up to ${total} but there are ${shape.indices.length} indices`) }

  let start = 0
  const faces = faceSizes.map((count) => {
    const face = { offset: start * 2, count }
    start += count
    return face
  })

  return {
    positionBuffer: makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.vertices)),
    normalBuffer: makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.normals)),
    colorBuffer: shape.colors ? makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.colors)) : null,
    colorSize: shape.colors ? shape.colors.length / vertexCount : 0,
    texCoordBuffer: shape.texCoords ? makeBuffer(gl, gl.ARRAY_BUFFER, new Float32Array(shape.texCoords)) : null,
    indexBuffer: makeBuffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(shape.indices)),
    n: shape.indices.length,
    faces
  }
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} slot attribute location
 * @param {WebGLBuffer} buffer
 * @param {number} size numbers per vertex
 */
function bindAttrib(gl, slot, buffer, size) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(slot)
}

/**
 * @param {any} look
 */
function isColor(look) {
  return Array.isArray(look) && typeof look[0] == "number"
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {Object} shape from makeShape
 * @param {number[] | WebGLTexture | undefined} look
 */
function setLook(gl, shape, look) {
  const { a_Color, a_TexCoord, u_UseTexture } = gl.loc

  if (look instanceof WebGLTexture) {
    if (!shape.texCoordBuffer) { throw new Error("This shape has no texCoords, so it can't take a texture") }
    bindAttrib(gl, a_TexCoord, shape.texCoordBuffer, 2)
    gl.disableVertexAttribArray(a_Color)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, look)
    gl.uniform1i(u_UseTexture, 1)
    return
  }

  gl.uniform1i(u_UseTexture, 0)
  gl.disableVertexAttribArray(a_TexCoord)

  if (isColor(look)) {
    gl.disableVertexAttribArray(a_Color)
    gl.vertexAttrib4f(a_Color, look[0], look[1], look[2], look[3] ?? 1.0)
    return
  }

  if (!shape.colorBuffer) { throw new Error("This shape has no colors, so pass a color or a texture") }
  bindAttrib(gl, a_Color, shape.colorBuffer, shape.colorSize)
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {Object} shape from makeShape
 * @param {Matrix4} viewProj from viewProjMatrix
 * @param {Matrix4} model translate / rotate / scale
 * @param {number[] | WebGLTexture | Array<number[] | WebGLTexture> | undefined} look
 *   color [r, g, b, a] | texture | one color/texture per face | nothing = the shape's own colors (gradient)
 * @param {number} [shininess] bigger = smaller, sharper highlight   0 = matte (no highlight)
 */
function drawPart(gl, shape, viewProj, model, look, shininess = 32) {
  const { a_Position, a_Normal, u_MvpMatrix, u_ModelMatrix, u_NormalMatrix, u_Shininess } = gl.loc
  gl.uniform1f(u_Shininess, shininess)

  bindAttrib(gl, a_Position, shape.positionBuffer, 3)
  bindAttrib(gl, a_Normal, shape.normalBuffer, 3)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.indexBuffer)

  const mvp = new Matrix4(viewProj).multiply(model)
  const normalMatrix = new Matrix4().setInverseOf(model).transpose()
  gl.uniformMatrix4fv(u_MvpMatrix, false, mvp.elements)
  gl.uniformMatrix4fv(u_ModelMatrix, false, model.elements)
  gl.uniformMatrix4fv(u_NormalMatrix, false, normalMatrix.elements)

  const perFace = Array.isArray(look) && !isColor(look)
  if (!perFace) {
    setLook(gl, shape, look)
    gl.drawElements(gl.TRIANGLES, shape.n, gl.UNSIGNED_SHORT, 0)
    return
  }

  if (look.length != shape.faces.length) { throw new Error(`Gave ${look.length} looks but the shape has ${shape.faces.length} faces`) }
  shape.faces.forEach((face, i) => {
    setLook(gl, shape, look[i])
    gl.drawElements(gl.TRIANGLES, face.count, gl.UNSIGNED_SHORT, face.offset)
  })
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {TexImageSource} source an Image or a 2D canvas
 * @param {number} [wrap] gl.REPEAT | gl.CLAMP_TO_EDGE | gl.MIRRORED_REPEAT
 */
function makeTexture(gl, source, wrap) {
  const texture = gl.createTexture()
  if (!texture) { throw new Error("Failed creating texture") }

  const powerOf2 = isPowerOf2(source.width) && isPowerOf2(source.height)
  const wrapMode = powerOf2 ? (wrap ?? gl.REPEAT) : gl.CLAMP_TO_EDGE

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode)
  if (powerOf2) {
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  }
  return texture
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {string} url e.g. "resources/sky.jpg"
 * @param {number} [wrap] gl.REPEAT | gl.CLAMP_TO_EDGE | gl.MIRRORED_REPEAT
 * @returns {Promise<WebGLTexture>}
 */
function loadTexture(gl, url, wrap) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(makeTexture(gl, image, wrap))
    image.onerror = () => reject(new Error(`Couldn't load ${url} (open the page with Live Server, not file://)`))
    image.src = url
  })
}

/**
 * @param {number} value
 */
function isPowerOf2(value) {
  return (value & (value - 1)) == 0
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {{eye: number[], at: number[], fov: number, near: number, far: number}} cam
 */
function viewProjMatrix(gl, cam) {
  sendLights(gl, cam.eye)
  const m = new Matrix4()
  m.setPerspective(cam.fov, gl.canvas.width / gl.canvas.height, cam.near, cam.far)
  m.lookAt(...cam.eye, ...cam.at, 0, 1, 0)
  return m
}

/**
 * faces: front, right, top, left, bottom, back
 */
function cube() {
  const vertices = [
     1,  1,  1,   -1,  1,  1,   -1, -1,  1,    1, -1,  1,
     1,  1,  1,    1, -1,  1,    1, -1, -1,    1,  1, -1,
     1,  1,  1,    1,  1, -1,   -1,  1, -1,   -1,  1,  1,
    -1,  1,  1,   -1,  1, -1,   -1, -1, -1,   -1, -1,  1,
    -1, -1, -1,    1, -1, -1,    1, -1,  1,   -1, -1,  1,
     1, -1, -1,   -1, -1, -1,   -1,  1, -1,    1,  1, -1
  ]
  const normalOf = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]]
  const upOf = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1], [0, 1, 0]]
  const normals = []
  const texCoords = []
  const indices = []
  for (let f = 0; f < 6; f++) {
    const n = normalOf[f]
    const up = upOf[f]
    const right = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]
    for (let v = 0; v < 4; v++) {
      const p = vertices.slice((4 * f + v) * 3, (4 * f + v) * 3 + 3)
      const s = (p[0] * right[0] + p[1] * right[1] + p[2] * right[2] + 1) / 2
      const t = (p[0] * up[0] + p[1] * up[1] + p[2] * up[2] + 1) / 2
      normals.push(...n)
      texCoords.push(s, t)
    }
    const p = 4 * f
    indices.push(p, p + 1, p + 2,   p, p + 2, p + 3)
  }
  return { vertices, normals, texCoords, indices, faces: [6, 6, 6, 6, 6, 6] }
}

/**
 * @param {number} n slices (30 = smooth)
 */
function sphere(n) {
  const vertices = []
  const texCoords = []
  const indices = []
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * i / n
    for (let j = 0; j <= n; j++) {
      const b = 2 * Math.PI * j / n
      vertices.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b))
      texCoords.push(1 - j / n, 1 - i / n)
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const p = i * (n + 1) + j
      const below = p + n + 1
      indices.push(p, below, p + 1,   p + 1, below, below + 1)
    }
  }
  return { vertices, normals: vertices, texCoords, indices }
}

/**
 * faces: side, bottom, top
 * @param {number} n slices (30 = smooth)
 */
function cylinder(n) {
  const vertices = []
  const normals = []
  const texCoords = []
  const indices = []
  for (let k = 0; k <= n; k++) {
    const angle = 2 * Math.PI * k / n
    const x = Math.cos(angle)
    const z = Math.sin(angle)
    vertices.push(x, -1, z,   x, 1, z)
    normals.push(x, 0, z,   x, 0, z)
    texCoords.push(1 - k / n, 0,   1 - k / n, 1)
  }
  for (let k = 0; k < n; k++) {
    const p = 2 * k
    indices.push(p, p + 1, p + 2,   p + 2, p + 1, p + 3)
  }
  for (const y of [-1, 1]) {
    const centre = vertices.length / 3
    vertices.push(0, y, 0)
    normals.push(0, y, 0)
    texCoords.push(0.5, 0.5)
    for (let k = 0; k <= n; k++) {
      const angle = 2 * Math.PI * k / n
      vertices.push(Math.cos(angle), y, Math.sin(angle))
      normals.push(0, y, 0)
      texCoords.push((Math.cos(angle) + 1) / 2, (Math.sin(angle) + 1) / 2)
    }
    for (let k = 0; k < n; k++) {
      indices.push(centre, centre + 1 + k, centre + 2 + k)
    }
  }
  return { vertices, normals, texCoords, indices, faces: [6 * n, 3 * n, 3 * n] }
}

/**
 * faces: side, bottom
 * @param {number} n slices (30 = smooth)
 */
function cone(n) {
  const vertices = []
  const normals = []
  const texCoords = []
  const indices = []
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n
    const b = 2 * Math.PI * (k + 1) / n
    const mid = (a + b) / 2
    const p = vertices.length / 3
    vertices.push(Math.cos(a), -1, Math.sin(a),   Math.cos(b), -1, Math.sin(b),   0, 1, 0)
    normals.push(2 * Math.cos(a), 1, 2 * Math.sin(a),   2 * Math.cos(b), 1, 2 * Math.sin(b),   2 * Math.cos(mid), 1, 2 * Math.sin(mid))
    texCoords.push(1 - k / n, 0,   1 - (k + 1) / n, 0,   1 - (k + 0.5) / n, 1)
    indices.push(p, p + 1, p + 2)
  }
  const centre = vertices.length / 3
  vertices.push(0, -1, 0)
  normals.push(0, -1, 0)
  texCoords.push(0.5, 0.5)
  for (let k = 0; k <= n; k++) {
    const angle = 2 * Math.PI * k / n
    vertices.push(Math.cos(angle), -1, Math.sin(angle))
    normals.push(0, -1, 0)
    texCoords.push((Math.cos(angle) + 1) / 2, (Math.sin(angle) + 1) / 2)
  }
  for (let k = 0; k < n; k++) {
    indices.push(centre, centre + 1 + k, centre + 2 + k)
  }
  return { vertices, normals, texCoords, indices, faces: [3 * n, 3 * n] }
}

/**
 * square base, tip on top, fits in -1..1
 * faces: front, right, back, left, bottom
 */
function pyramid() {
  return {
    vertices: [
      -1, -1, 1,    1, -1, 1,    0, 1, 0,
       1, -1, 1,    1, -1, -1,   0, 1, 0,
       1, -1, -1,  -1, -1, -1,   0, 1, 0,
      -1, -1, -1,  -1, -1, 1,    0, 1, 0,
      -1, -1, 1,    1, -1, 1,    1, -1, -1,   -1, -1, -1
    ],
    normals: [
       0, 1, 2,     0, 1, 2,     0, 1, 2,
       2, 1, 0,     2, 1, 0,     2, 1, 0,
       0, 1, -2,    0, 1, -2,    0, 1, -2,
      -2, 1, 0,    -2, 1, 0,    -2, 1, 0,
       0, -1, 0,    0, -1, 0,    0, -1, 0,    0, -1, 0
    ],
    texCoords: [
      0, 0,   1, 0,   0.5, 1,
      0, 0,   1, 0,   0.5, 1,
      0, 0,   1, 0,   0.5, 1,
      0, 0,   1, 0,   0.5, 1,
      0, 1,   1, 1,   1, 0,   0, 0
    ],
    indices: [
      0, 1, 2,
      3, 4, 5,
      6, 7, 8,
      9, 10, 11,
      12, 13, 14,   12, 14, 15
    ],
    faces: [3, 3, 3, 3, 6]
  }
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
