const float BAYER[16] = float[16](
  0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

// Ordered dither, -0.5 to 0.5, locked to the pixel grid.
float bayer(ivec2 p) {
  return (BAYER[(p.y & 3) * 4 + (p.x & 3)] + 0.5) / 16.0 - 0.5;
}

vec4 noise(vec2 p) {
  return texture(uNoise, p / 256.0);
}

float hash(float n) {
  return fract(sin(n * 91.345) * 47453.545);
}
