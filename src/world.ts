import { createDrone, type Drone } from './drone';
import type { Yard } from './yard';

export type World = {
    drone: Drone;
    groundY: number;
    yard: Yard;
};

export function createWorld(yard: Yard): World {
    const groundY = 0;

    return { drone: createDrone(groundY), groundY, yard };
}
