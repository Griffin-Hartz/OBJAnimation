import * as GL from 'gl-matrix';
import React from 'react';
import { useState } from 'react';
import Input from './NumInput';

//This component is a wrapper that takes three inputs from UI

interface Props extends React.PropsWithChildren {
  onChange(vec3: GL.vec3): void;
  name: string;
  init: number;
}

export const Vec3Input: React.FunctionComponent<Props> = (props) => {
  const { onChange, name, init } = props;
  const [x, setX] = useState(props.init);
  const [y, setY] = useState(props.init);
  const [z, setZ] = useState(props.init);
  //establishes vbles with initial values of one

  React.useEffect(() => {
    onChange(GL.vec3.fromValues(x, y, z));
  }, [onChange, x, y, z]);

  return (
    <>
      <Input onChange={setX} name="x" />
      <Input onChange={setY} name="y" />
      <Input onChange={setZ} name="z" />
    </>
  );
};

export default Vec3Input;
