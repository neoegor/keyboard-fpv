import { defaultRates, Movement, rateDegrees, type Rates } from './rates';
import { setupBindings } from './input';

const STORAGE_KEY = 'keyboard-fpv.rates.v1';
const ROTATION_AXES = ['yaw', 'pitch', 'roll'] as const;
const AXES = ['throttle', ...ROTATION_AXES] as const;
const MOVEMENTS = ['Instant', 'Linear', 'Exponential', 'Hold'];

export function saveRates(rates: Rates): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
    } catch {
        // Storage can be disabled; the current session still uses these rates.
    }
}

function loadRates(): Rates {
    const rates = defaultRates();
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
        if (!saved) return rates;

        rates.cameraTiltDegrees = saved.cameraTiltDegrees ?? rates.cameraTiltDegrees;
        rates.volume = saved.volume ?? rates.volume;
        rates.fov = saved.fov ?? rates.fov;
        if (saved.travelSeconds > 0) rates.throttle.press.speed = 1 / saved.travelSeconds;
        for (const axis of AXES) {
            Object.assign(rates[axis], saved[axis]);
        }
    } catch {
        return defaultRates();
    }

    return rates;
}

export function setupRatesPanel(rates: Rates): void {
    const dialog = document.querySelector<HTMLDialogElement>('#rates')!;
    const sticksTable = dialog.querySelector<HTMLTableSectionElement>('#axes tbody')!;
    const ratesTable = dialog.querySelector<HTMLTableSectionElement>('#rotation-rates tbody')!;
    const tabs = dialog.querySelectorAll<HTMLButtonElement>('[role=tab]');
    const reset = dialog.querySelector<HTMLButtonElement>('#defaults')!;
    const resetBindings = setupBindings(dialog);
    let activeTab = 'sticks-tab';
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            activeTab = tab.id;
            reset.textContent = `Reset ${tab.textContent!.toLowerCase()}`;
            for (const button of tabs) {
                const active = button === tab;
                button.setAttribute('aria-selected', String(active));
                button.tabIndex = active ? 0 : -1;
                document.getElementById(button.getAttribute('aria-controls')!)!.hidden = !active;
            }
        });
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

            event.preventDefault();
            const next = tabs[(index + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length];
            next.focus();
            next.click();
        });
    });
    const tilt = dialog.querySelector<HTMLInputElement>('[name=tilt]')!;
    const tiltValue = dialog.querySelector<HTMLOutputElement>('#tilt-value')!;
    const fov = dialog.querySelector<HTMLInputElement>('[name=fov]')!;
    const volume = dialog.querySelector<HTMLInputElement>('[name=volume]')!;
    const fovValue = dialog.querySelector<HTMLOutputElement>('#fov-value')!;
    const volumeValue = dialog.querySelector<HTMLOutputElement>('#volume-value')!;
    const refresh: (() => void)[] = [];

    function row(title: string, table = sticksTable): HTMLTableCellElement[] {
        const tr = table.insertRow();
        const heading = document.createElement('th');
        heading.scope = 'row';
        heading.textContent = title;
        tr.append(heading);

        const axes = table === sticksTable ? AXES : ROTATION_AXES;

        return axes.map(() => tr.insertCell());
    }

    function numberField(cell: HTMLTableCellElement, name: string, min: number, max: number,
        step: number, get: () => number, set: (value: number) => void): void {
        const field = document.createElement('input');
        field.type = 'number';
        field.min = String(min);
        field.max = String(max);
        field.step = String(step);
        field.setAttribute('aria-label', name);
        cell.append(field);
        field.addEventListener('input', () => {
            const value = field.valueAsNumber;
            if (value >= min && value <= max) set(value);
        });
        field.addEventListener('blur', () => field.value = String(get()));
        refresh.push(() => {
            if (field !== document.activeElement) field.value = String(get());
        });
    }

    const targets = row('Keypress');
    AXES.forEach((axis, i) => {
        numberField(targets[i], `${axis} keypress`, 0, 1, 0.01,
            () => rates[axis].keyPress, value => rates[axis].keyPress = value);
    });

    for (const phase of ['press', 'release'] as const) {
        const choices = row(phase === 'press' ? 'Press' : 'Release');
        const speeds = row('Start speed /s');
        const accelerations = row('Acceleration /s²');
        const responses = row('Response (ms)');
        AXES.forEach((axis, i) => {
            const settings = () => rates[axis][phase];
            const name = `${axis} ${phase}`;
            const select = document.createElement('select');
            select.setAttribute('aria-label', name);
            MOVEMENTS.forEach((label, index) => {
                if (phase === 'press' && index === Movement.HOLD) return;
                select.add(new Option(label, String(index)));
            });
            choices[i].append(select);
            select.addEventListener('input', () => settings().movement = Number(select.value));
            numberField(speeds[i], `${name} speed`, 0, 100, 0.1,
                () => settings().speed, value => settings().speed = value);
            numberField(accelerations[i], `${name} acceleration`, 0, 1000, 1,
                () => settings().acceleration, value => settings().acceleration = value);
            numberField(responses[i], `${name} response`, 1, 5000, 5,
                () => settings().responseMs, value => settings().responseMs = value);
            refresh.push(() => {
                const mode = settings().movement;
                select.value = String(mode);
                speeds[i].firstElementChild!.toggleAttribute('hidden', mode !== Movement.LINEAR);
                accelerations[i].firstElementChild!.toggleAttribute('hidden', mode !== Movement.LINEAR);
                responses[i].firstElementChild!.toggleAttribute('hidden', mode !== Movement.EXPONENTIAL);
            });
        });
    }

    const maxRates = row('Max rate (°/s)', ratesTable);
    const expos = row('Expo (%)', ratesTable);
    const curves = row('At target', ratesTable);
    ROTATION_AXES.forEach((axis, i) => {
        numberField(maxRates[i], `${axis} max rate`, 30, 1200, 5,
            () => rates[axis].max, value => rates[axis].max = value);
        numberField(expos[i], `${axis} expo`, 0, 100, 1,
            () => Math.round(rates[axis].expo * 100), value => rates[axis].expo = value / 100);
        curves[i].innerHTML = `
            <svg viewBox="0 0 100 48" aria-hidden="true">
                <path d="M0 48 L100 0" stroke="#64788e" stroke-dasharray="4 4"/>
                <polyline fill="none" stroke="currentColor" stroke-width="2"/>
                <circle r="3" fill="white"/>
            </svg>
            <output></output>`;
        const line = curves[i].querySelector('polyline')!;
        const marker = curves[i].querySelector('circle')!;
        const speed = curves[i].querySelector('output')!;
        refresh.push(() => {
            const settings = rates[axis];
            const y = (x: number) => 48 * (1 - rateDegrees(x, settings) / settings.max);
            const points = [];
            for (let x = 0; x <= 100; x += 2) points.push(`${x},${y(x / 100)}`);
            line.setAttribute('points', points.join(' '));
            marker.setAttribute('cx', String(settings.keyPress * 100));
            marker.setAttribute('cy', String(y(settings.keyPress)));
            speed.value = `${Math.round(rateDegrees(settings.keyPress, settings))}°/s`;
        });
    });

    function render(): void {
        for (const update of refresh) update();
        tilt.value = String(rates.cameraTiltDegrees);
        tiltValue.value = `${tilt.value}°`;
        fov.value = String(rates.fov);
        volume.value = String(rates.volume * 100);
        fovValue.value = `${fov.value}°`;
        volumeValue.value = `${volume.value}%`;
    }

    Object.assign(rates, loadRates());
    document.querySelector('#open-rates')!.addEventListener('click', () => {
        render();
        dialog.showModal();
    });
    reset.addEventListener('click', () => {
        const defaults = defaultRates();
        if (activeTab === 'keys-tab') {
            resetBindings();
        } else if (activeTab === 'sticks-tab') {
            for (const axis of AXES) {
                const { keyPress, press, release } = defaults[axis];
                Object.assign(rates[axis], { keyPress, press, release });
            }
        } else {
            for (const axis of ROTATION_AXES) {
                const { max, expo } = defaults[axis];
                Object.assign(rates[axis], { max, expo });
            }
        }
        render();
    });
    tilt.addEventListener('input', () => rates.cameraTiltDegrees = tilt.valueAsNumber);
    fov.addEventListener('input', () => rates.fov = fov.valueAsNumber);
    volume.addEventListener('input', () => rates.volume = volume.valueAsNumber / 100);
    dialog.addEventListener('input', render);
    dialog.addEventListener('close', () => {
        document.querySelector<HTMLButtonElement>('#start')!.focus();
        saveRates(rates);
    });
}
