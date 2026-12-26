import { Box3, Vector3 } from 'three';

export type Part = {
    centre: Vector3;
    size: Vector3;
    colour: number;
    angle: number;
    outline: boolean;
};

export type Yard = {
    parts: Part[];
    solids: Box3[];
    braces: Part[];
};

const STEEL = 0x344459;
const SLAB = 0xd4cbbc;
const WHITE = 0xfff5dc;
const TEAL = 0x23878b;
const RED = 0xe94e32;
const GOLD = 0xffb526;

export function createYard(): Yard {
    const parts: Part[] = [];
    const solids: Box3[] = [];
    const braces: Part[] = [];

    function box(x: number, y: number, z: number, w: number, h: number, d: number,
        colour: number, detail = false, angle = 0): void {
        const centre = new Vector3(x, y, z);
        const size = new Vector3(w, h, d);
        const part = { centre, size, colour, angle, outline: !detail };
        parts.push(part);
        if (detail) return;
        if (angle) braces.push(part);
        else solids.push(new Box3().setFromCenterAndSize(centre, size));
    }

    function tower(x: number, z: number, floors: number, accent: number): void {
        const height = floors * 5;
        for (const dx of [-10, 0, 10]) {
            for (const dz of [-9, 0, 9]) {
                if (dx === 0 && dz === 0) continue;
                box(x + dx, height / 2, z + dz, 0.75, height, 0.75, SLAB);
                box(x + dx, 0.8, z + dz, 0.8, 1.6, 0.8, accent, true);
            }
        }
        for (let i = 1; i <= floors; i++) {
            const y = i * 5;
            // Leave a vertical dive shaft through the centre of every deck.
            for (const side of [-1, 1]) {
                box(x + side * 8, y, z, 7, 0.5, 21, SLAB);
                box(x, y, z + side * 7.5, 9, 0.5, 6, SLAB);
                box(x, y, z + side * 10.51, 23, 0.22, 0.04, accent, true);
                box(x + side * 11.51, y, z, 0.04, 0.22, 21, accent, true);
            }
            box(x - 7, y - 2.5, z, 5, 5, 0.45, i % 2 ? accent : STEEL);
            box(x + 5, y - 0.72, z - 9, 9.5, 1, 0.4, accent);
            box(x + 5, y - 4.3, z - 9, 9.5, 1, 0.4, accent);
        }
        box(x - 8, height + 1.5, z + 6, 5, 2.6, 4, STEEL);
        for (let i = 0; i < 5; i++) box(x - 8, height + 0.8 + i * 0.34, z + 8.02, 4, 0.12, 0.1, SLAB, true);
    }

    function truss(x: number, y: number, z: number, bays: number, colour: number): void {
        const span = bays * 3;
        for (const dy of [0, 2]) box(x, y + dy, z, span, 0.24, 0.3, colour);
        for (let i = 0; i < bays; i++) {
            box(x - span / 2 + i * 3 + 1.5, y + 1, z, Math.sqrt(13), 0.18, 0.2,
                colour, false, (i % 2 ? -1 : 1) * Math.atan2(2, 3));
        }
    }

    function crane(x: number, z: number, h: number): void {
        box(x, 0.7, z, 5, 1.4, 5, STEEL);
        for (const side of [-1, 1]) {
            for (const dx of [-1.4, 1.4]) box(x + dx, h / 2, z + side * 1.4, 0.35, h, 0.35, GOLD);
            for (let y = 2; y < h; y += 3) {
                box(x, y, z + side * 1.4, 4.1, 0.22, 0.22, GOLD, false, y % 2 ? 0.81 : -0.81);
                box(x + side * 1.4, y, z, 0.22, 0.22, 3, GOLD);
            }
            truss(x - 12, h, z + side, 16, GOLD);
        }
        for (let dx = -36; dx <= 12; dx += 3) {
            for (const dy of [0, 2]) {
                box(x + dx, h + dy, z, 0.22, 0.22, 2, GOLD);
            }
            if (dx === -36 || dx === 12) {
                for (const side of [-1, 1]) box(x + dx, h + 1, z + side, 0.26, 2.2, 0.26, GOLD);
            }
        }
        box(x, h, z, 4, 1, 4, STEEL);
        box(x - 2, h + 1.5, z + 1, 3, 2.2, 3, 0x244656);
        box(x - 2, h + 2.7, z + 1, 3.3, 0.24, 3.3, GOLD);
        box(x + 9, h + 0.6, z, 5.4, 3.2, 3, SLAB);

        const trolleyX = x - 26;
        box(trolleyX, h - 0.3, z, 1.8, 0.5, 2.4, STEEL);
        box(trolleyX, h - 0.65, z, 0.85, 0.4, 0.8, GOLD);
        box(trolleyX, h - 5.2, z, 0.1, 9.2, 0.1, STEEL);
        box(trolleyX, h - 10, z, 1, 1, 1, RED);
    }

    function container(x: number, y: number, z: number, colour: number): void {
        box(x, y + 1.4, z, 6, 2.8, 2.6, colour);
        for (const side of [-1, 1]) {
            for (let i = -5; i <= 5; i++) {
                box(x + i * 0.51, y + 1.4, z + side * 1.31, 0.14, 2.45, 0.09, colour, true);
            }
            for (const dz of [-0.77, 0.77]) box(x + side * 3.02, y + 1.4, z + dz, 0.08, 2.6, 0.08, STEEL, true);
        }
        box(x - 1.8, y + 2, z + 1.38, 1.7, 0.3, 0.04, WHITE, true);
    }

    tower(-20, -23, 4, TEAL);
    tower(22, -32, 6, RED);
    tower(-44, 26, 3, RED);
    crane(14, -12, 35);
    crane(48, 36, 26);

    // The central bridge frames the long run into the covered loading bays.
    for (const z of [-29, -23]) {
        truss(1, 10.5, z, 7, TEAL);
        for (let x = -9.5; x <= 11.5; x += 3) {
            box(x, 11.4, z, 0.25, 2.4, 0.32, TEAL);
        }
    }
    box(1, 10, -26, 19, 0.5, 6.4, STEEL);
    for (let x = -8; x <= 10; x += 2) box(x, 10, -22.77, 1, 0.4, 0.1, GOLD, true);
    for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 11;
        box(x, 6.4, -68, 11, 0.6, 26, STEEL);
        box(x, 7.6, -55, 11, 2, 0.5, i === 1 ? RED : TEAL);
        box(x, 7.6, -81, 11, 2, 0.5, TEAL);
        for (let z = -56; z >= -80; z -= 4) {
            box(x, 6, z, 10.8, 0.25, 0.3, GOLD);
            box(x, 5.84, z, 5, 0.08, 0.35, WHITE, true);
        }
    }
    for (const x of [-16.5, -5.5, 5.5, 16.5]) box(x, 3.2, -68, 0.6, 6.4, 26, SLAB);

    for (const [x, z] of [[-18, -6], [30, 8], [-40, -44], [-18, 32], [34, -60], [6, 39]]) {
        container(x, 0, z, RED);
        container(x, 0, z - 3, TEAL);
        container(x + 0.5, 2.8, z - 3, GOLD);
        container(x + 8, 0, z, TEAL);
    }
    for (const x of [-56, 55]) {
        for (let i = 0; i < 3; i++) {
            const z = i * 12 - 28;
            const h = 22 + i * 6;
            box(x, h / 2, z, 4, h, 4, SLAB);
            for (let j = 0; j < 3; j++) box(x, h - 1 - j * 4, z, 4.1, 2, 4.1, RED, true);
            box(x, h + 0.3, z, 4.4, 0.6, 4.4, STEEL);
        }
    }
    for (let z = 10; z <= 34; z += 6) {
        for (const x of [-9, 9]) box(x, 4, z, 0.45, 8, 0.45, RED);
        box(0, 8, z, 18.5, 0.5, 0.5, RED);
    }
    for (const x of [-37, 39]) {
        for (const dx of [-2, 2]) for (let y = 0; y < 16; y += 4) {
            box(x + dx, y + 2, -10, 0.2, 4, 0.2, STEEL);
            box(x + dx, y + 2, 4, 0.2, 4, 0.2, STEEL);
            box(x + dx, y + 4, -3, 0.25, 0.25, 14, GOLD);
        }
        for (const z of [-10, 4]) for (let y = 4; y <= 16; y += 4) box(x, y, z, 4, 0.25, 0.25, GOLD);
    }

    return { parts, solids, braces };
}
