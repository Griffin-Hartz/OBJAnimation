import { mat4, ReadonlyMat4, ReadonlyVec3, vec3 } from 'gl-matrix';
import { worldRayToModelRay } from './helpers';
import { HitDetails, Intersectable } from './Intersectable';
import Ray from './Ray';

// Axis-aligned bounding box
export default class AABB implements Intersectable {
  private readonly centerPoint: ReadonlyVec3;

  constructor(
    public minPosition: ReadonlyVec3,
    public maxPosition: ReadonlyVec3,
    private children: Intersectable[]
  ) {
    const mid = (p1: number, p2: number) => p1 + (p2 - p1) / 2;
    const midX = mid(minPosition[0], maxPosition[1]);
    const midY = mid(minPosition[1], maxPosition[1]);
    const midZ = mid(minPosition[2], maxPosition[2]);
    this.centerPoint = vec3.fromValues(midX, midY, midZ);
  }

  /**
   * Calculate min and max 't' for the 1D ray defined by origin and direction
   * with the slab defined by minCoord and maxCoord.
   * Returns the min and max t, respectively, or infinity if there is no intersection.
   */
  private static slabIntersect(
    origin: number,
    direction: number,
    minCoord: number,
    maxCoord: number
  ): [number, number] {
    if (direction === 0) {
      return [Infinity, -Infinity];
    }
    const minT = (minCoord - origin) / direction;
    const maxT = (maxCoord - origin) / direction;
    return [Math.min(minT, maxT), Math.max(minT, maxT)];
  }

  intersect(ray: Ray, modelMatrix: ReadonlyMat4): HitDetails | null {
    const modelRay = worldRayToModelRay(ray, modelMatrix);
    const tx = AABB.slabIntersect(
      modelRay.origin[0],
      modelRay.direction[0],
      this.minPosition[0],
      this.maxPosition[0]
    );
    const ty = AABB.slabIntersect(
      modelRay.origin[1],
      modelRay.direction[1],
      this.minPosition[1],
      this.maxPosition[1]
    );
    const tz = AABB.slabIntersect(
      modelRay.origin[2],
      modelRay.direction[2],
      this.minPosition[2],
      this.maxPosition[2]
    );
    const tMin = Math.max(...[tx, ty, tz].map((t) => t[0]));
    const tMax = Math.min(...[tx, ty, tz].map((t) => t[1]));
    if (tMin < tMax) {
      const hits = this.children.map((child) =>
        child.intersect(ray, modelMatrix)
      );
      let minHit: HitDetails | null = null;
      for (const hit of hits) {
        if (
          minHit === null ||
          (hit !== null && hit.t < minHit.t && hit.t > 0)
        ) {
          minHit = hit;
        }
      }
      return minHit;
    } else {
      return null;
    }
  }

  boundingBox(): AABB {
    return this;
  }

  center(): ReadonlyVec3 {
    return this.centerPoint;
  }

  /**
   * Create an AABB that contains the given AABBs.
   */
  static containing(aabbs: AABB[]): AABB {
    const mins = aabbs.map((aabb) => aabb.minPosition);
    const maxs = aabbs.map((aabb) => aabb.maxPosition);
    const minmax = (dim: number) => [
      Math.min(...mins.map((p) => p[dim])),
      Math.max(...maxs.map((p) => p[dim])),
    ];
    const [xMin, xMax] = minmax(0);
    const [yMin, yMax] = minmax(1);
    const [zMin, zMax] = minmax(2);
    const minPosition = vec3.fromValues(xMin, yMin, zMin);
    const maxPosition = vec3.fromValues(xMax, yMax, zMax);
    return new AABB(minPosition, maxPosition, aabbs);
  }

  /**
   * Create a BVH from the given intersectable objects,
   * returning the root AABB of the hierarchy.
   */
  static createBVH(objects: Intersectable[]): AABB {
    const aabbs = objects.map((object) => object.boundingBox());
    const sortAABBs = (dim: number) =>
      aabbs.sort((a, b) => a.center()[dim] - b.center()[dim]);
    const xSortedAABBs = sortAABBs(0);
    const ySortedAABBs = sortAABBs(1);
    const zSortedAABBs = sortAABBs(2);
    const sortedAABBs = [xSortedAABBs, ySortedAABBs, zSortedAABBs];

    const createBVHRec = (start: number, end: number, dim: number): AABB => {
      if (end - start === 1) {
        return AABB.containing([
          sortedAABBs[dim][start],
          sortedAABBs[dim][end],
        ]);
      }
      const nextDim = (dim + 1) % 3;
      const mid = start + Math.ceil((end - start) / 2);
      const leftAABB = createBVHRec(start, mid, nextDim);
      const rightAABB = createBVHRec(mid, end, nextDim);
      return AABB.containing([leftAABB, rightAABB]);
    };

    return createBVHRec(0, objects.length - 1, 0);
  }
}
