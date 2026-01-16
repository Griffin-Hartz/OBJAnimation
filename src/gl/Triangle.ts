import { mat3, mat4, vec3, vec4 } from 'gl-matrix';
import { cramers, worldRayToModelRay } from '../gfx/helpers';
import {
  createArrayBuffer,
  createElementBuffer,
  createProgramWithShaders,
  enableVertexAttributeArray3fv,
} from './helpers';
import { Model } from './Model';
import { HitDetails } from '../gfx/Intersectable';
import GfxTriangle from '../gfx/Triangle';
import Ray from '../gfx/Ray';

const vertexShaderSource = `
  uniform mat4 ModelViewProjection;
  uniform vec4 uColor;
  uniform vec4 uHighlight;
  uniform float uHighlightCoeff;

  attribute vec3 Position;
  
  varying vec4 vColor;

  void main() {
    vColor = (1.0-uHighlightCoeff)*uColor + uHighlightCoeff*uHighlight;
    gl_Position = ModelViewProjection * vec4(Position, 1.0);
  }
`;

const fragmentShaderSource = `
  precision highp float;
  
  varying vec4 vColor;

  void main() {
    gl_FragColor = vColor;
  }
`;

// Test triangle
export default class Triangle implements Model {
  private indexBuffer: WebGLBuffer;
  private vertexBuffer: WebGLBuffer;
  private program: WebGLProgram;

  private triangle: GfxTriangle;

  private modelMatrix = mat4.identity(mat4.create());
  private color = vec4.fromValues(0, 0, 0, 1);
  private highlight = vec4.create();
  private highlightCoeff = 0;

  constructor(gl: WebGLRenderingContext, a: vec3, b: vec3, c: vec3) {
    this.indexBuffer = createElementBuffer(gl, [0, 1, 2]);
    const vertices = new Float32Array(9);
    vertices.set(a, 0);
    vertices.set(b, 3);
    vertices.set(c, 6);
    this.vertexBuffer = createArrayBuffer(gl, vertices);
    this.program = createProgramWithShaders(
      gl,
      vertexShaderSource,
      fragmentShaderSource
    );
    this.triangle = new GfxTriangle(
      vec3.clone(a),
      vec3.clone(b),
      vec3.clone(c)
    );
  }

  setModelMatrix(model: mat4): void {
    this.modelMatrix = model;
  }

  setSurfaceColor(color: vec4): void {
    this.color = color;
  }

  setHighlight(uCoeff: number, highlight: vec4): void {
    this.highlightCoeff = uCoeff;
    this.highlight = highlight;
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
    gl.uniform4fv(gl.getUniformLocation(this.program, 'uColor'), this.color);
    gl.uniform4fv(
      gl.getUniformLocation(this.program, 'uHighlight'),
      this.highlight
    );
    gl.uniform1f(
      gl.getUniformLocation(this.program, 'uHighlightCoeff'),
      this.highlightCoeff
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    enableVertexAttributeArray3fv(gl, this.program, 'Position');

    gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0);
  }

  hit(ray: Ray): HitDetails | null {
    return this.triangle.intersect(ray, this.modelMatrix);
  }
}
