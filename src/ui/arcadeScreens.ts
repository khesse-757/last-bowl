/** What is painted behind the actors on the screen of each machine. Small, loud, and a different color each. */
export const SCREEN = { width: 136, height: 88, x: 68, ground: 78 } as const;
type G = CanvasRenderingContext2D;
/** Paints one moment. What comes back is how high the hero floats, in pixels. */
export type Backdrop = (g: G, t: number) => number;

const box = (g: G, color: string, x: number, y: number, w: number, h: number): void => {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const disc = (g: G, color: string, x: number, y: number, r: number): void => {
  for (let row = -Math.round(r); row <= r; row++) {
    const half = Math.sqrt(Math.max(0, r * r - row * row));
    box(g, color, x - half, y + row, half * 2, 1);
  }
};
const sky = (g: G, colors: readonly string[]): void => {
  const h = Math.ceil(SCREEN.height / colors.length);
  colors.forEach((c, n) => box(g, c, 0, n * h, SCREEN.width, h));
};
const ground = (g: G, color: string, edge: string): void => {
  box(g, color, 0, SCREEN.ground - 4, SCREEN.width, 20);
  box(g, edge, 0, SCREEN.ground - 4, SCREEN.width, 2);
};
/** A house: a wall, a roof line and windows, some with the light on. */
const house = (g: G, x: number, top: number, w: number, wall: string, lit: string): void => {
  box(g, wall, x, top, w, SCREEN.ground - top);
  box(g, '#1a0f2e', x - 2, top - 3, w + 4, 4);
  for (let n = 0; n < Math.floor(w / 13); n++) box(g, n % 2 ? '#1a0f2e' : lit, x + 5 + n * 13, top + 8, 6, 8);
};

export const street: Backdrop = (g, t) => {
  sky(g, ['#1d1046', '#3b1d6e', '#6a2f8a', '#b0488f']);
  disc(g, '#ffe9a8', 112, 16, 8);
  house(g, 4, 30, 42, '#35205e', '#ffc857');
  house(g, 52, 40, 30, '#2b1a50', '#ff9a4a');
  house(g, 90, 26, 42, '#35205e', '#ffc857');
  ground(g, '#2a1c4c', '#7d5bb0');
  // the lamp never was quite right
  box(g, '#120a20', 84, 34, 2, 42);
  disc(g, t % 97 < 6 ? '#a8743a' : '#ffd166', 85, 33, 4);
  return 0;
};

export const roofs: Backdrop = (g, t) => {
  sky(g, ['#0d1440', '#1f2f78', '#2f56a8', '#4f8fd0']);
  for (let n = 0; n < 9; n++) box(g, '#dfeaff', (n * 47 + 9) % 134, (n * 19 + 4) % 40, 1, 1);
  for (let n = 0; n < 6; n++) box(g, '#1b2a66', n * 25 - 4, 44 + ((n * 17) % 15), 19, 50);
  // two roofs and nothing in between
  for (const x of [-6, 88]) {
    box(g, '#6b2a44', x, SCREEN.ground, 54, 12);
    box(g, '#ff7a5a', x - 2, SCREEN.ground - 2, 58, 3);
  }
  for (const [x, y] of [[66, 24], [110, 34]] as const) {
    const bob = Math.round(Math.sin(t * 0.05 + x) * 2);
    disc(g, '#8fa032', x, y + bob, 10);
    disc(g, '#d9e85c', x, y + bob, 7);
    box(g, '#ff5f6b', x - 4, y + bob - 5, 8, 10);
    box(g, '#ffd166', x - 2, y + bob - 3, 4, 6);
  }
  return 0;
}; // prettier-ignore

export const laundry: Backdrop = (g, t) => {
  sky(g, ['#43165a', '#8a2b6a', '#d84a6e', '#ff8a6a']);
  box(g, '#fff6d8', 0, 12, SCREEN.width, 1);
  const wash = ['#5be3d8', '#fff6d8', '#ffc857', '#ff5f6b', '#fff6d8', '#5be3d8'];
  wash.forEach((c, n) => {
    const sway = Math.round(Math.sin(t * 0.06 + n) * 1.5);
    box(g, c, 8 + n * 23 + sway, 13, 6, 12);
    box(g, c, 8 + n * 23 + sway, 22, 11, 5);
    box(g, '#3b1d4e', 8 + n * 23 + sway, 15, 6, 2);
  });
  ground(g, '#5a2350', '#ffb36a');
  return 0;
};

const stinker = (g: G, x: number, y: number, r: number, t: number): void => {
  const spots = Array.from({ length: 6 }, (_, n) => (n / 6) * Math.PI * 2 + t * 0.02);
  for (const [color, more] of [['#3c4a16', 2], ['#8fa032', 0]] as const)
    for (const a of spots) disc(g, color, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, r * 0.58 + more);
  disc(g, '#c6d858', x - r * 0.15, y - r * 0.25, r * 0.55);
  for (const s of [-1, 1]) {
    box(g, '#1a140a', x + s * r * 0.34 - 2, y - 3, 4, 5);
    box(g, '#fff6d8', x + s * r * 0.34 - 1, y - 1, 2, 2);
  }
  box(g, '#1a140a', x - r * 0.3, y + r * 0.36, r * 0.6, 2);
}; // prettier-ignore

export const sky4: Backdrop = (g, t) => {
  sky(g, ['#0a5a78', '#0f8f9c', '#4fc4b0', '#b8ecc0']);
  box(g, '#0b4a5c', 0, 64, 34, 20);
  box(g, '#0b4a5c', 100, 58, 40, 24);
  ground(g, '#135a50', '#8affb0');
  const up = 24 + Math.sin(t * 0.045) * 7;
  // he flies on it, so it comes out below him
  for (let n = 0; n < 5; n++) {
    const age = ((t >> 1) + n * 7) % 35;
    const y = Math.min(SCREEN.ground - 4, SCREEN.ground - up + age * 0.9);
    disc(g, age < 18 ? '#8affb0' : '#3bd671', SCREEN.x - 26 - age * 0.45 + Math.sin(n * 2) * 3, y, 3 + age * 0.14);
  }
  stinker(g, 96, 28 + Math.sin(t * 0.04) * 4, 16, t);
  stinker(g, 120, 62 + Math.sin(t * 0.05 + 2) * 3, 8, t);
  stinker(g, 22, 20 + Math.sin(t * 0.05 + 4) * 3, 9, t);
  return up;
};
