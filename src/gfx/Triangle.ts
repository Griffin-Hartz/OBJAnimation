import { mat3, mat4, vec3 } from 'gl-matrix';
import AABB from './AABB';
import { cramers, worldRayToModelRay } from './helpers';
import { HitDetails, Intersectable } from './Intersectable';
import Ray from './Ray';

export default class Triangle implements Intersectable {
  private readonly aabb: AABB;

  constructor(private a: vec3, private b: vec3, private c: vec3) {
    const verts = [this.a, this.b, this.c];
    const xs = verts.map((v) => v[0]);
    const ys = verts.map((v) => v[1]);
    const zs = verts.map((v) => v[2]);
    const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
    const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
    const [minZ, maxZ] = [Math.min(...zs), Math.max(...zs)];
    const minPosition = vec3.fromValues(minX, minY, minZ);
    const maxPosition = vec3.fromValues(maxX, maxY, maxZ);
    this.aabb = new AABB(minPosition, maxPosition, [this]);
  }

  intersect(ray: Ray, modelMatrix: mat4): HitDetails | null {
    const newRay = worldRayToModelRay(ray, modelMatrix);
    const aSubB = vec3.sub(vec3.create(), this.a, this.b);
    const aSubC = vec3.sub(vec3.create(), this.a, this.c);
    const aSubP = vec3.sub(vec3.create(), this.a, newRay.origin);
    // prettier-ignore
    const A = mat3.fromValues(
      aSubB[0], aSubB[1], aSubB[2],
      aSubC[0], aSubC[1], aSubC[2],
      newRay.direction[0], newRay.direction[1], newRay.direction[2]
    );
    const x = cramers(A, aSubP);
    const [beta, gamma, t] = [x[0], x[1], x[2]];
    const alpha = 1 - beta - gamma;
    // prettier-ignore
    if (
      0 <= alpha && alpha <= 1 &&
      0 <= beta && beta <= 1 &&
      0 <= gamma && gamma <= 1
    ) {
      return { t };
    } else {
      return null;
    }
  }

  boundingBox(): AABB {
    return this.aabb;
  }
}
