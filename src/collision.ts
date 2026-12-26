import { Vector3 } from 'three';
import type { Drone } from './drone';
import type { World } from './world';
import { nearby, RADIUS } from './yard';

const UP = new Vector3(0, 1, 0);
const normal = new Vector3();

function contact(drone: Drone, n: Vector3, depth: number): void {
    drone.position.addScaledVector(n, depth);
    const inward = drone.velocity.dot(n);
    if (inward >= 0) return;

    drone.velocity.addScaledVector(n, -inward);
    const speed = drone.velocity.length();
    if (speed > 0) drone.velocity.multiplyScalar(Math.max(0, 1 + 0.35 * inward / speed));
}

export function moveDrone(world: World, dt: number): void {
    const { drone, yard, groundY } = world;
    const { position, velocity } = drone;
    // Keep each step shorter than the radius so the centre cannot cross a thin face.
    const steps = Math.max(1, Math.ceil(velocity.length() * dt / (RADIUS * 0.75)));
    for (let i = 0; i < steps; i++) {
        position.addScaledVector(velocity, dt / steps);
        for (const face of nearby(yard, position)) {
            face.closestPointToPoint(position, normal);
            normal.subVectors(position, normal);
            const distance = normal.length();
            if (distance >= RADIUS || distance === 0) continue;
            contact(drone, normal.divideScalar(distance), RADIUS - distance);
        }
        const depth = groundY + 0.04 - position.y;
        if (depth > 0) contact(drone, UP, depth);
    }
}
