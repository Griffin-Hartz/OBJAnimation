import { HitDetails } from '../gfx/Intersectable';
import Ray from '../gfx/Ray';
import Renderable from './Renderable';
import Shadable from './Shadable';

export interface Model extends Renderable, Shadable {
  // Attempt to hit this model with the given ray in world splace, returning the intersection
  // details, or returning null if the ray doesn't hit this model.
  hit(ray: Ray): HitDetails | null;
}
