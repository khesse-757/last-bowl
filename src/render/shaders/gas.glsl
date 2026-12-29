// Glowing smoke. The field holds color times density in rgb and density in alpha, so touching clouds blend.
vec4 gasAt(vec2 p) {
  return texture(uGas, p / uSize);
}

vec3 gasHue(vec4 g) {
  return g.rgb / max(g.a, 0.001);
}

// Light the cloud throws on the street around it.
vec3 gasGlow(vec2 p, float dither) {
  vec4 g = gasAt(p + vec2(17.0, 3.0)) + gasAt(p - vec2(17.0, -5.0)) + gasAt(p + vec2(4.0, -20.0)) + gasAt(p + vec2(-3.0, 13.0));
  float a = floor(min(g.a * 0.42, 1.0) * 3.0 + 0.5 + dither * 0.9) / 3.0;
  return gasHue(g) * a;
}

// Height of the smoke surface: soft density, broken into rolling billows.
float smokeHeight(vec2 p, vec2 world) {
  vec2 curl = noise(world * 1.3 + vec2(uTime * 4.0, uTime * 7.0)).rg - 0.5;
  float a = gasAt(p + curl * 22.0).a;
  float big = noise(world * 1.7 + curl * 30.0 + vec2(uTime * 2.0, uTime * 9.0)).b;
  float small = noise(world * 5.0 - curl * 24.0 + vec2(-uTime * 3.0, uTime * 14.0)).a;
  // ridged noise makes round tops with creases between them
  float puff = 1.0 - abs(big * 2.0 - 1.0);
  return min(a, 1.35) * (0.5 + puff * 0.62 + (small - 0.5) * 0.2);
}

vec3 gasCloud(vec3 color, vec2 p, vec2 world, float dither) {
  float h = smokeHeight(p, world);
  if (h < 0.035) return color;
  // read the color where the height was read, or thin edges pick up empty black
  vec2 q = p + (noise(world * 1.3 + vec2(uTime * 4.0, uTime * 7.0)).rg - 0.5) * 22.0;
  vec3 hue = gasHue(gasAt(q) + gasAt(q + vec2(0.0, 7.0)) * 0.5 + gasAt(q - vec2(0.0, 7.0)) * 0.5);
  if (h < 0.17) {
    // the thin rim: dithered glow that melts into the air
    float edge = smoothstep(0.035, 0.17, h);
    return mix(color, hue, 0.2 * edge) + hue * 0.12 * edge + (edge > dither + 0.7 ? hue * 0.16 : vec3(0.0));
  }
  // brightness comes from the shape of the smoke, not from how thick it is, so it never reads as fire
  vec2 toLight = vec2(-3.0, -5.0);
  float slope = (h - smokeHeight(p + toLight, world + toLight)) * 1.9;
  float v = 0.46 + slope + min(h, 1.0) * 0.2 + dither * 0.05;
  // warm smoke gets mauve shadows: red creases with pale tops would read as lava
  float warm = clamp(hue.r - hue.b, 0.0, 1.0);
  vec3 dusk = mix(hue * 0.62, vec3(0.5, 0.24, 0.58), 0.22 + warm * 0.36);
  vec3 smoke;
  if (v < 0.36) smoke = mix(dusk, hue, 0.12);
  else if (v < 0.6) smoke = mix(dusk, hue, 0.72 - warm * 0.14);
  else if (v < 0.88) smoke = mix(hue, vec3(1.0, 0.86, 0.8), 0.2) * 1.04;
  else if (v < 1.16) smoke = mix(hue, vec3(1.0, 0.92, 0.84), 0.48);
  else smoke = mix(hue, vec3(1.0, 0.98, 0.94), 0.76);
  float body = h < 0.3 ? 0.58 : h < 0.48 ? 0.8 : 0.93;
  return mix(color, smoke, body);
}
