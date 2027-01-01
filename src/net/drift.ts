/** Old and new place, and the way between them gets shorter with every step: nothing jumps. */
export class Drift {
  private readonly off = new Map<number, [number, number]>();

  /** It was shown there and belongs here now. */
  move(id: number, x: number, y: number): void {
    const [ox, oy] = this.off.get(id) ?? [0, 0];
    const [nx, ny] = [ox + x, oy + y];
    // that far is another place, not a mistake
    if (Math.hypot(nx, ny) > 150) this.off.delete(id);
    else if (Math.hypot(nx, ny) > 0.2) this.off.set(id, [nx, ny]);
  }
  /** About a tenth of a second from start to end. */
  step(): void {
    for (const [id, o] of this.off) {
      o[0] *= 0.68;
      o[1] *= 0.68;
      if (Math.hypot(o[0], o[1]) < 0.3) this.off.delete(id);
    }
  }
  at<T extends { x: number; y: number }>(id: number, o: T): T {
    const off = this.off.get(id);
    return off ? { ...o, x: o.x + off[0], y: o.y + off[1] } : o;
  }
  clear(): void {
    this.off.clear();
  }
}
