import * as GL from 'gl-matrix';
import { useEffect, useState } from 'react';
import './App.css';
import MeshInput, { MeshData } from './components/MeshInput';
import Viewer from './components/Viewer';
import TransformInput from './components/TransformInput';
import { Frame } from './data/Frame';
import NumInput from './components/NumInput';
import SceneGraph, {
  SceneGraphNode,
  find,
  logGraph,
  exists,
} from './components/Scenegraph';

function App() {
  // Model matrix for the currently selected object
  const [modelMatrix, setModelMatrix] = useState<GL.mat4>(GL.mat4.create());
  //the added matrix is used every time the collective time hits 1 to avoid overflowing cubic interpolation
  //when it hits 1, the value will be added to 'addedMatrix' and time will be brought back down
  //to 0 for the purposes of cubic interpolation
  const [addedMatrix, setAddedMatrix] = useState<GL.mat4>(
    GL.mat4.fromValues(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
  );
  const [transform, setTransform] = useState<GL.mat4>(GL.mat4.create());
  let [KeyFrames, SetKeyFrame] = useState<Frame[]>([]);
  let [curFrame, SetCurFrame] = useState(0);
  let [frameRate, SetRate] = useState(100);
  let [time, SetTime] = useState(0);
  let [interpolationType, SetInterpolationType] = useState('linear');
  const [playingInterval, setPlayingInterval] = useState<ReturnType<
    typeof setInterval
  > | null>(null);
  //this is whats returned by set interval. clearing should make it stop
  const [scenegraphList, setSceneGraphList] = useState<SceneGraphNode[]>([]);
  const [parentName, setParentName] = useState<string>();
  const [selectedNode, setSelectedNode] = useState<string>();

  useEffect(() => {
    if (selectedNode !== undefined) {
      for (let i = 0; i < scenegraphList.length; i++) {
        var node = scenegraphList[i];
        if ((node.name = selectedNode)) {
          node.transform = transform;
        }
      }
    }
  }, [scenegraphList, selectedNode, transform]);

  //cycles the object through all of the stored KeyFrames
  function Play() {
    if (KeyFrames.length < 1) {
      return;
    }
    console.log(interpolationType);
    let time = 0;
    //iterates at an interval to apply interpolation through all of the added frames
    const interval = setInterval(() => {
      if (KeyFrames.length < 4 || interpolationType == 'linear') {
        LinearInterpolation(time / 1000);
      } else if (interpolationType == 'spline') {
        SplineInterpolation(time / 1000);
      }
      // Stop running the animation once it hits the time limit
      if (time + frameRate > KeyFrames[KeyFrames.length - 1].time * 1000) {
        setPlayingInterval((interval) => {
          clearInterval(interval!);
          return null;
        });
      } else {
        time += frameRate;
      }
    }, frameRate);
    setPlayingInterval(interval);
    setAddedMatrix(
      GL.mat4.fromValues(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    );
  }

  //stop playing the animation
  function Stop() {
    curFrame = KeyFrames.length;
    if (playingInterval !== null) {
      clearInterval(playingInterval);
    }
    setPlayingInterval(null);
  }

  //Perform spline interpolation, returning the modelmatrix at time 'time'
  function SplineInterpolation(time: number) {
    var roundTime = CalcRound(time);
    var nf: Frame[] = GetFourNearFrames(time);
    var fr0 = nf[0];
    var fr1 = nf[1];
    var fr2 = nf[2];
    var fr3 = nf[3];

    var newMatrix = MatrixInterpolate(fr0, fr1, fr2, fr3, roundTime);
    setModelMatrix(newMatrix);

    if (roundTime % 1 == 0 && time > 0) {
      GL.mat4.add(addedMatrix, addedMatrix, newMatrix);
    }
  }

  //rounds time off to the nearest tenth
  function CalcRound(time: number) {
    var roundTime = Math.round(time * 10) / 10;
    if (roundTime > 1) {
      if (roundTime % 1 == 0 && roundTime % 2 == 1) {
        //edge case where it can never equal one
        roundTime = 1;
      } else {
        roundTime = roundTime % 1;
      }
    }
    return roundTime;
  }

  // returns a matrix spline-interpolated from the given frames and time
  function MatrixInterpolate(
    fr0: Frame,
    fr1: Frame,
    fr2: Frame,
    fr3: Frame,
    t: number
  ) {
    var position = VecInterpolate(
      fr0.position,
      fr1.position,
      fr2.position,
      fr3.position,
      t
    );
    var trans = GL.mat4.fromTranslation(GL.mat4.create(), position);
    //var rotation = QuatInterpolate(fr0.rotation, fr1.rotation, fr2.rotation, fr3.rotation, t);
    //not sure how to do rotation bc can't convert between euler and quat
    var scale = VecInterpolate(fr0.scale, fr1.scale, fr2.scale, fr3.scale, t);
    var fromScale = GL.mat4.fromScaling(GL.mat4.create(), scale);
    var interp = GL.mat4.multiply(GL.mat4.create(), trans, fromScale);
    return interp;
  }

  //returnes a vector created from Spline interpolation
  function VecInterpolate(
    v0: GL.vec3,
    v1: GL.vec3,
    v2: GL.vec3,
    v3: GL.vec3,
    t: number
  ) {
    var xi = CubicInterpolate(v0[0], v1[0], v2[0], v3[0], t);
    var yi = CubicInterpolate(v0[1], v1[1], v2[1], v3[1], t);
    var zi = CubicInterpolate(v0[2], v1[2], v2[2], v3[2], t);
    return GL.vec3.fromValues(xi, yi, zi);
  }

  //algorithm sourced from http://paulbourke.net/miscellaneous/interpolation/
  //could do hermite interpolation if we want to be *fancy*
  function CubicInterpolate(
    y0: number,
    y1: number,
    y2: number,
    y3: number,
    mu: number
  ) {
    var a0, a1, a2, a3, mu2;
    mu2 = mu * mu;
    a0 = y3 - y2 - y0 + y1;
    a1 = y0 - y1 - a0;
    a2 = y2 - y0;
    a3 = y1;
    return a0 * mu * mu2 + a1 * mu2 + a2 * mu + a3;
  }

  //got tired of writing this out so many times
  function nv3() {
    return GL.vec3.create();
  }

  //execute linear interpolation between the nearest frames at the given time
  function LinearInterpolation(time: number) {
    //get nearest two frames
    var nf: Frame[] = GetNearFrames(time);
    var fr1: Frame = nf[0];
    var fr2: Frame = nf[1];
    //lerping
    var u: number = 1;
    //if not the last frame, behave normally
    if (fr1 != fr2) {
      u = (time - fr1.time) / (fr2.time - fr1.time);
    }
    //establishing variables
    var interPosition: GL.vec3 = nv3();
    var interScale: GL.vec3 = nv3();
    var interRotation: GL.quat = GL.quat.create();
    var T2: GL.vec3 = nv3();
    var T1: GL.vec3 = nv3();

    //p = u*T2.p + u*T1.p
    //position
    GL.vec3.scale(T2, fr2.position, u);
    GL.vec3.scale(T1, fr1.position, 1 - u);
    GL.vec3.add(interPosition, T2, T1);
    //scale
    GL.vec3.scale(T2, fr2.scale, u);
    GL.vec3.scale(T1, fr1.scale, 1 - u);
    GL.vec3.add(interScale, T2, T1);

    //rotation
    GL.quat.slerp(interRotation, fr1.rotation, fr2.rotation, u);

    var newModel: GL.mat4 = GL.mat4.create();
    GL.mat4.fromRotationTranslationScale(
      newModel,
      interRotation,
      interPosition,
      interScale
    );
    setTransform(newModel);
  }

  //get the two frames nearest in time to the given time value
  function GetNearFrames(time: number) {
    let i = 0;
    while (i < KeyFrames.length && KeyFrames[i].time <= time) {
      ++i;
    }
    if (i == KeyFrames.length) {
      //edge case where we're in the last segment of time
      return [KeyFrames[i - 1], KeyFrames[i - 1]];
    } else {
      return [KeyFrames[i - 1], KeyFrames[i]];
    }
  }

  //get the four frames nearest in time to the given time value
  function GetFourNearFrames(time: number) {
    var nearFrames = GetNearFrames(time);
    var fr1 = nearFrames[0];
    var fr2 = nearFrames[1];
    if (fr2.orderNumber < KeyFrames.length - 1) {
      var fr3 = KeyFrames[fr2.orderNumber + 1];
    } else {
      var fr3 = fr2;
    }
    if (fr1.orderNumber > 0) {
      var fr0 = KeyFrames[fr1.orderNumber - 1];
    } else {
      var fr0 = fr1;
    }
    return [fr0, fr1, fr2, fr3];
  }

  //Saves a frame to the deck with the current data entered into the parameters
  function AddFrame() {
    //initializers
    var position: GL.vec3 = nv3();
    var scale: GL.vec3 = nv3();
    var rotation: GL.quat = GL.quat.create();
    var newMat: GL.mat4 = transform;
    //apply true PRS values
    GL.mat4.getScaling(scale, newMat);
    GL.mat4.getTranslation(position, newMat);
    GL.mat4.getRotation(rotation, newMat);
    //make a matrix clone so it doesn't reference and change with the model matrix
    let matClone: GL.mat4 = GL.mat4.clone(newMat);
    //make and add the new frame
    let newFr: Frame = {
      time,
      orderNumber: KeyFrames.length,
      position,
      rotation,
      scale,
      matrix: matClone,
    };
    var replace = false;
    for (var i = 0; i < KeyFrames.length; i++) {
      if (KeyFrames[i].time == time) {
        replace = true;
        KeyFrames[i] = newFr;
      }
    }
    if (replace == false) {
      SetKeyFrame((KeyFrames) => KeyFrames.concat(newFr));
    }
    //TODO: PREVENT USER FROM ADDING MULTIPLE FRAMES AT THE SAME TIME
    KeyFrames.sort((a, b) => {
      if (a.time > b.time) return 1;
      else return -1;
    });
    //make sure order numbers are correct
    for (let i = 0; i < KeyFrames.length; i++) {
      KeyFrames[i].orderNumber == i;
    }
  }

  //Snaps the object to the data at a given frame
  function SnapToFrame(num: number) {
    if (curFrame < KeyFrames.length) {
      var data: Frame = KeyFrames[num];
      var newMat: GL.mat4 = data.matrix;
      setTransform(newMat);
      //debugging
      console.log('SNAPPING TO FRAME: ' + num);
      curFrame++;
    }
  }

  //the app's ui
  return (
    <>
      <Viewer transform={transform} scenegraphList={scenegraphList} />
      <SceneGraph scenegraphList={scenegraphList} />
      <label>
        Parent Name:
        <input
          name="parent-name-input"
          onChange={(event) => setParentName(event.target.value)}
        />
      </label>
      <MeshInput
        onMeshLoad={(meshData: MeshData, nodeName) => {
          var newNode: SceneGraphNode = {
            name: nodeName,
            mesh: meshData,
            children: [],
            transform: transform,
          };

          if (parentName === undefined || parentName == '') {
            for (let i = 0; i < scenegraphList.length; i++) {
              var node = scenegraphList[i];
              if (node.name === nodeName) {
                nodeName = nodeName.concat('-copy');
                newNode.name = nodeName;
              }
            }
            setSceneGraphList((oldList) => oldList.concat(newNode));
          } else {
            var parentExist = false; //assume parent doesn't exist until found
            for (let i = 0; i < scenegraphList.length; i++) {
              var node = scenegraphList[i];
              var holdKids: SceneGraphNode[] = [];
              if (node.name == parentName) {
                node.children.push(newNode);
                parentExist = true;
                setSceneGraphList(scenegraphList.slice());
              }
              //check if node has children & if parentName is one of these children.
              else if (node.children.length > 0 && exists(node, parentName)) {
                var child = find(node, parentName);
                child.children.push(newNode);
                parentExist = true;
                setSceneGraphList(scenegraphList.slice());
              }
            }

            //If this runs: parent did not exist
            if (!parentExist) {
              newNode.name = parentName;
              setSceneGraphList((oldList) => oldList.concat(newNode));
            }
          }
          //setMeshes((oldMeshes)=>oldMeshes.concat(meshData));
        }}
      ></MeshInput>

      <fieldset>
        <legend>Interpolation type</legend>
        <div>
          <input
            type="radio"
            id="linear"
            name="interpolation"
            value="linear"
            checked={interpolationType === 'linear'}
            onChange={() => {
              SetInterpolationType('linear');
            }}
          ></input>
          <label>Linear</label>
        </div>
        <div>
          <input
            type="radio"
            id="spline"
            name="interpolation"
            value="spline"
            checked={interpolationType === 'spline'}
            onChange={() => {
              SetInterpolationType('spline');
            }}
          ></input>
          <label>Spline</label>
        </div>
      </fieldset>
      <button type="button" onClick={Play}>
        Play
      </button>
      <button type="button" onClick={Stop}>
        Stop
      </button>
      <button type="button" onClick={AddFrame}>
        Add Frame
      </button>
      <p>
        <NumInput name={'TimeLen'} onChange={SetTime} />
        {'time: '}
        {time}
      </p>
      <TransformInput onChange={setTransform} />
      <p>
        {'frames: '}
        {KeyFrames.length}
      </p>
      <p>Frame Selection</p>
      <NumInput name={'frameNo'} onChange={SnapToFrame} />
      <p>FrameRate: {frameRate}</p>
      <NumInput name={'frameRate'} onChange={SetRate} />
    </>
  );
}

export default App;
