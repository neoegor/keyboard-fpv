import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import palette from '../assets/ironworks/palette.json';
import mapUrl from '../assets/ironworks/ironworks.glb?url';
import { createYard } from './yard';

const PAINT = new Map(Object.entries(palette).map(([name, hex]) => [`Cargo.${name}`, new T.Color(hex)]));
PAINT.set('Mill orange', new T.Color(palette.orange));
PAINT.set('Mill teal', new T.Color(palette.ocean));
PAINT.set('Safety paint', new T.Color(palette.yellow));

export type Ironworks = ReturnType<typeof prepareIronworks>;

export async function loadIronworks(): Promise<Ironworks> {
    const { scene } = await new GLTFLoader().loadAsync(mapUrl);

    return prepareIronworks(scene);
}

function prepareIronworks(scene: T.Object3D) {
    // Bake static transforms once, using the same triangles for physics and rendering.
    scene.updateMatrixWorld(true);
    const vertices: number[] = [];
    const colours: number[] = [];
    const point = new T.Vector3();
    scene.traverse(obj => {
        if (!(obj instanceof T.Mesh)) return;
        const { geometry, material } = obj;
        const colour = PAINT.get(material.name) ?? material.color;
        const positions = geometry.getAttribute('position');
        const count = geometry.index?.count ?? positions.count;
        for (let i = 0; i < count; i++) {
            const index = geometry.index ? geometry.index.getX(i) : i;
            point.fromBufferAttribute(positions, index).applyMatrix4(obj.matrixWorld);
            vertices.push(point.x, point.y, point.z);
            colours.push(colour.r, colour.g, colour.b);
        }
    });

    const positions = new Float32Array(vertices);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }));
    mesh.castShadow = mesh.receiveShadow = true;
    const lines = new T.LineSegments(new T.EdgesGeometry(geometry, 42),
        new T.LineBasicMaterial({ color: 0x181e2a, transparent: true, opacity: 0.65 }));

    return { mesh, lines, yard: createYard(positions) };
}
