import { Box3, Ray, Triangle, Vector3 } from 'three';

const CELL = 3;
export const RADIUS = 0.14;
export type Yard = Map<number, Triangle[]>;

function key(x: number, y: number, z: number): number {
    return x + 4096 * (y + 4096 * z);
}

export function createYard(vertices: Float32Array): Yard {
    const yard: Yard = new Map();
    const bounds = new Box3();
    for (let i = 0; i < vertices.length; i += 9) {
        const face = new Triangle();
        face.a.fromArray(vertices, i);
        face.b.fromArray(vertices, i + 3);
        face.c.fromArray(vertices, i + 6);
        // Pad cells by the drone radius so contact tests only need the centre cell.
        bounds.makeEmpty().expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c);
        bounds.expandByScalar(RADIUS);
        const min = bounds.min.divideScalar(CELL).floor();
        const max = bounds.max.divideScalar(CELL).floor();
        for (let x = min.x; x <= max.x; x++) {
            for (let y = min.y; y <= max.y; y++) {
                for (let z = min.z; z <= max.z; z++) {
                    const id = key(x, y, z);
                    const faces = yard.get(id);
                    if (faces) faces.push(face);
                    else yard.set(id, [face]);
                }
            }
        }
    }

    return yard;
}

const EMPTY: Triangle[] = [];

export function nearby(yard: Yard, p: Vector3): Triangle[] {
    return yard.get(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL))) ?? EMPTY;
}

const hit = new Vector3();
const sample = new Vector3();

export function rayDistance(yard: Yard, ray: Ray, limit: number): number {
    let previous = EMPTY;
    for (let d = 0; d <= limit; d += RADIUS) {
        const faces = nearby(yard, ray.at(d, sample));
        if (faces === previous) continue;
        previous = faces;
        for (const { a, b, c } of faces) {
            if (ray.intersectTriangle(a, b, c, false, hit)) limit = Math.min(limit, hit.distanceTo(ray.origin));
        }
    }

    return limit;
}
