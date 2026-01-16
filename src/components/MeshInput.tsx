import * as React from 'react';
import * as GL from 'gl-matrix';
import internal from 'stream';
//import { parse } from 'node:path/win32';
interface Props extends React.PropsWithChildren {
    onMeshLoad(mesh:MeshData, nodeName:string): void;
}

export interface MeshTriData{
    position: number[];
    normals: number[];
    uvs?: number[];
}

export interface MeshData{
    position: GL.vec3[];
    normals: GL.vec3[];
    uvs?: GL.vec3[];
    faces: MeshTriData[];
}

async function readObj(file:File):Promise<MeshData>{
    const contents = await file.text();
    var lines = contents.split('\n', contents.length);
    
    var vecs:GL.vec3[] = [];
    var uvs: GL.vec3[] = [];
    var norms: GL.vec3[] = [];
    var faceList: MeshTriData[] = [];

    const m:MeshData = {
        position: vecs,
        normals: norms,
        uvs: uvs,
        faces: faceList
    }

    

    for(let i = 0; i< lines.length; i++){
        var tokens = lines[i].split(" ", lines[i].length);
        if (tokens[0] == "v"){
            var vec = GL.vec3.create();
            vec[0] = parseFloat(tokens[1]);
            vec[1] = parseFloat(tokens[2]);
            vec[2] = parseFloat(tokens[3]);
            vecs.push(vec);
        }
        else if(tokens[0] == "vt"){
            var uv = GL.vec3.create();
            uv[0] = parseFloat(tokens[1]);
            uv[1] = parseFloat(tokens[2]);
            uv[2] = parseFloat(tokens[3]);
            uvs.push(uv);
        }
        else if(tokens[0] == "vn"){
            var norm = GL.vec3.create();
            norm[0] = parseFloat(tokens[1]);
            norm[1] = parseFloat(tokens[2]);
            norm[2] = parseFloat(tokens[3]);
            norms.push(norm);
        }
        else if(tokens[0] == "f"){
            var triPoints = [];
            var triUvs = [];
            var triNorms = [];
            
            for(let i = 1; i<tokens.length; i++){
                tokens[i] = tokens[i].trim();
                var indices = tokens[i].split('/', tokens[i].length)
                
                if (indices.length == 3){
                    triNorms.push(parseInt(indices[2]));
                }
                if(indices.length >= 2 && indices[2] != ""){
                    triUvs.push(parseInt(indices[1]));
                }
                if(indices.length >= 1){
                    triPoints.push(parseInt(indices[0]));
                }
                else{
                    console.log("ERROR! Face vertex could not be parsed");
                }
            }
            const tri:MeshTriData = {
                position: triPoints,
                normals: triNorms,
                uvs: triUvs
            }
            faceList.push(tri);
        }
    }
    
    // FIXME: do normal estimations when necessary

    return m;
}

const MeshInput: React.FunctionComponent<Props> = (props) => {
    const onFilePicked = async (fileList: FileList | null) => {
        const file = fileList?.item(0);
        if (!file){
            return;
        }
        const mesh = await readObj(file);
        props.onMeshLoad(mesh, file.name);
        
    }
    return <input type="file" id="OBJFile" name="OBJFile" accept=".obj" onInput={(event) => onFilePicked(event.currentTarget.files)}></input>
}

export default MeshInput;