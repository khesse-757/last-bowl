import common from './common.glsl?raw';
import finish from './finish.glsl?raw';
import fog from './fog.glsl?raw';
import gas from './gas.glsl?raw';
import lighting from './lighting.glsl?raw';

export const MAX_LIGHTS = 12;

export const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
${finish.replace('//PARTS', [common, lighting, fog, gas].join('\n'))}`;
