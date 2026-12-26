import { Key, type Input } from '../input';
import type { Rates } from '../rates';
import { setupRatesPanel } from '../ratesPanel';
import { RequestType, SceneType, type SceneRequest } from '../scene';

export type MenuScene = {
    element: HTMLElement;
    startRequested: boolean;
};

export function createMenu(rates: Rates): MenuScene {
    setupRatesPanel(rates);
    const menu = {
        element: document.querySelector<HTMLElement>('#menu')!,
        startRequested: false,
    };
    const button = menu.element.querySelector('#start')!;
    button.addEventListener('click', () => {
        menu.startRequested = true;
    });

    return menu;
}

export function updateMenu(menu: MenuScene, input: Input): SceneRequest {
    if (!menu.startRequested && !input.pressed.has(Key.ENTER)) return null;

    menu.startRequested = false;
    menu.element.querySelector('span')!.textContent = 'Resume flight';

    return { type: RequestType.SWITCH, target: SceneType.FLIGHT };
}
