// Stink fog: three dithered bands, wavy fumes. It tints and hides, it never greys the scene out.
const vec3 STINK_DARK = vec3(0.373, 0.455, 0.149);
const vec3 STINK_MID = vec3(0.561, 0.627, 0.196);
const vec3 STINK_LIGHT = vec3(0.718, 0.788, 0.290);
const vec3 STINK_FUME = vec3(0.851, 0.910, 0.361);

float fogDensity(vec2 p, vec2 world, float dither) {
  float a = noise(world * vec2(0.75, 1.2) + vec2(uTime * 7.0, uTime * 1.5)).r;
  float b = noise(world * vec2(1.7, 2.6) - vec2(uTime * 11.0, uTime * 3.0)).g;
  float n = a * 0.65 + b * 0.35;
  float edge = mix(-0.35, 1.5, uFog);
  float bank = 1.0 - smoothstep(edge - 0.2, edge + 0.16, p.x / uSize.x + (a - 0.5) * 0.35);
  float hole = texture(uClear, world / uClearSize).r;
  // holes have ragged, licking edges because the noise eats into them
  float open = smoothstep(0.12, 0.62, hole + ((b - 0.5) * 0.9 + dither * 0.12) * step(0.02, hole));
  return bank * uThick * (0.42 + n * 0.95) * (1.0 - open);
}

vec3 stinkFog(vec3 color, vec2 p, vec2 world, float hero, float dither, out float density) {
  density = fogDensity(p, world, dither);
  float band = clamp(floor(density * 3.4 + dither * 0.8), 0.0, 3.0);
  if (band > 0.0) {
    vec3 tint = band < 1.5 ? STINK_DARK : band < 2.5 ? STINK_MID : STINK_LIGHT;
    float amount = (0.14 + band * 0.13) * mix(1.0, 0.3, hero);
    // thick on the houses, thin where people fight
    amount *= mix(1.0, 0.5, smoothstep(202.0, 216.0, world.y));
    float light = dot(color, vec3(0.3, 0.55, 0.15));
    // keep the light and dark of the picture, bend its hue toward the stink
    vec3 stained = tint * (0.42 + light * 1.15);
    color = mix(color, stained, amount * 1.25);
    // blue sky plus yellow stink would average to grey, so push the color back out
    float grey = dot(color, vec3(0.3, 0.55, 0.15));
    float dull = 1.0 - clamp((max(color.r, max(color.g, color.b)) - min(color.r, min(color.g, color.b))) * 2.6, 0.0, 1.0);
    color = mix(vec3(grey), color, 1.0 + 0.45 * band * dull * (1.0 - hero)) * mix(vec3(1.0), vec3(1.0, 1.08, 0.8), amount);
  }
  // fumes: thin wriggling lines that climb and break up
  float lane = floor(world.x / 40.0);
  for (float k = 0.0; k < 2.0; k++) {
    float id = lane + k;
    float r = hash(id);
    float x = id * 40.0 + r * 26.0 - 6.0 + sin(world.y * 0.17 + uTime * (1.6 + r) + r * 20.0) * 4.0;
    float along = mod(p.y + uTime * (13.0 + r * 9.0) + r * 200.0, 118.0);
    if (along < 40.0 && world.y < 214.0 && density > 0.36 && hero < 0.5) {
      float dx = abs(world.x - floor(x));
      float thin = along < 6.0 || along > 34.0 ? 0.6 : 1.1;
      if (dx < thin) color = STINK_FUME;
      else if (dx < 2.1) color = mix(color, STINK_MID, 0.6);
    }
  }
  return color;
}
