import * as GL from 'gl-matrix';

export default interface Renderable {
  setModelMatrix(model: GL.mat4): void;

  render(
    gl: WebGLRenderingContext,
    modelViewProjection: GL.mat4,
    lightDir: GL.vec3
  ): void;
}
