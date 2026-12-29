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

// The smoke is a heap of soft balls. A ball only exists where there is gas under its middle, so edges are always round.
// Returns the slope (xy), the height (z) and how solid the smoke is here (w).
vec4 gasBalls(vec2 p, vec2 world, float size, float seed) {
  float rise = uTime * 3.0;
  vec2 at = vec2(world.x, world.y + rise) / size;
  vec2 cell = floor(at);
  vec3 sum = vec3(0.0);
  float weight = 0.0001;
  float top = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = cell + vec2(x, y);
      float r = hash(c.x * 1.37 + c.y * 7.11 + seed);
      float turn = uTime * (0.4 + r * 0.4) + r * 40.0;
      vec2 middle = c + 0.5 + vec2(r - 0.5, fract(r * 17.0) - 0.5) * 0.5 + vec2(cos(turn), sin(turn)) * 0.08;
      vec2 off = (at - middle) * size;
      float radius = size * (0.7 + r * 0.25) * smoothstep(0.06, 0.42, gasAt(p - off).a);
      if (radius < 1.0) continue;
      vec2 n = off / radius;
      float h = 1.0 - dot(n, n);
      if (h <= 0.0) continue;
      h = sqrt(h) * radius / size;
      // nearby balls melt into each other instead of meeting at a hard crease
      float w = exp(h * 9.0);
      sum += vec3(n, h) * w;
      weight += w;
      top = max(top, h);
    }
  }
  return vec4(sum / weight, top);
}

vec3 gasCloud(vec3 color, vec2 p, vec2 world, float dither) {
  float a = gasAt(p).a;
  vec4 around = gasAt(p + vec2(9.0, 0.0)) + gasAt(p - vec2(9.0, 0.0)) + gasAt(p + vec2(0.0, 9.0)) + gasAt(p - vec2(0.0, 9.0));
  if (a + around.a < 0.04) return color;
  vec3 hue = gasHue(gasAt(p) + around);
  vec4 ball = gasBalls(p, world, 14.0, 3.0);
  if (ball.w < 0.12 && a < 0.34) {
    // outside the clear edge there is only glow in the air
    float halo = smoothstep(0.0, 0.5, a);
    return color + hue * floor(halo * 3.0 + 0.5 + dither) / 3.0 * 0.3;
  }
  // light comes from the upper left, on each ball and on the cloud as a whole
  vec2 whole = vec2(gasAt(p + vec2(12.0, 0.0)).a - gasAt(p - vec2(12.0, 0.0)).a, gasAt(p + vec2(0.0, 12.0)).a - gasAt(p - vec2(0.0, 12.0)).a);
  float v = 0.55 - dot(ball.xy, vec2(0.34, 0.62)) * 0.36 + clamp(dot(whole, vec2(0.3, 0.6)), -0.5, 0.5) * 0.36 + dither * 0.03;

  // lit from inside: shadows stay bright and lean rose for warm smoke, violet for cool
  float warm = clamp(hue.r - hue.b, 0.0, 1.0);
  vec3 shade = mix(hue * 0.8, mix(vec3(0.42, 0.26, 0.76), vec3(0.86, 0.3, 0.5), warm), 0.45);
  vec3 cream = mix(vec3(0.97, 0.95, 1.0), vec3(1.0, 0.93, 0.76), warm);
  vec3 smoke;
  if (v < 0.34) smoke = shade;
  else if (v < 0.52) smoke = mix(shade, hue, 0.65);
  else if (v < 0.7) smoke = mix(hue, cream, 0.3);
  else if (v < 0.86) smoke = mix(hue, cream, 0.58);
  else smoke = mix(hue, cream, 0.82);
  return mix(color, smoke, 0.9);
}
