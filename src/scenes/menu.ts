import { Key, type Input } from '../input';
import type { Rates } from '../rates';
import { setupRatesPanel } from '../ratesPanel';
import { RequestType, SceneType, type SceneRequest } from '../scene';

export type MenuScene = {
    element: HTMLElement;
    startLabel: HTMLElement;
    checkpoints: HTMLElement;
    startRequested: boolean;
    openSettings: () => void;
};

export function createMenu(rates: Rates): MenuScene {
    const button = document.querySelector<HTMLButtonElement>('#start')!;
    const menu = {
        element: document.querySelector<HTMLElement>('#menu')!,
        startLabel: button.querySelector('span')!,
        checkpoints: document.querySelector<HTMLElement>('#checkpoint-actions')!,
        startRequested: false,
        openSettings: setupRatesPanel(rates),
    };
    menu.startLabel.textContent = 'Start flight';
    button.disabled = false;
    document.querySelector<HTMLButtonElement>('#open-rates')!.disabled = false;
    button.addEventListener('click', () => {
        menu.startRequested = true;
    });

    return menu;
}

export function updateMenu(menu: MenuScene, input: Input): SceneRequest {
    if (!menu.startRequested && !input.pressed.has(Key.ENTER)) return null;

    menu.startRequested = false;
    menu.startLabel.textContent = 'Resume flight';
    menu.checkpoints.hidden = false;

    return { type: RequestType.SWITCH, target: SceneType.FLIGHT };
}
