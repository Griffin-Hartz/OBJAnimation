import React, { ReactComponentElement, ReactElement } from 'react';
import {mat4, vec3} from 'gl-matrix'
import { MeshData } from '../components/MeshInput';
import Renderable from '../gl/Renderable'
import TransformInput from './TransformInput';
import SGNode from '../gl/SceneGraphRend';

//mat4.fromRotation()

export interface SceneGraphNode{
    name: string;
    mesh: MeshData;
    children: SceneGraphNode[];
    transform: mat4;
}


interface Props extends React.PropsWithChildren{
    scenegraphList: SceneGraphNode[];
}

// Despite bing called 'find' this is actually a 'get' function.
export function find(root:SceneGraphNode, targetName:string):any{
    if(root.name == targetName){
        return root;
    }
    if (root.children.length == 0){
        return root;
    }
    else{
        for(let i = 0; i < root.children.length; i++){
            return find(root.children[i], targetName)
        }   
    }
}
// This one actually 'finds' things in the given tree.
export function exists(root:SceneGraphNode, targetName:string):boolean{
    if (targetName == root.name){
        return true;
    }
    else{
        for(let i = 0; i < root.children.length; i++){
            return exists(root.children[i], targetName);
        }
    }
    return false;
}

export function getMesh(gl:WebGLRenderingContext, root:SceneGraphNode):SGNode[]{
    var renderableList:SGNode[] = [];

    if (root.children.length == 0){
        renderableList.push(new SGNode(gl, root));
        return renderableList;
    }
    else{
        for(let i = 0; i<root.children.length; i++){
        return renderableList.concat(getMesh(gl,root.children[i]));
        }
    }

    return renderableList;
}

export function logGraph(root:SceneGraphNode){
    if (root.children.length == 0){
        console.log(root);
    }
    else{
        for(let i =0; i<root.children.length; i++){
            let node = root.children[i];
            console.log(root);
            logGraph(node);
        }
    }
}

function rend(list:SceneGraphNode[]):ReactElement{
    
    return(
        <>
        <ul>
            {list.map((node)=>(
                <li>
                {node.name}
                {node.children.length > 0 && rend(node.children)}
                </li>
            ))}
        </ul>
        </>
    )
}

const SceneGraph: React.FunctionComponent<Props> = (props) => {
    let nodeList = props.scenegraphList
    let len: number | undefined
    
    return rend(nodeList);
}

export default SceneGraph;

