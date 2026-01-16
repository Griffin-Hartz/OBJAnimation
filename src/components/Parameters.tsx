import * as GL from 'gl-matrix';
import React, { useState } from 'react';
import Vec3Input from './Vec3Input';

//This component is a container for three vector variables which will present position rotation and scale

interface Props extends React.PropsWithChildren {
  name: string;
  init: number;
  onChange(vec3: GL.vec3): void;
}

const Parameters: React.FunctionComponent<Props> = (props) => {
  const { onChange } = props;

  const [vec, setVec] = useState<GL.vec3>(GL.vec3.fromValues(0, 0, 0));

  React.useEffect(() => {
    onChange(GL.vec3.fromValues(vec[0], vec[1], vec[2]));
  }, [onChange, vec]);

  return (
    <>
      <p>
        {props.name}:
        <Vec3Input onChange={setVec} name={props.name} init={props.init} />
      </p>
    </>
  );
};
export default Parameters;
