/** Anything with a place and a turn. */
interface Hung {
  pivot: { set(x: number, y: number): void };
  position: { set(x: number, y: number): void };
  rotation: number;
}

/** Turns a layer around the middle of the screen. `up` is how far it is raised, and it stays raised. */
export function spin(v: Hung, width: number, up: number, by: number): void {
  v.pivot.set(width / 2, 135 + up);
  v.position.set(width / 2, 135);
  v.rotation = by;
}
