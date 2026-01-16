import {
  FunctionComponent,
  PropsWithChildren,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as GL from 'gl-matrix';
import Axes from '../gl/Axes';
import Triangle from '../gl/Triangle';
import Mesh, { isMeshHitDetails } from '../gl/Mesh';
import { MeshData } from './MeshInput';
import Renderable from '../gl/Renderable';
import { Model } from '../gl/Model';
import Matrix from '../gfx/Matrix';
import Ray from '../gfx/Ray';
import { homogeneousToVec3 } from '../gfx/helpers';
import SceneGraph, { SceneGraphNode, getMesh } from './Scenegraph';
import SGNode from '../gl/SceneGraphRend';

const DEFAULT_EYE_DISTANCE = 10;

interface Props extends React.PropsWithChildren {
  transform: GL.mat4;
  scenegraphList: SceneGraphNode[];
}

const Viewer: FunctionComponent<Props> = (props) => {
  const { transform, scenegraphList } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gl, setGl] = useState<WebGLRenderingContext | null>(null);
  const [renderSceneGraph, setRenderSceneGraph] = useState<SGNode[]>([]);

  const [clickStartPos, setClickStartPos] = useState<[number, number] | null>(
    null
  );
  const [diffRotation, setDiffRotation] = useState<[number, number]>([0, 0]);
  const [rotation, setRotation] = useState<[number, number]>([0, 0]);

  const [renderables, setRenderables] = useState<Renderable[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);

  // Current eye position in world space.
  const [eyePosition, setEyePosition] = useState<GL.vec3>(
    GL.vec3.fromValues(0, 0, DEFAULT_EYE_DISTANCE)
  );
  const [screenToWorldMatrix, setScreenToWorldMatrix] = useState<GL.mat4>(
    GL.mat4.create()
  );

  useEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext('webgl');
    if (gl === null) {
      console.error(
        'Failed to set up WebGL. Your browser may not support it, or you might need to update your graphics drivers if your hardware is old.'
      );
      return;
    }
    setGl(gl);

    // Add initial objects
    const axes = new Axes(gl);
    const triangle = new Triangle(
      gl,
      GL.vec3.fromValues(0.5, 0, -0.3),
      GL.vec3.fromValues(1, 0.8, 0),
      GL.vec3.fromValues(0.2, 0.3, -0.8)
    );
    triangle.setSurfaceColor(GL.vec4.fromValues(0.7, 0.5, 0.5, 1.0));
    setRenderables([axes, triangle]);
    setModels([triangle]);
  }, []);

  // FIXME: BVH construction can be slow, and the viewer freezes until it's done
  /*/ FIXME: we should cache the meshes in a smarter way, but this is better than recreating meshes every time we render
  useEffect(() => {
    if (!gl) {
      return;
    }
    setRenderableMeshes(meshes.map((meshData) => new Mesh(gl, meshData)));
  }, [gl, meshes]);
  */

  useEffect(() => {
    if (!gl) {
      return;
    }
    // FIXME: this should rebuild the graph in a smarter way. BVH construction can freeze the scene, and
    // rebuilding the whole tree obliterates our previous transforms, so we shouldn't do this
    setRenderSceneGraph(scenegraphList.map((node) => new SGNode(gl, node)));
  }, [gl, scenegraphList]);

  useEffect(() => {
    if (selectedModel !== null) {
      selectedModel.setModelMatrix(transform);
    }
  }, [selectedModel, transform]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gl) {
      return;
    }

    const model = GL.mat4.identity(GL.mat4.create());
    const eye = GL.vec3.fromValues(0, 0, DEFAULT_EYE_DISTANCE);
    let view = GL.mat4.fromTranslation(GL.mat4.create(), eye);
    // FIXME: this calculation can cause the y rotation to go beyond +-90 degrees, which is weird
    const currentRotation = [
      rotation[0] + diffRotation[0],
      rotation[1] + diffRotation[1],
    ];
    const cameraRotationTransform = GL.mat4.multiply(
      GL.mat4.create(),
      GL.mat4.fromYRotation(GL.mat4.create(), currentRotation[1]),
      GL.mat4.fromXRotation(GL.mat4.create(), currentRotation[0])
    );
    const rotatedEye = Matrix.fromMat4(cameraRotationTransform).multiplyVector(
      GL.vec4.fromValues(eye[0], eye[1], eye[2], 1)
    );
    setEyePosition(
      GL.vec3.fromValues(rotatedEye[0], rotatedEye[1], rotatedEye[2])
    );
    view = GL.mat4.multiply(GL.mat4.create(), cameraRotationTransform, view);

    // Model-view-projection time
    const viewInv = GL.mat4.invert(GL.mat4.create(), view);
    const proj = GL.mat4.perspective(
      GL.mat4.create(),
      Math.PI / 4,
      canvas.width / canvas.height,
      0.01,
      20
    );
    const viewProjection = GL.mat4.multiply(GL.mat4.create(), proj, viewInv);
    const [w, h] = [canvas.width, canvas.height];
    // prettier-ignore
    const viewport = GL.mat4.fromValues(
      w/2, 0, 0, 0,
      0, -h/2, 0, 0,
      0, 0, 1, 0,
      (w+1)/2, (h+1)/2, 0, 1
    );
    setScreenToWorldMatrix(
      GL.mat4.invert(
        GL.mat4.create(),
        GL.mat4.multiply(GL.mat4.create(), viewport, viewProjection)
      )
    );

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);

    const render = () => {
      gl.clearColor(0.7, 0.7, 0.7, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const lightDirection = GL.vec3.fromValues(view[8], view[9], view[10]); // w vector
      renderables.forEach((renderable) =>
        renderable.render(gl, viewProjection, lightDirection)
      );
      /*
      renderableMeshes.forEach((mesh) => {
        mesh.render(gl, viewProjection, lightDirection);
      });
      */
      renderSceneGraph.forEach((node) => {
        node.render(gl, viewProjection, lightDirection);
      });
    };

    render();
  }, [
    gl,
    rotation,
    diffRotation,
    transform,
    renderables,
    selectedModel,
    renderSceneGraph,
  ]);

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={(event) => {
        setClickStartPos([event.clientX, event.clientY]);
      }}
      onMouseUp={(event) => {
        if (clickStartPos === null) {
          return;
        }

        const isNormalClick =
          event.clientX === clickStartPos[0] &&
          event.clientY === clickStartPos[1];
        if (isNormalClick) {
          const boundingRect = canvasRef.current!.getBoundingClientRect();
          const clickX = event.clientX - boundingRect.x;
          const clickY = event.clientY - boundingRect.y;
          const screenToWorld = Matrix.fromMat4(screenToWorldMatrix);
          const origin = homogeneousToVec3(
            screenToWorld.multiplyVector(
              GL.vec4.fromValues(clickX, clickY, -1, 1)
            )
          );
          const end = homogeneousToVec3(
            screenToWorld.multiplyVector(
              GL.vec4.fromValues(clickX, clickY, 1, 1)
            )
          );
          const direction = GL.vec3.sub(GL.vec3.create(), end, origin);
          GL.vec3.normalize(direction, direction);
          const ray: Ray = { origin, direction };

          let minT = Infinity;
          let hitModel: Model | null = null;
          const allModels: Model[] = models.concat(renderSceneGraph);
          for (const model of allModels) {
            const hitDetails = model.hit(ray);
            if (hitDetails !== null && hitDetails.t < minT) {
              minT = hitDetails.t;
              if (isMeshHitDetails(hitDetails)) {
                hitModel = hitDetails.mesh;
              } else {
                hitModel = model;
              }
            }
          }
          setClickStartPos(null);
          if (hitModel !== null) {
            hitModel.setHighlight(0.2, GL.vec4.fromValues(0, 1.0, 0, 1.0));
            hitModel.setModelMatrix(transform);
            setSelectedModel(hitModel);
          } else {
            setSelectedModel((oldModel) => {
              oldModel?.setHighlight(0, GL.vec4.create());
              return null;
            });
          }
          return;
        }

        setClickStartPos(null);
        setRotation((rot) => [
          rot[0] + diffRotation[0],
          rot[1] + diffRotation[1],
        ]);
        setDiffRotation([0, 0]);
      }}
      onMouseMove={(event) => {
        if (clickStartPos != null) {
          // prettier-ignore
          const yRot = ((clickStartPos[0] - event.clientX) / canvasRef.current!.width) * 2*Math.PI;
          // prettier-ignore
          const xRot = ((clickStartPos[1] - event.clientY) / canvasRef.current!.height) * Math.PI;
          setDiffRotation([xRot, yRot]);
        }
      }}
      width={800}
      height={800}
    ></canvas>
  );
};

export default Viewer;
