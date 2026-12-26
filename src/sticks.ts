import { MathUtils } from 'three';
import { Key, type Input } from './input';
import { Movement, type Rates, type StickSettings } from './rates';

type Motion = {
    direction: number;
    elapsed: number;
};

export type Sticks = {
    throttle: number;
    yaw: number;
    pitch: number;
    roll: number;
    motion: Record<'throttle' | 'yaw' | 'pitch' | 'roll', Motion>;
};

export function createSticks(): Sticks {
    return {
        throttle: 0.5, yaw: 0, pitch: 0, roll: 0,
        motion: {
            throttle: { direction: 0, elapsed: 0 },
            yaw: { direction: 0, elapsed: 0 },
            pitch: { direction: 0, elapsed: 0 },
            roll: { direction: 0, elapsed: 0 },
        },
    };
}

function direction(input: Input, negative: Key, positive: Key): number {
    return Number(input.held.has(positive)) - Number(input.held.has(negative));
}

function move(value: number, motion: Motion, settings: StickSettings, dir: number, dt: number, centre = 0): number {
    if (motion.direction !== dir) {
        motion.direction = dir;
        motion.elapsed = 0;
    }

    const phase = dir === 0 ? settings.release : settings.press;
    const target = centre + dir * settings.keyPress * (1 - centre);
    if (phase.movement === Movement.HOLD) return value;
    if (phase.movement === Movement.INSTANT) return target;
    if (phase.movement === Movement.EXPONENTIAL) {
        const next = MathUtils.damp(value, target, 1000 / phase.responseMs, dt);

        return Math.abs(next - target) < 0.00001 ? target : next;
    }

    const speed = phase.speed + phase.acceleration * (motion.elapsed + dt / 2);
    motion.elapsed += dt;
    const step = speed * dt;

    return value + MathUtils.clamp(target - value, -step, step);
}

export function updateSticks(sticks: Sticks, dt: number, input: Input, rates: Rates): void {
    const m = sticks.motion;
    sticks.throttle = move(sticks.throttle, m.throttle, rates.throttle, direction(input, Key.THROTTLE_DOWN, Key.THROTTLE_UP), dt, 0.5);
    sticks.yaw = move(sticks.yaw, m.yaw, rates.yaw, direction(input, Key.YAW_LEFT, Key.YAW_RIGHT), dt);
    sticks.pitch = move(sticks.pitch, m.pitch, rates.pitch, direction(input, Key.PITCH_FORWARD, Key.PITCH_BACK), dt);
    sticks.roll = move(sticks.roll, m.roll, rates.roll, direction(input, Key.ROLL_LEFT, Key.ROLL_RIGHT), dt);
}
