export enum Key {
    ENTER,
    ESCAPE,
    TILT_UP,
    TILT_DOWN,
    RESET,
    CAMERA,
    YAW_LEFT,
    THROTTLE_UP,
    THROTTLE_DOWN,
    YAW_RIGHT,
    ROLL_LEFT,
    PITCH_FORWARD,
    PITCH_BACK,
    ROLL_RIGHT,
    SET_CHECKPOINT,
    CLEAR_CHECKPOINT,
    SETTINGS,
}

const DEFAULTS: [Key, string, string][] = [
    [Key.THROTTLE_UP, 'Throttle up', 'KeyE'], [Key.THROTTLE_DOWN, 'Throttle down', 'KeyD'],
    [Key.YAW_LEFT, 'Yaw left', 'KeyS'], [Key.YAW_RIGHT, 'Yaw right', 'KeyF'],
    [Key.PITCH_FORWARD, 'Pitch forward', 'KeyI'], [Key.PITCH_BACK, 'Pitch back', 'KeyK'],
    [Key.ROLL_LEFT, 'Roll left', 'KeyJ'], [Key.ROLL_RIGHT, 'Roll right', 'KeyL'],
    [Key.TILT_UP, 'Camera angle up', 'ArrowUp'], [Key.TILT_DOWN, 'Camera angle down', 'ArrowDown'],
    [Key.RESET, 'Reset drone', 'KeyR'], [Key.CAMERA, 'Cycle camera', 'KeyC'],
    [Key.SET_CHECKPOINT, 'Save checkpoint', 'KeyP'], [Key.CLEAR_CHECKPOINT, 'Clear checkpoint', 'KeyO'],
    [Key.SETTINGS, 'Flight settings', 'KeyM'],
];

const bindings = new Map<string, Key>();
const STORAGE = 'keyboard-fpv.keys.v1';

export function setupBindings(dialog: HTMLDialogElement): () => void {
    const list = document.querySelector('#bindings')!;
    const buttons = DEFAULTS.map(([, label, defaultCode], index) => {
        const row = document.createElement('div');
        row.textContent = label;
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', label);
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.textContent = 'Reset';
        reset.setAttribute('aria-label', `Reset ${label} to ${keyLabel(defaultCode)}`);
        reset.onclick = () => assign(index, defaultCode);
        row.append(button, reset);
        list.append(row);
        button.onclick = () => {
            listening = index;
            button.textContent = 'Press key';
        };
        button.onblur = () => {
            listening = -1;
            refresh();
        };

        return { button, reset };
    });
    let listening = -1;
    const defaults = DEFAULTS.map(entry => entry[2]);
    let codes = defaults.slice();
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
        if (Array.isArray(saved) && saved.length <= codes.length && new Set(saved).size === saved.length &&
            saved.every(code => typeof code === 'string')) {
            const available = [...defaults.slice(saved.length), ...defaults].filter(code => !saved.includes(code));
            codes = saved.concat([...new Set(available)].slice(0, defaults.length - saved.length));
        }
    } catch {
        // Local storage may be unavailable.
    }

    function keyLabel(code: string): string {
        return code.replace(/^(Key|Digit)/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓');
    }

    function refresh(): void {
        bindings.clear();
        codes.forEach((code, index) => {
            bindings.set(code, DEFAULTS[index][0]);
            buttons[index].button.textContent = keyLabel(code);
            buttons[index].reset.disabled = code === defaults[index];
        });
        bindings.set('Enter', Key.ENTER);
        bindings.set('Escape', Key.ESCAPE);
        for (const hint of document.querySelectorAll<HTMLElement>('[data-key]')) {
            const index = DEFAULTS.findIndex(([key]) => Key[key] === hint.dataset.key);
            hint.textContent = keyLabel(codes[index]);
        }
    }

    function save(): void {
        refresh();
        try {
            localStorage.setItem(STORAGE, JSON.stringify(codes));
        } catch {
            // Session-only bindings.
        }
    }

    function assign(index: number, code: string): void {
        const conflict = codes.indexOf(code);
        if (conflict >= 0) codes[conflict] = codes[index];
        codes[index] = code;
        listening = -1;
        save();
    }

    refresh();
    dialog.addEventListener('keydown', event => {
        if (listening < 0 || event.code === 'Tab') return;
        event.preventDefault();
        if (!event.code || event.repeat || event.metaKey || event.altKey || event.ctrlKey) return;
        if (event.code === 'Escape' || event.code === 'Enter') {
            listening = -1;
            refresh();

            return;
        }
        assign(listening, event.code);
    });

    return () => {
        codes = defaults.slice();
        save();
    };
}

export type Input = {
    pressed: Set<Key>;
    held: Set<Key>;
};

export function createInput(): Input {
    return {
        pressed: new Set(),
        held: new Set(),
    };
}

export function bindKeyboard(input: Input): void {
    function clearKeyboard(): void {
        input.held.clear();
        clearInputEdges(input);
    }

    const dialog = document.querySelector<HTMLDialogElement>('#rates')!;
    dialog.addEventListener('close', clearKeyboard);
    window.addEventListener('blur', clearKeyboard);
    window.addEventListener('keydown', (event) => {
        if (dialog.open || event.defaultPrevented) return;
        if (event.altKey || event.ctrlKey || event.metaKey) return;

        const key = bindings.get(event.code);
        if (key === undefined) return;
        if (key !== Key.SETTINGS && event.target instanceof Element && event.target.closest('button')) return;

        event.preventDefault();
        const repeatable = key === Key.TILT_UP || key === Key.TILT_DOWN;
        if ((event.repeat || input.held.has(key)) && !repeatable) return;

        input.pressed.add(key);
        input.held.add(key);
    });

    window.addEventListener('keyup', (event) => {
        const key = bindings.get(event.code);
        if (key !== undefined) input.held.delete(key);
    });
}

export function clearInputEdges(input: Input): void {
    input.pressed.clear();
}
