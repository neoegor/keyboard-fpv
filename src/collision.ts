import { Box3, Vector3 } from 'three';
import type { Drone } from './drone';
import type { World } from './world';

const RADIUS = 0.14;
const UP = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);
const local = new Vector3();
const normal = new Vector3();
const brace = new Box3();
const origin = new Vector3();

function contact(drone: Drone, n: Vector3, depth: number): void {
    drone.position.addScaledVector(n, depth);
    const inward = drone.velocity.dot(n);
    if (inward >= 0) return;

    drone.velocity.addScaledVector(n, -inward);
    const speed = drone.velocity.length();
    if (speed > 0) drone.velocity.multiplyScalar(Math.max(0, 1 + 0.35 * inward / speed));
}

function resolveBox(drone: Drone, centre: Vector3, box: Box3, angle = 0): void {
    box.clampPoint(centre, normal);
    normal.subVectors(centre, normal);
    const distance = normal.length();
    if (distance >= RADIUS || distance === 0) return;

    normal.divideScalar(distance);
    if (angle) normal.applyAxisAngle(Z_AXIS, angle);
    contact(drone, normal, RADIUS - distance);
}

export function moveDrone(world: World, dt: number): void {
    const { drone, yard, groundY } = world;
    const { position, velocity } = drone;
    // Keep each step shorter than the radius so the centre cannot cross a thin face.
    const steps = Math.max(1, Math.ceil(velocity.length() * dt / (RADIUS * 0.75)));
    for (let i = 0; i < steps; i++) {
        position.addScaledVector(velocity, dt / steps);
        for (const box of yard.solids) {
            if (position.x < box.min.x - RADIUS || position.x > box.max.x + RADIUS) continue;
            resolveBox(drone, position, box);
        }
        for (const part of yard.braces) {
            if (Math.abs(position.z - part.centre.z) > part.size.z / 2 + RADIUS) continue;
            local.subVectors(position, part.centre).applyAxisAngle(Z_AXIS, -part.angle);
            brace.setFromCenterAndSize(origin, part.size);
            resolveBox(drone, local, brace, part.angle);
        }
        const depth = groundY + 0.04 - position.y;
        if (depth > 0) contact(drone, UP, depth);
    }
}
