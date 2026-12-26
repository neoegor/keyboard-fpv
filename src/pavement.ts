import * as T from 'three';

// Keep the paint in world space while the single ground mesh follows the camera.
const PAINT = /* glsl */ `
varying vec2 pavement;

float band(float distanceFromLine, float halfWidth, float pixel) {
    float width = max(pixel, 0.0001);
    return clamp((halfWidth - abs(distanceFromLine)) / width + 0.5,
                 0.0, min(1.0, 2.0 * halfWidth / width));
}

vec3 paint(vec2 p) {
    vec2 pixel = fwidth(p);
    vec2 seam = mod(p + 2.5, 5.0) - 2.5;
    float joints = max(band(seam.x, 0.023, pixel.x), band(seam.y, 0.023, pixel.y));
    vec3 surface = vec3(0.235, 0.235, 0.255) - 0.06 * joints;
    float road = abs(mod(p.x + 22.0, 44.0) - 22.0);
    surface = mix(surface, vec3(0.082, 0.093, 0.122), band(road, 5.0, pixel.x));
    surface = mix(surface, vec3(1.0, 0.9, 0.66), band(road - 4.6, 0.08, pixel.x));
    float dash = band(road, 0.09, pixel.x) * band(seam.y, 1.25, pixel.y);
    surface = mix(surface, vec3(1.0, 0.63, 0.065), max(dash, band(road - 5.3, 0.09, pixel.x)));

    float z = mod(p.y + 65.0, 130.0) - 65.0;
    float crossing = min(min(abs(z + 47.25), abs(z + 10.25)), min(abs(z - 7.75), abs(z - 44.75)));
    float diagonal = p.x - p.y * 0.4;
    float stripeWidth = fwidth(diagonal);
    float stripe = band(mod(diagonal + 0.9, 1.8) - 0.9, 0.48, stripeWidth);
    stripe = mix(stripe, 0.533, smoothstep(0.6, 1.8, stripeWidth));
    vec3 hazard = mix(vec3(0.035, 0.043, 0.065), vec3(1.0, 0.56, 0.024), stripe);
    return mix(surface, hazard, band(crossing, 1.75, pixel.y));
}
`;

export function createPavement(): T.Mesh {
    const material = new T.MeshLambertMaterial();
    material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec2 pavement;\n' + shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
             pavement = (modelMatrix * vec4(transformed, 1.0)).xz;`
        );
        shader.fragmentShader = PAINT + shader.fragmentShader.replace(
            '#include <map_fragment>', 'diffuseColor.rgb = paint(pavement);'
        );
    };
    const ground = new T.Mesh(new T.PlaneGeometry(8192, 8192, 128, 128), material);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;

    return ground;
}
