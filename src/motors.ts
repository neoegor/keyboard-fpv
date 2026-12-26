import type { Drone } from './drone';
import { motorSpeed } from './quad';

function createAudio() {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const filter = context.createBiquadFilter();
    filter.frequency.value = 1700;
    filter.connect(master);
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const wash = context.createBufferSource();
    wash.buffer = buffer;
    wash.loop = true;
    const airflow = context.createBiquadFilter();
    airflow.type = 'bandpass';
    airflow.Q.value = 0.6;
    wash.connect(airflow).connect(master);
    wash.start();
    const motors = Array.from({ length: 4 }, () => {
        const oscillator = context.createOscillator();
        oscillator.type = 'sawtooth';
        oscillator.connect(filter);
        oscillator.start();

        return oscillator;
    });

    return { context, master, motors, filter, airflow };
}

let audio: ReturnType<typeof createAudio> | undefined;

export function enableAudio(): void {
    if (!window.AudioContext) return;
    audio ??= createAudio();
    if (audio.context.state === 'suspended') void audio.context.resume();
}

export function updateAudio(drone: Drone, volume: number): void {
    if (!audio) return;
    const { master, motors, context, airflow, filter } = audio;
    if (context.state !== 'running') return;
    const time = context.currentTime;
    const gain = volume * (0.008 + drone.motorSpeed * 0.07);
    master.gain.setTargetAtTime(gain, time, 0.025);
    if (!volume) return;

    airflow.frequency.setTargetAtTime(200 + drone.motorSpeed * 1200, time, 0.04);
    filter.frequency.setTargetAtTime(550 + drone.motorSpeed * 1900, time, 0.03);
    for (let i = 0; i < 4; i++) {
        const speed = motorSpeed(drone, i);
        motors[i].frequency.setTargetAtTime(82 + speed * (440 + i * 7), time, 0.02);
    }
}
