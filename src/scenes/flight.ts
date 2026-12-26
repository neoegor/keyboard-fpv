import type { WebGLRenderer } from 'three';
import { Vector3 } from 'three';
import type { Ironworks } from '../ironworks';
import { createDrone, updateVelocities } from '../drone';
import { moveDrone } from '../collision';
import { Key, type Input } from '../input';
import type { Rates } from '../rates';
import { saveRates } from '../ratesPanel';
import { CameraMode, createWorldRenderer, drawWorld, spinProps, type WorldRenderer } from '../render';
import { RequestType, SceneType, type SceneRequest } from '../scene';
import { createSticks, updateSticks, type Sticks } from '../sticks';
import { createWorld, type World } from '../world';

export type FlightScene = {
    world: World;
    rates: Rates;
    sticks: Sticks;
    view: WorldRenderer;
    hud: HTMLElement;
    tilt: HTMLElement;
    cameraLabel: HTMLElement;
    leftStick: HTMLElement;
    rightStick: HTMLElement;
    checkpoint: { position: Vector3; heading: number } | null;
    checkpointStatus: HTMLElement;
};

export function createFlight(rates: Rates, map: Ironworks): FlightScene {
    const world = createWorld(map.yard);

    const flight: FlightScene = {
        world,
        rates,
        sticks: createSticks(),
        view: createWorldRenderer(map),
        hud: document.querySelector<HTMLElement>('#flight-hud')!,
        tilt: document.querySelector<HTMLElement>('#camera-angle')!,
        cameraLabel: document.querySelector<HTMLElement>('#camera-mode')!,
        leftStick: document.querySelector<HTMLElement>('#left-stick')!,
        rightStick: document.querySelector<HTMLElement>('#right-stick')!,
        checkpoint: null,
        checkpointStatus: document.querySelector<HTMLElement>('#checkpoint-status')!,
    };
    document.querySelector('#save-checkpoint')!.addEventListener('click', () => {
        saveCheckpoint(flight);
        document.querySelector<HTMLButtonElement>('#start')!.focus();
    });
    document.querySelector('#clear-checkpoint')!.addEventListener('click', () => {
        clearCheckpoint(flight);
        document.querySelector<HTMLButtonElement>('#start')!.focus();
    });

    return flight;
}

const UP = new Vector3(0, 1, 0);

function saveCheckpoint(flight: FlightScene): void {
    const { position, orientation } = flight.world.drone;
    const forward = new Vector3(0, 0, -1).applyQuaternion(orientation);
    flight.checkpoint = { position: position.clone(), heading: Math.atan2(-forward.x, -forward.z) };
    flight.checkpointStatus.textContent = `Checkpoint saved · ${position.y.toFixed(1)} m`;
    document.querySelector('#pause-checkpoint')!.textContent = flight.checkpointStatus.textContent;
}

function clearCheckpoint(flight: FlightScene): void {
    flight.checkpoint = null;
    flight.checkpointStatus.textContent = 'Original spawn';
    document.querySelector('#pause-checkpoint')!.textContent = flight.checkpointStatus.textContent;
}

function resetFlight(flight: FlightScene): void {
    flight.world.drone = createDrone(flight.world.groundY);
    if (flight.checkpoint) {
        flight.world.drone.position.copy(flight.checkpoint.position);
        flight.world.drone.orientation.setFromAxisAngle(UP, flight.checkpoint.heading);
    }
    flight.sticks = createSticks();
}

export function updateFlight(flight: FlightScene, dt: number, input: Input): SceneRequest {
    if (input.pressed.has(Key.ESCAPE)) return { type: RequestType.SWITCH, target: SceneType.MENU };
    if (input.pressed.has(Key.SET_CHECKPOINT)) saveCheckpoint(flight);
    if (input.pressed.has(Key.CLEAR_CHECKPOINT)) clearCheckpoint(flight);

    if (input.pressed.has(Key.CAMERA)) {
        flight.view.mode = (flight.view.mode + 1) % 3;
        flight.cameraLabel.textContent = CameraMode[flight.view.mode];
    }

    if (input.pressed.has(Key.RESET)) {
        resetFlight(flight);

        return null;
    }

    const tiltStep = Number(input.pressed.has(Key.TILT_UP)) - Number(input.pressed.has(Key.TILT_DOWN));
    if (tiltStep !== 0) {
        flight.rates.cameraTiltDegrees = Math.max(0, Math.min(60, flight.rates.cameraTiltDegrees + tiltStep));
        saveRates(flight.rates);
    }

    updateSticks(flight.sticks, dt, input, flight.rates);
    const world = flight.world;
    updateVelocities(world.drone, flight.sticks, flight.rates, dt);
    moveDrone(world, dt);
    spinProps(flight.view, world, dt);

    return null;
}

export function drawFlight(flight: FlightScene, renderer: WebGLRenderer): void {
    drawWorld(flight.view, flight.world, renderer, flight.rates);
    const angle = `${flight.rates.cameraTiltDegrees}°`;
    if (flight.tilt.textContent !== angle) flight.tilt.textContent = angle;

    const { throttle, yaw, pitch, roll } = flight.sticks;
    flight.leftStick.style.left = `${(yaw + 1) * 50}%`;
    flight.leftStick.style.top = `${(1 - throttle) * 100}%`;
    flight.rightStick.style.left = `${(roll + 1) * 50}%`;
    flight.rightStick.style.top = `${(pitch + 1) * 50}%`;
}
