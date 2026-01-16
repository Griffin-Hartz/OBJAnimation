import * as GL from 'gl-matrix';

//structure for tracking keyframes
export interface Frame {
    time: number;
    orderNumber: number;
    position: GL.vec3;
    rotation: GL.quat;
    scale: GL.vec3;
    matrix: GL.mat4;
}

//returns a frame representing the difference between two frames
export function difference(fr1: Frame, fr2: Frame){
    var time: number = fr2.time-fr1.time;
    var orderNumber:number = fr2.orderNumber - fr1.orderNumber;
    var position: GL.vec3 = GL.vec3.subtract(GL.vec3.create(), fr2.position, fr1.position);
    var rotation: GL.quat = GL.quat.fromValues(
        fr2.rotation[0] - fr1.rotation[0],
        fr2.rotation[1] - fr1.rotation[1],
        fr2.rotation[2] - fr1.rotation[2],
        fr2.rotation[3] - fr1.rotation[3]);
    var scale: GL.vec3 = GL.vec3.subtract(GL.vec3.create(), fr2.scale, fr1.scale);
    var matrix: GL.mat4 = GL.mat4.subtract(GL.mat4.create(), fr2.matrix, fr1.matrix);

    var newFr: Frame = {
        time,orderNumber,position,rotation,scale,matrix
    };
    return newFr;
}