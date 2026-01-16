import { mat4, ReadonlyMat4, vec3, vec4 } from 'gl-matrix';
import { SceneGraphNode } from '../components/Scenegraph';
import { Model } from './Model';
import Ray from '../gfx/Ray';
import Mesh, { MeshHitDetails } from './Mesh';

export default class SGNode implements Model {
  private readonly node: SceneGraphNode;
  private children: SGNode[];
  private mesh: Mesh;

  constructor(gl: WebGLRenderingContext, node: SceneGraphNode) {
    this.node = node;
    this.children = node.children.map((child) => new SGNode(gl, child));
    this.mesh = new Mesh(gl, node.mesh);
  }

  hit(ray: Ray, pose?: ReadonlyMat4): MeshHitDetails | null {
    const meshHit = this.mesh.hit(ray, pose);
    const newPose = this.calculateNewPose(pose);
    const childHits = this.children.map((child) => child.hit(ray, newPose));
    const hits = [meshHit, ...childHits].filter(
      (value): value is MeshHitDetails => value !== null
    );
    let minHit = null;
    let minT = Infinity;
    for (const hit of hits) {
      if (hit.t < minT) {
        minHit = hit;
        minT = hit.t;
      }
    }
    return minHit;
  }

  setModelMatrix(model: mat4): void {
    this.mesh.setModelMatrix(model);
  }

  private calculateNewPose(previousPose?: ReadonlyMat4): ReadonlyMat4 {
    if (previousPose) {
      return mat4.multiply(
        mat4.create(),
        this.mesh.getModelMatrix(),
        previousPose
      );
    } else {
      return this.mesh.getModelMatrix();
    }
  }

  render(
    gl: WebGLRenderingContext,
    viewProjection: mat4,
    lightDir: vec3,
    pose?: ReadonlyMat4
  ): void {
    this.mesh.render(gl, viewProjection, lightDir, pose);
    // FIXME: we need to break pose (which is really a full transform right now) into pose and scale
    const newPose = this.calculateNewPose(pose);
    this.children.forEach((child) =>
      child.render(gl, viewProjection, lightDir, newPose)
    );
  }

  setSurfaceColor(color: vec4): void {
    this.mesh.setSurfaceColor(color);
  }

  setHighlight(uCoeff: number, highlight: vec4): void {
    this.mesh.setHighlight(uCoeff, highlight);
  }
}
