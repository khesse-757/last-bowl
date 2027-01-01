import qrcode from 'qrcode-generator';

const WORDS = ['FUCK', 'CUNT', 'RAPE', 'FAGS', 'KKKK', 'NAZY'];

/** Four letters that are easy to read out loud. */
export function newCode(
  alphabet: string,
  length: number,
  random: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32,
): string {
  for (;;) {
    const code = Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join('');
    if (!WORDS.includes(code)) return code;
  }
}

/** The address of this page with the code behind a `#`, which a browser never sends to any server. */
export function linkTo(code: string, at: Pick<Location, 'origin' | 'pathname' | 'search'> = location): string {
  const keep = new URLSearchParams(at.search);
  // what somebody typed to test his own network is not for his friends
  for (const k of [...keep.keys()]) if (k !== 'meet') keep.delete(k);
  const search = keep.toString();
  return `${at.origin}${at.pathname}${search ? `?${search}` : ''}#${code}`;
}

/** The address of this page itself: as it is, with the code, so a reload finds the table again. */
export const hereWith = (code: string): string => `${location.pathname}${location.search}#${code}`;

/** Dark on light with a quiet edge, because cameras like it that way. */
export function qrOf(text: string): HTMLCanvasElement {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const canvas = document.createElement('canvas');
  const dot = 4;
  canvas.width = canvas.height = (n + 8) * dot;
  canvas.className = 'qr';
  canvas.setAttribute('aria-label', 'QR code to join');
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#fff6d8';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#120a20';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + 4) * dot, (y + 4) * dot, dot, dot);
  return canvas;
}

/** The phone's own share sheet, or the clipboard. Says what happened. */
export async function share(url: string, code: string): Promise<string> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'Fart Boyz: The Last Bowl', text: `Noodle night. The code is ${code}.`, url });
      return '';
    }
    await navigator.clipboard.writeText(url);
    return 'Link copied. Send it to your friends.';
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError' ? '' : `Tell your friends the code: ${code}`;
  }
}
