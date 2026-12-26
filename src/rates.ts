export enum Movement {
    INSTANT,
    LINEAR,
    EXPONENTIAL,
    HOLD,
}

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

function phase(movement: Movement, speed = 2): Phase {
    return { movement, speed, acceleration: 0, responseMs: 100 };
}

function direct(max: number): AxisRates {
    return {
        max, expo: 0, keyPress: 0.5,
        press: phase(Movement.INSTANT),
        release: phase(Movement.INSTANT),
    };
}

export function defaultRates(): Rates {
    return {
        pitch: direct(360),
        roll: direct(360),
        yaw: direct(180),
        throttle: {
            keyPress: 1,
            press: phase(Movement.LINEAR, 0.5),
            release: phase(Movement.HOLD, 0.5),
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
