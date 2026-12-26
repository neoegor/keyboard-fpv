import { MathUtils, Quaternion, Vector3 } from 'three';
import type { Sticks } from './sticks';
import { rateDegrees, type Rates } from './rates';

const GRAVITY = 9.81;
const MAX_THRUST_ACCELERATION = 4 * GRAVITY;
const MOTOR_TIME_CONSTANT = 0.045;
const RATE_TIME_CONSTANT = 0.035;
const LINEAR_DRAG = 0.18;
const QUADRATIC_DRAG = 0.045;
const VERTICAL_DRAG = 0.035;

export type Drone = {
    position: Vector3;
    velocity: Vector3;
    orientation: Quaternion;
    angularVelocity: Vector3;
    motorSpeed: number;
};

export function createDrone(groundY: number): Drone {
    return {
        position: new Vector3(0, groundY + 2, 0),
        velocity: new Vector3(),
        orientation: new Quaternion(),
        angularVelocity: new Vector3(),
        motorSpeed: 0.5,
    };
}

export function motorSpeed(drone: Drone, motor: number): number {
    const side = motor % 2 ? 1 : -1;
    const end = motor < 2 ? -1 : 1;
    const { x, y, z } = drone.angularVelocity;
    const correction = (side * z - end * x + side * end * y) * 0.012;

    return MathUtils.clamp(drone.motorSpeed + correction, 0, 1);
}

const rotationAxis = new Vector3();
const deltaRotation = new Quaternion();
const targetRate = new Vector3();

function updateOrientation(drone: Drone, sticks: Sticks, rates: Rates, dt: number): void {
    targetRate.set(
        MathUtils.degToRad(rateDegrees(sticks.pitch, rates.pitch)),
        MathUtils.degToRad(-rateDegrees(sticks.yaw, rates.yaw)),
        MathUtils.degToRad(-rateDegrees(sticks.roll, rates.roll)),
    );
    drone.angularVelocity.lerp(targetRate, 1 - Math.exp(-dt / RATE_TIME_CONSTANT));

    const speed = drone.angularVelocity.length();
    if (speed === 0) return;

    rotationAxis.copy(drone.angularVelocity).divideScalar(speed);
    deltaRotation.setFromAxisAngle(rotationAxis, speed * dt);

    // Post-multiplication applies the rotation in the drone's local frame.
    drone.orientation.multiply(deltaRotation).normalize();
}

const thrustDirection = new Vector3();

export function updateVelocities(drone: Drone, sticks: Sticks, rates: Rates, dt: number): void {
    updateOrientation(drone, sticks, rates, dt);

    drone.motorSpeed = MathUtils.damp(drone.motorSpeed, sticks.throttle, 1 / MOTOR_TIME_CONSTANT, dt);
    const thrust = MAX_THRUST_ACCELERATION * drone.motorSpeed ** 2;
    thrustDirection.set(0, 1, 0).applyQuaternion(drone.orientation);

    // The frame presents more area moving flat-on than edge-on.
    const axialSpeed = drone.velocity.dot(thrustDirection);
    const axialDrag = VERTICAL_DRAG * axialSpeed * Math.abs(axialSpeed);
    const drag = LINEAR_DRAG + QUADRATIC_DRAG * drone.velocity.length();
    drone.velocity.multiplyScalar(Math.exp(-drag * dt));
    drone.velocity.addScaledVector(thrustDirection, (thrust - axialDrag) * dt);
    drone.velocity.y -= GRAVITY * dt;
}
