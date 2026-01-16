import { mat3, mat4, quat, ReadonlyMat4, vec3, vec4 } from 'gl-matrix';
import Matrix from './Matrix';
import Ray from './Ray';

// Solve for 'x' in Ax=p using Cramer's rule
export function cramers(A: mat3, p: vec3): vec3 {
  const a = A[0];
  const b = A[1];
  const c = A[2];
  const d = A[3];
  const e = A[4];
  const f = A[5];
  const g = A[6];
  const h = A[7];
  const i = A[8];
  const j = p[0];
  const k = p[1];
  const l = p[2];
  // prettier-ignore
  const M = a*(e*i - h*f) + b*(g*f - d*i) + c*(d*h - e*g);
  // prettier-ignore
  const x1 = (j*(e*i - h*f) + k*(g*f - d*i) + l*(d*h - e*g)) / M;
  // prettier-ignore
  const x2 = (i*(a*k - j*b) + h*(j*c - a*l) + g*(b*l - k*c)) / M;
  // prettier-ignore
  const x3 = -(f*(a*k - j*b) + e*(j*c - a*l) + d*(b*l - k*c)) / M;
  return vec3.fromValues(x1, x2, x3);
}

export function vec3To4(vec: vec3): vec4 {
  return vec4.fromValues(vec[0], vec[1], vec[2], 1);
}

/**
 * Normalize the given homogeneous coordinates s.t. w=1
 * @param vec
 */
export function homogeneousToVec3(vec: vec4): vec3 {
  return vec3.fromValues(vec[0] / vec[3], vec[1] / vec[3], vec[2] / vec[3]);
}

/**
 * Move the given world-space ray into model-space.
 * @param modelMatrix model matrix produced with `mat4.fromRotationTranslationScale()`.
 */
export function worldRayToModelRay(ray: Ray, modelMatrix: ReadonlyMat4): Ray {
  const invModelMatrix = Matrix.fromMat4(
    mat4.invert(mat4.create(), modelMatrix)
  );
  const p1 = invModelMatrix.multiplyVector(vec3To4(ray.origin));
  const p2 = invModelMatrix.multiplyVector(
    vec3To4(vec3.add(vec3.create(), ray.origin, ray.direction))
  );
  const origin = p1 as vec3;
  const direction = vec3.sub(vec3.create(), p2 as vec3, p1 as vec3);
  return { origin, direction };
}
