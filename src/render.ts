import * as T from 'three';
import { createQuad, motorSpeed } from './quad';
import { addScenery } from './scenery';
import { createPavement } from './pavement';
import type { World } from './world';
import type { Rates } from './rates';

export enum CameraMode {
    FPV,
    CHASE,
    SPECTATOR,
}

export type WorldRenderer = {
    scene: T.Scene;
    ground: T.Mesh;
    camera: T.PerspectiveCamera;
    quad: ReturnType<typeof createQuad>;
    shadow: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>;
    mode: CameraMode;
};

export function createWorldRenderer(world: World): WorldRenderer {
    const scene = new T.Scene();
    addScenery(scene, world.yard);
    const camera = new T.PerspectiveCamera(85, 1, 0.035, 450);
    const ground = createPavement();
    scene.add(ground);
    const quad = createQuad();
    const shadow = new T.Mesh(new T.CircleGeometry(0.14, 16),
        new T.MeshBasicMaterial({ color: 0x141629, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(quad.body, shadow);

    return { scene, ground, camera, quad, shadow, mode: CameraMode.FPV };
}

const behind = new T.Vector3();
const ray = new T.Ray();
const hit = new T.Vector3();

export function drawWorld(view: WorldRenderer, world: World, renderer: T.WebGLRenderer, rates: Rates): void {
    const { camera, quad, mode } = view;
    const { position, orientation } = world.drone;
    quad.body.position.copy(position);
    quad.body.quaternion.copy(orientation);
    quad.body.visible = mode !== CameraMode.FPV;
    view.shadow.visible = quad.body.visible;
    if (view.shadow.visible) {
        let floor = world.groundY;
        for (const { min, max } of world.yard.solids) {
            if (position.x < min.x || position.x > max.x || position.z < min.z || position.z > max.z) continue;
            if (max.y < position.y) floor = Math.max(floor, max.y);
        }
        view.shadow.position.set(position.x, floor + 0.006, position.z);
        view.shadow.material.opacity = 0.6 / (1 + 0.4 * (position.y - floor));
    }
    let fov = rates.fov;
    switch (mode) {
        case CameraMode.FPV:
            camera.quaternion.copy(orientation);
            camera.position.copy(position);
            camera.translateY(0.03);
            camera.rotateX(T.MathUtils.degToRad(rates.cameraTiltDegrees));
            break;
        case CameraMode.CHASE: {
            behind.set(0, 0, 1).applyQuaternion(orientation);
            behind.y = 0;
            behind.normalize().multiplyScalar(0.95);
            behind.y = 0.33;
            ray.set(position, behind.normalize());
            let distance = 1;
            for (const box of world.yard.solids) {
                if (ray.intersectBox(box, hit)) distance = Math.min(distance, position.distanceTo(hit) - 0.04);
            }
            camera.position.copy(position).addScaledVector(behind, Math.max(0.1, distance));
            camera.lookAt(position);
            camera.rotateX(0.12);
            fov = 62;
            break;
        }
        case CameraMode.SPECTATOR:
            camera.position.set(-4, 3.5, 5);
            camera.lookAt(position);
            fov = T.MathUtils.clamp(200 / camera.position.distanceTo(position), 3, 60);
            break;
    }
    const aspect = renderer.domElement.clientWidth / renderer.domElement.clientHeight;
    if (camera.aspect !== aspect || camera.fov !== fov) {
        camera.aspect = aspect;
        camera.fov = fov;
        camera.updateProjectionMatrix();
    }
    view.ground.position.set(Math.round(camera.position.x), world.groundY, Math.round(camera.position.z));
    renderer.render(view.scene, camera);
}

export function spinProps(view: WorldRenderer, world: World, dt: number): void {
    for (let i = 0; i < 4; i++) {
        const sign = i === 1 || i === 2 ? -1 : 1;
        view.quad.propellers[i].rotation.y += sign * motorSpeed(world.drone, i) * dt * 78;
    }
}
