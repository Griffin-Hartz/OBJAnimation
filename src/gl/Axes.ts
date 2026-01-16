import { mat4, ReadonlyMat4 } from 'gl-matrix';
import {
  createArrayBuffer,
  createElementBuffer,
  createProgramWithShaders,
  enableVertexAttributeArray3fv,
} from './helpers';
import Renderable from './Renderable';

// Specify multiple origins to prevent interpolating from the axis color back to black on each line
// prettier-ignore
const axesPositions = [
  0.0, 0.0, 0.0,
  1.0, 0.0, 0.0,
  0.0, 0.0, 0.0,
  0.0, 1.0, 0.0,
  0.0, 0.0, 0.0,
  0.0, 0.0, 1.0,
];
// prettier-ignore
const axesColors = [
  1.0, 0.0, 0.0,
  1.0, 0.0, 0.0,
  0.0, 1.0, 0.0,
  0.0, 1.0, 0.0,
  0.0, 0.0, 1.0,
  0.0, 0.0, 1.0,
];
// prettier-ignore
const axesLineIndices = [
  0, 1, // x
  2, 3, // y
  4, 5, // z
];

const axesVertexShaderSource = `
  uniform mat4 ModelViewProjection;
  
  attribute vec3 Position;
  attribute vec3 Color;
  varying vec3 vColor;
  
  void main() {
    vColor = Color;
    gl_Position = ModelViewProjection * vec4(Position, 1.0);
  }
`;
const axesFragmentShaderSource = `
  precision highp float;

  varying vec3 vColor;

  void main() {
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

// Color-coded unit-length vectors in the X, Y, and Z directions
export default class Axes implements Renderable {
  private indexBuffer: WebGLBuffer;
  private vertexBuffer: WebGLBuffer;
  private colorBuffer: WebGLBuffer;
  private program: WebGLProgram;
  private modelMatrix: mat4;

  constructor(gl: WebGLRenderingContext) {
    this.indexBuffer = createElementBuffer(gl, axesLineIndices);
    this.vertexBuffer = createArrayBuffer(gl, axesPositions);
    this.colorBuffer = createArrayBuffer(gl, axesColors);
    this.program = createProgramWithShaders(
      gl,
      axesVertexShaderSource,
      axesFragmentShaderSource
    );
    this.modelMatrix = mat4.create();
  }

  setModelMatrix(model: mat4): void {
    this.modelMatrix = model;
  }

  render(gl: WebGLRenderingContext, viewProjection: mat4) {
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

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    enableVertexAttributeArray3fv(gl, this.program, 'Color');

    gl.drawElements(gl.LINES, 2 * 3, gl.UNSIGNED_SHORT, 0);
  }
}
