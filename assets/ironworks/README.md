# Ironworks

Edit `palette.json` to recolour containers and matching yard paint in game. The keys follow the original Blender names: `orange` controls `Cargo.orange` and `Mill orange`, `ocean` controls `Cargo.ocean` and `Mill teal`, and `yellow` controls `Cargo.yellow` and `Safety paint`. Reload the page after saving. No Blender export is needed. The game's overrides do not change the Blender viewport.

## Editing the layout

Open `ironworks.blend` in Blender. Collections separate the cranes, freight, towers, skybridge, loading bays and perimeter. The overview camera is for preview only. Exit camera view with Numpad 0. The game adds the sky, pavement, lights and outlines.

1. Move or edit the mesh objects and save the `.blend`. Copies of a container colour share mesh data. Make a single-user copy before changing the shape of only one.
2. Export glTF 2.0 as `ironworks.glb` in this directory. Use **GLB**, **+Y Up**, **Apply Modifiers** and materials. Export the entire scene without cameras or lights. Use solid material colours; the game does not load texture maps for the yard.
3. Reload the game. Rendering and collisions both follow the exported mesh. Blender Z is altitude and the world origin is directly under spawn.

## Regenerating the original scene

`build.py` rebuilds the scene from scratch, including both cranes from `../crane/crane.blend`. **It overwrites the `.blend`, `.glb` and preview here, including manual edits.** Save a copy first. Run from the repository root:

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P assets/ironworks/build.py
```
