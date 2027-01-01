/** What does not fit, or what somebody made up. Whoever reads a message catches this and throws the message away. */
export class BadMessage extends Error {}

/** Whole numbers in as few bytes as they need. */
export class Writer {
  private bytes = new Uint8Array(512);
  private view = new DataView(this.bytes.buffer);
  at = 0;

  private room(n: number): void {
    if (this.at + n <= this.bytes.length) return;
    const more = new Uint8Array(Math.max(this.bytes.length * 2, this.at + n));
    more.set(this.bytes);
    this.bytes = more;
    this.view = new DataView(more.buffer);
  }
  u8(v: number): void {
    this.room(1);
    this.bytes[this.at++] = v;
  }
  u16(v: number): void {
    this.room(2);
    this.view.setUint16(this.at, v);
    this.at += 2;
  }
  f32(v: number): void {
    this.room(4);
    this.view.setFloat32(this.at, v);
    this.at += 4;
  }
  u32(v: number): void {
    this.room(4);
    this.view.setUint32(this.at, v);
    this.at += 4;
  }
  /** Seven bits a byte. */
  num(v: number): void {
    let n = v >>> 0;
    while (n > 127) {
      this.u8((n & 127) | 128);
      n >>>= 7;
    }
    this.u8(n);
  }
  /** The same with a sign. */
  int(v: number): void {
    this.num((v << 1) ^ (v >> 31));
  }
  add(bytes: Uint8Array): void {
    this.room(bytes.length);
    this.bytes.set(bytes, this.at);
    this.at += bytes.length;
  }
  done(): Uint8Array {
    return this.bytes.slice(0, this.at);
  }
}

export class Reader {
  at = 0;
  private readonly view: DataView;
  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  get left(): number {
    return this.bytes.length - this.at;
  }
  private take(n: number): number {
    if (this.left < n) throw new BadMessage('too short');
    this.at += n;
    return this.at - n;
  }
  u8(): number {
    return this.bytes[this.take(1)] as number;
  }
  u16(): number {
    return this.view.getUint16(this.take(2));
  }
  u32(): number {
    return this.view.getUint32(this.take(4));
  }
  f32(): number {
    const v = this.view.getFloat32(this.take(4));
    if (!Number.isFinite(v)) throw new BadMessage('not a number');
    return v;
  }
  num(): number {
    let v = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const b = this.u8();
      v |= (b & 127) << shift;
      if (b < 128) return v >>> 0;
    }
    throw new BadMessage('endless number');
  }
  int(): number {
    const v = this.num();
    return (v >>> 1) ^ -(v & 1);
  }
}
