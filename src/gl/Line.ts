import { mat4, vec3 } from 'gl-matrix';
import {
  createArrayBuffer,
  createElementBuffer,
  createProgramWithShaders,
  enableVertexAttributeArray3fv,
} from './helpers';
import Renderable from './Renderable';

const vertexShaderSource = `
  uniform mat4 ModelViewProjection;

  attribute vec3 Position;

  void main() {
    gl_Position = ModelViewProjection * vec4(Position, 1.0);
  }
`;

const fragmentShaderSource = `
  precision highp float;

  void main() {
    gl_FragColor = vec4(0.7, 0.3, 0.0, 1.0);
  }
`;

// Test triangle
export default class Triangle implements Renderable {
  private indexBuffer: WebGLBuffer;
  private vertexBuffer: WebGLBuffer;
  private program: WebGLProgram;

  private modelMatrix = mat4.identity(mat4.create());

  constructor(gl: WebGLRenderingContext, a: vec3, b: vec3) {
    this.indexBuffer = createElementBuffer(gl, [0, 1]);
    const vertices = new Float32Array(
      [a, b].flatMap((v) => [v[0], v[1], v[2]])
    );
    this.vertexBuffer = createArrayBuffer(gl, vertices);
    this.program = createProgramWithShaders(
      gl,
      vertexShaderSource,
      fragmentShaderSource
    );
  }

  setModelMatrix(model: mat4): void {
    this.modelMatrix = model;
  }

  render(gl: WebGLRenderingContext, viewProjection: mat4): void {
    const modelViewProjection = mat4.multiply(
      mat4.create(),
      viewProjection,
      this.modelMatrix
    );

    gl.useProgram(this.program);

    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.program, 'ModelViewProjection'),
      false,
      modelViewProjection
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    enableVertexAttributeArray3fv(gl, this.program, 'Position');

    gl.drawElements(gl.LINES, 2, gl.UNSIGNED_SHORT, 0);
  }
}
