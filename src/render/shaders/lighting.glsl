// Point lights in three hard steps. Sprites with a normal map (normal.a = 1) turn toward the light.
vec3 lighting(vec2 p, float worldY, vec4 normal, float dither) {
  // the lane and the heroes on it always get the best light
  vec3 sum = mix(uAmbient, vec3(0.94, 0.9, 0.97), smoothstep(196.0, 214.0, worldY));
  sum = mix(sum, vec3(1.02, 1.0, 1.04), normal.a);
  vec3 n = normalize(normal.rgb * 2.0 - 1.0);
  for (int i = 0; i < 12; i++) {
    if (i >= uLightCount) break;
    vec4 L = uLights[i];
    vec2 to = L.xy - p;
    float att = max(0.0, 1.0 - length(to) / L.z);
    if (att <= 0.0) continue;
    float facing = clamp(dot(n, normalize(vec3(to, 30.0))) * 1.5, 0.0, 1.3);
    float lit = att * mix(1.0, facing, normal.a) * 3.0;
    float steps = floor(lit + 0.5 + dither * mix(0.55, 0.2, normal.a)) / 3.0;
    sum += uLightColors[i].rgb * min(steps, 1.0) * L.w * mix(1.0, 0.55, normal.a);
  }
  return sum;
}
