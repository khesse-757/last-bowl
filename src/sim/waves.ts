import { FOE } from './state';

/** Five waves make a loop. The fifth is the big cheese. Each loop comes back harder. */
export function waveList(wave: number, crew: number): number[] {
  const loop = Math.floor((wave - 1) / 5);
  const extra = loop * 2 + (crew - 1) * 2 + (crew > 2 ? 3 : 0);
  const socks = (n: number) => Array.from({ length: n + extra }, () => FOE.sock as number);
  const { cologne, cheese } = FOE;
  switch ((wave - 1) % 5) {
    case 0:
      return socks(6);
    case 1:
      return [...socks(3), cologne, ...socks(3), cologne, ...(crew > 2 ? [cologne] : [])];
    case 2:
      return [cologne, ...socks(4), cologne, ...socks(4), cologne];
    case 3:
      return [cologne, ...socks(4), cologne, cologne, ...socks(5), cologne, ...(loop || crew > 2 ? [cologne] : [])];
    default:
      return [cheese, ...Array.from({ length: loop + 2 + Math.floor(crew / 2) }, () => FOE.sock as number)];
  }
}
