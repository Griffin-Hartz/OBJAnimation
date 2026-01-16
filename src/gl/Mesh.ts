import { mat4, ReadonlyMat4, vec3, vec4 } from 'gl-matrix';
import {
  createArrayBuffer,
  createElementBuffer,
  createProgramWithShaders,
  enableVertexAttributeArray3fv,
} from './helpers';
import { MeshData, MeshTriData } from '../components/MeshInput';

import { Model } from './Model';
import { HitDetails, Intersectable } from '../gfx/Intersectable';
import Ray from '../gfx/Ray';
import { homogeneousToVec3 } from '../gfx/helpers';
import GfxTriangle from '../gfx/Triangle';
import AABB from '../gfx/AABB';
//import { flushSync } from 'react-dom';

const meshShaderSource = `
    uniform mat4 ModelViewProjection;
    uniform mat4 ConvertToWorld;
    uniform vec3 LightDir;
    uniform vec3 aColor;

    attribute vec3 Position;
    attribute vec3 Normal;

    varying vec3 Color;

    const vec3 LightInt = vec3(1);

    void main(){

        vec3 norm = vec3(ConvertToWorld * vec4(Normal, 0.0));
        vec3 pos = vec3(ConvertToWorld * vec4(Position, 1.0));
        vec3 I = LightInt;

        gl_Position = ModelViewProjection * vec4(Position, 1.0);

        float NL = dot(normalize(norm), normalize(LightDir));

        vec3 ka = 0.3*aColor;
        vec3 kd = 0.7*aColor;
        Color = kd * I * max(0.0, NL) + ka;

    }
`;

const meshFragmentSource = `
    precision highp float;

    varying vec3 Color;

    void main(){
        gl_FragColor = vec4(Color, 1.0);
    }
`;

export interface MeshHitDetails extends HitDetails {
  mesh: Mesh;
}

export function isMeshHitDetails(
  hitDetails: HitDetails
): hitDetails is MeshHitDetails {
  return (hitDetails as any).mesh !== undefined;
}

export default class Mesh implements Model {
  private indexBuffer: WebGLBuffer;
  private vertexBuffer: WebGLBuffer;
  private normalBuffer: WebGLBuffer;
  private program: WebGLProgram;
  private numVerts: number;

  private triangles: Intersectable[];
  private bvhRoot: AABB;

  private modelMatrix = mat4.create();
  private surfaceColor = vec4.fromValues(1, 0.5, 0.5, 1.0);
  private highlightCoeff = 0.0;
  private highlight = vec4.fromValues(0.0, 1.0, 0.0, 1.0);

  constructor(gl: WebGLRenderingContext, mesh: MeshData) {
    /*
     * When specifying faces, the OBJ format can combine various vertices with UVs and normals.
     * This works fine in that format because the indices specified by these faces point into
     * seperate buffers. With WebGL, we only get one buffer, so we need to reorganize our buffers
     * (potentially duplicating some positions and normals) to ensure that each face's vertices
     * use one index rather than three (e.g. mapping "1/3/2" to "1/1/1").
     *
     * The code below tries to be clever and reuses combinations of indices (like "1/3/2") rather
     * than duplicating that data again in each buffer.
     */
    // Seen (v,vt,vn) combinations. Maps to an index that spans the vertex, uv, and
    // normal buffers as well as the indices used in the vertex's definition.
    const seenCombos = new Map<
      string,
      [number, [number, number | undefined, number]]
    >();
    const faceKey = (face: MeshTriData, i: number): string =>
      face.position[i] + ',' + face.normals[i] + ',' + face.uvs![i];
    let currentIndex = 0;
    const indices = new Float32Array(
      mesh.faces.flatMap((face) => {
        const is: number[] = [];
        for (let i = 0; i < 3; ++i) {
          const key = faceKey(face, i);
          const seenIndex = seenCombos.get(key);
          if (seenIndex === undefined) {
            seenCombos.set(key, [
              currentIndex,
              [face.position[i], face.uvs?.[i], face.normals[i]],
            ]);
            is.push(currentIndex);
            currentIndex++;
          } else {
            is.push(seenIndex[0]);
          }
        }
        return is;
      })
    );

    this.triangles = mesh.faces.map((face) => {
      const verts = face.position.map((i) => mesh.position[i - 1]);
      return new GfxTriangle(
        vec3.clone(verts[0]),
        vec3.clone(verts[1]),
        vec3.clone(verts[2])
      ).boundingBox();
    });
    this.bvhRoot = AABB.createBVH(this.triangles);

    const verts = new Float32Array(seenCombos.size * 3);
    const normals = new Float32Array(seenCombos.size * 3);
    Array.from(seenCombos.entries()).forEach(([, [index, [v, vt, vn]]]) => {
      const offset = index * 3;
      // Subtract one from indices because OBJ uses 1-based indexing
      verts.set(mesh.position[v - 1], offset);
      normals.set(mesh.normals[vn - 1], offset);
      // FIXME: use 'vt'
    });

    this.numVerts = indices.length;
    this.indexBuffer = createElementBuffer(gl, indices);
    this.vertexBuffer = createArrayBuffer(gl, verts);
    this.normalBuffer = createArrayBuffer(gl, normals);
    this.program = createProgramWithShaders(
      gl,
      meshShaderSource,
      meshFragmentSource
    );
  }

  setModelMatrix(model: mat4): void {
    this.modelMatrix = model;
  }

  getModelMatrix(): ReadonlyMat4 {
    return mat4.clone(this.modelMatrix);
  }

  setSurfaceColor(color: vec4): void {
    this.surfaceColor = vec4.clone(color);
  }

  setHighlight(uCoeff: number, highlight: vec4): void {
    this.highlightCoeff = uCoeff;
    this.highlight = vec4.clone(highlight);
  }

  private calculateNewPose(pose?: ReadonlyMat4): ReadonlyMat4 {
    if (pose !== undefined) {
      return mat4.multiply(mat4.create(), this.modelMatrix, pose);
    } else {
      return this.modelMatrix;
    }
  }

  render(
    gl: WebGLRenderingContext,
    viewProjection: mat4,
    lightDir: vec3,
    pose?: ReadonlyMat4
  ): void {
    gl.useProgram(this.program);

    const newPose = this.calculateNewPose(pose);

    const modelViewProjection = mat4.multiply(
      mat4.create(),
      viewProjection,
      newPose
    );

    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.program, 'ConvertToWorld'),
      false,
      newPose
    );

    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.program, 'ModelViewProjection'),
      false,
      modelViewProjection
    );

    gl.uniform3fv(gl.getUniformLocation(this.program, 'LightDir'), lightDir);

    const color = homogeneousToVec3(
      this.highlightCoeff > 0.0 ? this.highlight : this.surfaceColor
    );
    gl.uniform3fv(gl.getUniformLocation(this.program, 'aColor'), color);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.normalBuffer);
    enableVertexAttributeArray3fv(gl, this.program, 'Normal');

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    enableVertexAttributeArray3fv(gl, this.program, 'Position');

    gl.drawElements(gl.TRIANGLES, this.numVerts, gl.UNSIGNED_SHORT, 0);
  }

  hit(ray: Ray, pose?: ReadonlyMat4): MeshHitDetails | null {
    const newPose = this.calculateNewPose(pose);
    let hitDetails = this.bvhRoot.intersect(ray, newPose);
    if (hitDetails !== null) {
      return { ...hitDetails, mesh: this };
    } else {
      return null;
    }
  }
}
