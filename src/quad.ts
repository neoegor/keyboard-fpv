import * as T from 'three';
import type { Drone } from './drone';

export function motorSpeed(drone: Drone, motor: number): number {
    const side = motor % 2 ? 1 : -1;
    const end = motor < 2 ? -1 : 1;
    const { x, y, z } = drone.angularVelocity;
    const correction = (side * z - end * x + side * end * y) * 0.012;

    return T.MathUtils.clamp(drone.motorSpeed + correction, 0, 1);
}

export function createQuad() {
    const body = new T.Group();
    const propellers: T.Group[] = [];
    const carbon = new T.MeshLambertMaterial({ color: 0x242636 });
    const orange = new T.MeshLambertMaterial({ color: 0xff5322 });
    const silver = new T.MeshLambertMaterial({ color: 0xc3c8c8 });
    const battery = new T.MeshLambertMaterial({ color: 0x465265 });
    const cube = new T.BoxGeometry();
    const barrel = new T.CylinderGeometry(1, 1, 1, 12);

    function piece(material: T.Material, x: number, y: number, z: number,
        w: number, h: number, d: number, shape: T.BufferGeometry = cube) {
        const mesh = new T.Mesh(shape, material);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        body.add(mesh);

        return mesh;
    }

    for (const sign of [-1, 1]) {
        piece(carbon, 0, 0, 0, 0.015, 0.007, 0.232).rotation.y = sign * Math.PI / 4;
        piece(carbon, 0, 0.015 + sign * 0.013, 0, 0.048, 0.005, 0.14);
        piece(orange, sign * 0.02, 0.016, -0.05, 0.006, 0.03, 0.034);
        piece(carbon, 0, 0.047, sign * 0.021, 0.048, 0.039, 0.011);
        piece(orange, sign * 0.016, 0.012, 0.05, 0.005, 0.026, 0.005);
    }
    piece(battery, 0, 0.046, 0, 0.043, 0.032, 0.092);
    piece(silver, 0, 0.063, 0, 0.032, 0.001, 0.024);
    piece(carbon, 0, 0.019, -0.071, 0.014, 0.017, 0.014, barrel).rotation.x = Math.PI / 2;
    piece(carbon, 0, 0.037, 0.087, 0.0025, 0.068, 0.0025, barrel).rotation.x = 0.6;
    piece(orange, 0, 0.065, 0.106, 0.011, 0.014, 0.011, barrel);
    piece(new T.MeshBasicMaterial({ color: 0xff273b }), 0, 0.014, 0.071, 0.03, 0.008, 0.004);

    for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 0.08 : -0.08;
        const z = i < 2 ? -0.08 : 0.08;
        piece(carbon, x, 0.01, z, 0.015, 0.021, 0.015, barrel);
        piece(orange, x, 0.018, z, 0.0152, 0.006, 0.0152, barrel);
        piece(silver, x, 0.026, z, 0.005, 0.01, 0.005, barrel);
        const hub = new T.Group();
        hub.position.set(x, 0.024, z);
        for (let j = 0; j < 3; j++) {
            const blade = new T.Mesh(cube, i < 2 ? orange : silver);
            blade.scale.set(0.013, 0.002, 0.057);
            blade.rotation.y = j * Math.PI * 2 / 3;
            blade.translateZ(0.034);
            blade.rotateZ(0.23);
            hub.add(blade);
        }
        propellers.push(hub);
        body.add(hub);
    }

    return { body, propellers };
}
