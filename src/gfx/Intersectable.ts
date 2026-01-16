import { mat4, ReadonlyMat4 } from 'gl-matrix';
import AABB from './AABB';
import Ray from './Ray';

export interface HitDetails {
  t: number;
}

export interface Intersectable {
  intersect(ray: Ray, modelMatrix: ReadonlyMat4): HitDetails | null;
  boundingBox(): AABB;
}
