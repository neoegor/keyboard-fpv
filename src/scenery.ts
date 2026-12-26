import * as T from 'three';
import type { Yard } from './yard';

function canvas2d(width: number, height: number): CanvasRenderingContext2D {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    return canvas.getContext('2d')!;
}

function texture(ctx: CanvasRenderingContext2D): T.CanvasTexture {
    const map = new T.CanvasTexture(ctx.canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;

    return map;
}

function addSky(scene: T.Scene): void {
    const ctx = canvas2d(4096, 2048);
    const sky = ctx.createLinearGradient(0, 450, 0, 1060);
    sky.addColorStop(0, '#2584db');
    sky.addColorStop(0.7, '#63c9fa');
    sky.addColorStop(1, '#fff3d4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 4096, 2048);
    const random = () => T.MathUtils.seededRandom();
    T.MathUtils.seededRandom(17);
    for (let i = 0; i < 38; i++) {
        const x = random() * 4096;
        const y = 630 + random() * 350;
        const scale = 0.4 + random() * 0.9;
        const lobes = Array.from({ length: 10 }, (_, j) => ({
            dx: j * 25, r: (10 + random() * 65) * Math.sin((j + 1) * Math.PI / 11),
        }));
        for (const offset of [0, -4096]) {
            ctx.save();
            ctx.translate(x + offset, y);
            ctx.scale(scale, scale);
            for (const shade of [true, false]) {
                ctx.fillStyle = shade ? '#c1e3ff' : '#fffdf1';
                ctx.beginPath();
                for (const { dx, r } of lobes) {
                    ctx.ellipse(dx, shade ? 0 : -10, r + 12, r, 0, Math.PI, 2 * Math.PI);
                }
                ctx.fill();
            }
            ctx.restore();
        }
    }
    for (const [layer, colour] of ['#aec0ce', '#758fa9'].entries()) {
        const heights = Array.from({ length: 64 }, () => 1014 - random() * (layer ? 55 : 105));
        for (let i = 0; i < heights.length; i++) {
            const x = i * 64;
            const y = heights[i];
            const next = heights[(i + 1) % heights.length];
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.moveTo(x, 1050);
            ctx.lineTo(x, y);
            ctx.lineTo(x + 64, next);
            ctx.lineTo(x + 64, 1050);
            ctx.fill();
            if (next < y) {
                ctx.fillStyle = '#fff1e044';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + 64, next);
                ctx.lineTo(x + 36, 1030);
                ctx.fill();
            }
        }
    }
    // Continue the fog below the horizon without altering the pavement's depth.
    ctx.fillStyle = '#ffedce';
    ctx.fillRect(0, ctx.canvas.height / 2, ctx.canvas.width, ctx.canvas.height / 2);
    const map = texture(ctx);
    map.mapping = T.EquirectangularReflectionMapping;
    scene.background = map;
    scene.fog = new T.Fog(0xffedce, 60, 300);
}

function sign(scene: T.Scene, text: string, x: number, y: number, z: number, width: number): void {
    const ctx = canvas2d(512, 96);
    ctx.fillStyle = '#fff9df';
    ctx.font = 'italic 900 78px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 77, 500);
    const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 96 / 512),
        new T.MeshBasicMaterial({ map: texture(ctx), transparent: true }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
}

export function addScenery(scene: T.Scene, yard: Yard): void {
    addSky(scene);
    const sun = new T.DirectionalLight(0xffecd0, 2.45);
    sun.position.set(-55, 85, 32);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, far: 240 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.055;
    scene.add(sun, new T.HemisphereLight(0xe4f0ff, 0xb1a3b6, 1.85));

    const cube = new T.BoxGeometry();
    const blocks = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), yard.parts.length);
    const edge = new T.EdgesGeometry(cube).getAttribute('position');
    const lines: number[] = [];
    const object = new T.Object3D();
    const point = new T.Vector3();
    yard.parts.forEach((part, i) => {
        object.position.copy(part.centre);
        object.rotation.z = part.angle;
        object.scale.copy(part.size);
        object.updateMatrix();
        blocks.setMatrixAt(i, object.matrix);
        blocks.setColorAt(i, new T.Color(part.colour));
        if (!part.outline) return;
        for (let j = 0; j < edge.count; j++) {
            point.fromBufferAttribute(edge, j).applyMatrix4(object.matrix);
            lines.push(point.x, point.y, point.z);
        }
    });
    blocks.castShadow = blocks.receiveShadow = true;
    const ink = new T.BufferGeometry();
    ink.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
    scene.add(blocks, new T.LineSegments(ink, new T.LineBasicMaterial({ color: 0x181e2a })));
    sign(scene, 'BAY 01', -11, 7.6, -54.73, 10);
    sign(scene, 'BAY 02', 0, 7.6, -54.73, 10);
    sign(scene, 'BAY 03', 11, 7.6, -54.73, 10);
    for (const [x, z, count] of [[-27, -22.75, 4], [15, -31.75, 6]]) {
        for (let i = 0; i < count; i++) sign(scene, `0${i + 1}`, x, 2.5 + i * 5, z, 11);
    }
}
