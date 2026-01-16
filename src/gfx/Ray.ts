import * as GL from 'gl-matrix';

export default interface Ray {
  readonly origin: GL.vec3;
  readonly direction: GL.vec3;
}
