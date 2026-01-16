import * as React from 'react';
import * as GL from 'gl-matrix';
import { useState } from 'react';
import Parameters from './Parameters';

//This component keeps track of the matrix composed from position, rotation, and scale to be applied to the model

const MOVE_SCALE = 0.1; //translation/scaling mod value bc units are very large

interface Props extends React.PropsWithChildren {
  onChange(mat4: GL.mat4): void;
}

//convert degrees to radians
function toRadians(angle: number) {
  let ang = angle * (Math.PI / 180);
  return angle * (Math.PI / 180);
}

const TransformInput: React.FunctionComponent<Props> = ({ onChange }) => {
  //update position, rotation, scale
  let [p, setP] = useState(GL.vec3.fromValues(1, 1, 1));
  let [r, setR] = useState(GL.vec3.fromValues(1, 1, 1));
  let [s, setS] = useState(GL.vec3.fromValues(1, 1, 1));

  // Build transformation matrix from given position, rotation, and scale
  React.useEffect(() => {
    const rotation = GL.quat.fromEuler(GL.quat.create(), r[0], r[1], r[2]);
    const transform = GL.mat4.fromRotationTranslationScale(
      GL.mat4.create(),
      rotation,
      p,
      s
    );
    onChange(transform);
  }, [onChange, p, r, s]);

  return (
    <>
      <Parameters name={'position'} onChange={setP} init={0} />
      <Parameters name={'rotation'} onChange={setR} init={0} />
      <Parameters name={'scale'} onChange={setS} init={1} />
    </>
  );
};
export default TransformInput;
