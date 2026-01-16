/**
 * Create an element array buffer (usually indices into other array buffers).
 * @param data integer indices into other buffers
 * @returns a buffer of unsigned shorts representing indices
 */
export function createElementBuffer(
  gl: WebGLRenderingContext,
  data: Iterable<number>
): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data), gl.STATIC_DRAW);
  return buffer;
}

/**
 * Create an array buffer (usually for vertices, color etc.)
 * @param data floats representing some data (vertices, color, texture coordinates etc.)
 */
export function createArrayBuffer(
  gl: WebGLRenderingContext,
  data: Iterable<number>
): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  return buffer;
}

/**
 * Enables the given attribute, assuming it exists and is a 3-vector of floats.
 * @param program WebGL program
 * @param attributeName
 */
export function enableVertexAttributeArray3fv(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  attributeName: string
): void {
  const attributeIndex = gl.getAttribLocation(program, attributeName);
  if (attributeIndex >= 0) {
    gl.enableVertexAttribArray(attributeIndex);
    gl.vertexAttribPointer(attributeIndex, 3, gl.FLOAT, false, 0, 0);
  }
}

function createShader(
  gl: WebGLRenderingContext,
  type: GLenum,
  shaderSource: string
): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, shaderSource);
  gl.compileShader(shader);
  // TODO: check for compilation errors and print them out a little more nicely
  return shader;
}

export function createProgramWithShaders(
  gl: WebGLRenderingContext,
  vertexShaderSource: string,
  fragmentShaderSource: string
): WebGLProgram {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragmentShader = createShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderSource
  );

  const program = gl.createProgram()!;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  return program;
}
