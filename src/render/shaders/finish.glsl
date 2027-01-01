uniform sampler2D uScene;
uniform sampler2D uNormals;
uniform sampler2D uGas;
uniform sampler2D uClear;
uniform sampler2D uNoise;
uniform vec2 uSize;
uniform vec2 uClearSize;
uniform float uCamera;
uniform float uTime;
uniform float uFog;
uniform float uThick;
uniform float uLift;
uniform float uQuality;
uniform vec3 uAmbient;
uniform vec4 uLights[12];
uniform vec4 uLightColors[12];
uniform int uLightCount;
// signatures: how dark the street goes, then x, y, reach and strength of the light rolling over it, in two colors
uniform float uDim;
uniform vec4 uBlast;
uniform vec3 uBlastA;
uniform vec3 uBlastB;
in vec2 vUv;
out vec4 finalColor;

//PARTS

// the street steps back, the fighters stay lit, and one wave of flat color bands rolls outward
vec3 signature(vec3 color, vec2 p, float solid, float dither) {
  color = mix(color, color * vec3(0.3, 0.28, 0.5), uDim * (1.0 - solid * 0.85));
  if (uBlast.w <= 0.0) return color;
  float d = length((p - uBlast.xy) * vec2(1.0, 1.25));
  float behind = uBlast.z - d;
  if (behind < 0.0) return color;
  float edge = step(behind, 7.0);
  float band = floor(behind / 34.0 + dither * 0.5);
  vec3 tone = mod(band, 2.0) < 1.0 ? uBlastA : uBlastB;
  float fade = floor(max(0.0, 1.0 - behind / 330.0) * 5.0 + dither) / 5.0;
  float share = uBlast.w * fade * mix(0.62, 0.12, solid);
  color = mix(color, tone, share);
  return mix(color, vec3(1.0, 0.98, 0.9), edge * uBlast.w * (1.0 - solid * 0.7));
}

void main() {
  ivec2 cell = ivec2(vUv * uSize);
  vec2 p = vec2(cell) + 0.5;
  vec2 world = vec2(p.x + uCamera, p.y + uLift);
  float dither = bayer(cell);
  vec3 color = texture(uScene, vUv).rgb;
  vec4 normal = texture(uNormals, vUv);
  if (normal.a < 0.5) normal = vec4(0.5, 0.5, 1.0, 0.0);

  // a black normal means this sprite was just hit
  float told = normal.r + normal.g + normal.b;
  if (normal.a > 0.5 && told < 0.02) {
    finalColor = vec4(1.0, 0.98, 0.9, 1.0);
    return;
  }
  // a nearly black one is a boss: he turns to silver for a moment, and every line of the drawing stays
  if (normal.a > 0.5 && told < 0.2) {
    float grey = dot(color, vec3(0.3, 0.59, 0.11));
    vec3 silver = vec3(0.86, 0.9, 1.0) * (0.3 + floor(grey * 5.0 + 0.5) / 5.0 * 0.85);
    color = mix(color, silver, told < 0.1 ? 0.5 : 0.82);
    normal = vec4(0.5, 0.5, 1.0, 1.0);
  }

  vec3 light = lighting(p, world.y, normal, dither);
  if (uQuality > 0.5) light += gasGlow(p, dither) * mix(0.34, 0.5, normal.a);
  color *= light;
  if (uQuality > 1.5) {
    // bloom for lamps only: a stepped halo that sits in the air
    for (int i = 0; i < 12; i++) {
      if (i >= uLightCount) break;
      float reach = uLights[i].z * 0.34;
      float a = max(0.0, 1.0 - length(uLights[i].xy - p) / reach);
      color += uLightColors[i].rgb * floor(a * a * 4.0 + 0.5 + dither) / 4.0 * 0.32 * uLights[i].w;
    }
  }
  float density;
  color = stinkFog(color, p, world, normal.a, dither, density);
  // gas drifts behind whoever is fighting, so nobody is ever lost in a cloud
  if (normal.a < 0.5) color = gasCloud(color, p, world, dither);
  if (uDim > 0.0 || uBlast.w > 0.0) color = signature(color, p, normal.a, dither);
  // dusk grade: a little warmth on top, violet in the shadows, more saturation
  float luma = dot(color, vec3(0.3, 0.59, 0.11));
  color = mix(vec3(luma), color, 1.1);
  color += vec3(0.012, 0.0, 0.028) * (1.0 - luma);
  finalColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
