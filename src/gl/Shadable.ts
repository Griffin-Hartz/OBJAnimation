import { vec4 } from 'gl-matrix';

export default interface Shadable {
  setSurfaceColor(color: vec4): void;
  // Apply a flat highlight to this object. The resulting surface color will be `(1-uCoeff)*surface + uCoeff*highlight`.
  setHighlight(uCoeff: number, highlight: vec4): void;
}
