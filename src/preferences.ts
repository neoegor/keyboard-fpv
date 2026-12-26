import { AXES, ROTATION_AXES, Movement, defaultRates, type Rates } from './rates';

const STORAGE_KEY = 'keyboard-fpv.rates.v1';

export function saveRates(rates: Rates): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
    } catch {
        // Storage can be disabled; the current session still uses these rates.
    }
}

function setting(value: unknown, fallback: number, min: number, max: number): number {
    if (typeof value !== 'number' || !(value >= min && value <= max)) return fallback;

    return value;
}

export function loadRates(): Rates {
    const rates = defaultRates();
    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
        return rates;
    }
    if (!saved) return rates;

    rates.cameraTiltDegrees = setting(saved.cameraTiltDegrees, rates.cameraTiltDegrees, 0, 60);
    rates.volume = setting(saved.volume, rates.volume, 0, 1);
    rates.fov = setting(saved.fov, rates.fov, 55, 125);
    // Older versions stored full throttle travel time instead of speed.
    if (saved.travelSeconds > 0) {
        rates.throttle.press.speed = setting(1 / saved.travelSeconds, rates.throttle.press.speed, 0, 100);
    }

    for (const axis of AXES) {
        const stick = rates[axis];
        stick.keyPress = setting(saved[axis]?.keyPress, stick.keyPress, 0, 1);
        for (const phase of ['press', 'release'] as const) {
            const values = saved[axis]?.[phase];
            if (!values) continue;

            const target = stick[phase];
            const lastMode = phase === 'press' ? Movement.EXPONENTIAL : Movement.HOLD;
            if (Number.isInteger(values.movement)) {
                target.movement = setting(values.movement, target.movement, Movement.INSTANT, lastMode);
            }
            target.speed = setting(values.speed, target.speed, 0, 100);
            target.acceleration = setting(values.acceleration, target.acceleration, 0, 1000);
            target.responseMs = setting(values.responseMs, target.responseMs, 1, 5000);
        }
    }
    for (const axis of ROTATION_AXES) {
        rates[axis].max = setting(saved[axis]?.max, rates[axis].max, 30, 1200);
        rates[axis].expo = setting(saved[axis]?.expo, rates[axis].expo, 0, 1);
    }

    return rates;
}
