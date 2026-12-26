import { WebGLRenderer } from 'three';
import { createGame, drawGame, updateGame } from './game';
import { bindKeyboard, clearInputEdges, createInput } from './input';
import { enableAudio, updateAudio } from './motors';
import { SceneType } from './scene';
import { loadIronworks } from './ironworks';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const map = await loadIronworks().catch(error => {
    document.querySelector('#start span')!.textContent = 'Map failed to load — reload';
    throw error;
});
const game = createGame(map);
document.querySelector('#start span')!.textContent = 'Start flight';
document.querySelector<HTMLButtonElement>('#start')!.disabled = false;
document.querySelector<HTMLButtonElement>('#open-rates')!.disabled = false;

function resize(): void {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
}

window.addEventListener('resize', resize);
resize();

const input = createInput();
bindKeyboard(input);
document.querySelector('#start')!.addEventListener('click', enableAudio);
window.addEventListener('keydown', event => {
    if (event.code === 'Enter' && !document.querySelector('dialog[open]')) enableAudio();
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) updateAudio(game.flight.world.drone, 0);
});

const FIXED_DT = 1 / 120;
let accumulator = 0;
let lastTime = performance.now();
renderer.setAnimationLoop((timeMs) => {
    accumulator += Math.min((timeMs - lastTime) / 1000, 0.1);
    lastTime = timeMs;

    while (accumulator >= FIXED_DT) {
        updateGame(game, FIXED_DT, input);
        clearInputEdges(input);
        accumulator -= FIXED_DT;
    }

    const flying = game.current === SceneType.FLIGHT && !document.hidden && document.hasFocus();
    updateAudio(game.flight.world.drone, flying ? game.flight.rates.volume : 0);
    drawGame(game, renderer);
});
