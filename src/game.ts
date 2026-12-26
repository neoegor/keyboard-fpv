import type { WebGLRenderer } from 'three';
import { Key, type Input } from './input';
import type { Ironworks } from './ironworks';
import { loadRates } from './preferences';
import { RequestType, SceneType, type SceneRequest } from './scene';
import { createMenu, updateMenu, type MenuScene } from './scenes/menu';
import { createFlight, drawFlight, updateFlight, type FlightScene } from './scenes/flight';

export type Game = {
    current: SceneType;
    menu: MenuScene;
    flight: FlightScene;
};

export function createGame(map: Ironworks): Game {
    const rates = loadRates();

    return {
        current: SceneType.MENU,
        menu: createMenu(rates),
        flight: createFlight(rates, map),
    };
}

export function updateGame(game: Game, dt: number, input: Input): void {
    let request: SceneRequest = null;
    const settings = input.pressed.has(Key.SETTINGS);
    if (settings) {
        game.menu.startRequested = false;
        input.held.clear();
        request = { type: RequestType.SWITCH, target: SceneType.MENU };
    } else switch (game.current) {
        case SceneType.MENU:
            request = updateMenu(game.menu, input);
            break;
        case SceneType.FLIGHT:
            request = updateFlight(game.flight, dt, input);
            break;
    }

    if (request?.type === RequestType.SWITCH) {
        game.current = request.target;
        game.menu.element.hidden = game.current !== SceneType.MENU;
        game.flight.hud.hidden = game.current !== SceneType.FLIGHT;
        if (settings) game.menu.openSettings();
    }
}

export function drawGame(game: Game, renderer: WebGLRenderer): void {
    // The paused flight doubles as the menu background.
    drawFlight(game.flight, renderer);
}
