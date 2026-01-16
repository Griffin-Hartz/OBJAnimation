import * as React from 'react';

//This component places an inputfield that takes numeric input

interface Props extends React.PropsWithChildren {
       name: string;
       onChange(num: number): void;
     } 

const NumInput: React.FunctionComponent<Props> = (props) => {
       return <input onChange = {event => props.onChange(Number(event.target.value))} type="number" name = {props.name}
              min="-360" max="360"></input>
};

export default NumInput;