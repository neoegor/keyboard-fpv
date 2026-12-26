export enum Movement {
    INSTANT,
    LINEAR,
    EXPONENTIAL,
    HOLD,
}

export const ROTATION_AXES = ['yaw', 'pitch', 'roll'] as const;
export const AXES = ['throttle', ...ROTATION_AXES] as const;

export type Phase = {
    movement: Movement;
    speed: number;
    acceleration: number;
    responseMs: number;
};

export type StickSettings = {
    keyPress: number;
    press: Phase;
    release: Phase;
};

export type AxisRates = StickSettings & {
    max: number;
    expo: number;
};

export type Rates = {
    pitch: AxisRates;
    roll: AxisRates;
    yaw: AxisRates;
    throttle: StickSettings;
    cameraTiltDegrees: number;
    fov: number;
    volume: number;
};

function linear(speed: number): Phase {
    return { movement: Movement.LINEAR, speed, acceleration: 0, responseMs: 100 };
}

function rotationDefaults(): AxisRates {
    return {
        max: 470, expo: 0.45, keyPress: 0.5,
        press: linear(2),
        release: linear(2),
    };
}

export function defaultRates(): Rates {
    return {
        pitch: rotationDefaults(),
        roll: rotationDefaults(),
        yaw: rotationDefaults(),
        throttle: {
            keyPress: 1,
            press: linear(2),
            release: linear(0.1),
        },
        cameraTiltDegrees: 25,
        fov: 85,
        volume: 0.3,
    };
}

export function rateDegrees(stick: number, rates: AxisRates): number {
    const curved = stick + rates.expo * (stick ** 3 - stick);

    return rates.max * curved;
}
