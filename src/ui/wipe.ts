/** A round hole that closes on the crew when a scene ends and opens again on the next one. No hard cuts. */
export class Wipe {
  /** 0 is shut, 1 is open. */
  private open = 1;
  private going = 0;
  private x = 240;
  private y = 150;

  /** Starts shut and opens. */
  begin(): void {
    this.open = 0;
    this.going = 1 / 24;
  }
  shut(): void {
    if (this.going >= 0 && this.open > 0) this.going = -1 / 22;
  }
  get closed(): boolean {
    return this.open <= 0;
  }
  look(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }
  step(): void {
    this.open = Math.max(0, Math.min(1, this.open + this.going));
    if (this.open === 1 || this.open === 0) this.going = 0;
  }
  draw(g: CanvasRenderingContext2D): void {
    if (this.open >= 1) return;
    const { width, height } = g.canvas;
    const r = Math.round(this.open ** 1.6 * Math.hypot(width, height));
    g.fillStyle = '#07060d';
    g.beginPath();
    g.rect(0, 0, width, height);
    if (r > 2) g.arc(Math.max(0, Math.min(width, this.x)), Math.max(0, Math.min(height, this.y)), r, 0, Math.PI * 2);
    g.fill('evenodd');
  }
}
