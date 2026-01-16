# Web mesh animator (slap chop)
- Members: Griffin Hartz, Tucker Moore, Rory Swift
- Link: https://github.com/csci480-22f/fp-hartzg_mooret25_swiftr2

## Summary
Goals we achieved that are included in the application are:
- Model viewer capable of rendering imported OBJ triangle meshes
- Object transformations (translation, rotation, scale)
- Animation with linear interpolation
- (partially) animation via spline interpolation
   - Spline interpolation was not present in our original goals, but was added in response to feedback on milestone 1.
   - Rotation does not work with spline interpolation, and there is a bug where the mesh is temporatily misplaced at time = 1.
- (partially) hierarchical transforms with a scene graph

Goals that were not completed are:
- Mesh editing

- The UI is primitive, in favor of focusing on the elements more relevant to graphics we let the UI's form follow it's functions.  

- The animation timeline was scrapped from our goals, as was image and video exporting. 

## Results

### Running the code
`README.md` contains instructions for setting up a development environment and running the project.

### Instructions
Start by loading an obj file in by clicking 'choose file.' By default, there should be a triangle in the scene, affectionately dubbed the 'Tucker Triangle.' 
You can adjust it's position, rotation, and scale along x, y, and z axes by clicking on it in the
viewer and changing the respective number input boxes next to them in the ui.

### Parent and Child Objects
You can add children to a loaded object by entering in the name of the target parent object into the blank text box.
Leaving the text box blank will load the object in as a parent.
Providing the box a name that does not yet exist in the scene graph will create a new parent in the scene graph with that name. (note: child objects cannot be given uniqe names)
You can add children to children by entering the name of the target child into the text box. (note: if there are multiple objects by the same target name the new child is added to all objects sharing this name)
There is no remove functionality, refresh the page to remove all objects from the scene. 

### Keyframing
To add frames, select an object in the scene by clicking on it (it should turn green), then set the parameters of position, rotation, and scale to what you want, then
iterate time counter above them to when you want that frame to appear, in seconds. When all parameters are to what you want, click 'Add Frame.' The visible frames counter should increment, showing that you have added one. 
When you have added all the frames that you want, toggle either linear or spline interpolation and press 'Play.' If you select spline interpolation you will need at least four keyframes. You can press 'Stop' during the animation to freeze it in place, but hitting play again will start it from the beginning. 
You can adjust the framerate at the bottom to affect the smoothness of the animation. Lower numbers are smoother. 

## Code Guide

Our project is a React application, so our code is broken into a few component classes:
- `App.tsx` glues everything together, including the viewer, animator, and inputs
- `Viewer.tsx` contains our rendering logic
- `Scenegraph.tsx` displays the current mesh hierarchy
- Anything else in the `src/components` folder, mostly inputs

### Viewer
Our viewer uses WebGL to render our scene, and we have a few wrapper classes in `src/gl` to
help simplify the viewer, most notably:
- `Mesh.ts` takes mesh data and transforms it into a `Renderable` object
- `SceneGraphRend.ts` takes the root of a scenegraph and makes it `Renderable`

These classes are mostly glue between our model (OBJ meshes, the scene graph, etc.) and WebGL,
but they also contain additional logic to make things easier in the viewer. For example, most
renderable objects are `Hittable`, which simplifies our object selection logic in the viewer.
These classes usually don't do much math themselves, reaching out to the classes in `src/gfx`
instead. Some important example classes:
- `AABB.ts` handles BVH construction and AABB ray-intersection logic
- `Triangle.ts` contains ray-triangle intersection logic for triangles

Instances of these classes are kept internally by our WebGL wrapper classes (for example, `Mesh` keeps
and an `AABB` representing the BVH for that mesh), which allows us to separate our graphics logic
from our rendering logic.

### Animation
The root `App.tsx` component contains all of our animation logic. Ideally this would be in a separate
component, but for time's sake we left the logic there. It handles adding keyframes, interpolating between them, and providing the result to the `Viewer` so it can transform the selected object appropriately. As a result of our design, only the currently selected object can be animated.
