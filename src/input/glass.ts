/** The part of the screen the game is drawn on. On an upright phone it lies on its side, a quarter turn clockwise. */
export interface Glass {
  /** Size as the game sees it: sideways, even on an upright phone. */
  width: number;
  height: number;
  turned: boolean;
  /** Turned the other way round, for somebody who holds the phone with its top on the right. */
  other?: boolean;
}

export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const glass: Glass = { width: 0, height: 0, turned: false };

export const canTouch = (): boolean => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

/** What fits on a page of this size. Only a held device is ever turned, never a narrow window on a computer. */
export function layGlass(pageWidth: number, pageHeight: number, mayTurn: boolean, other = false): Glass {
  const turned = mayTurn && pageHeight > pageWidth;
  const [width, height] = turned ? [pageHeight, pageWidth] : [pageWidth, pageHeight];
  return { width, height, turned, other: turned && other };
}

/** Where a finger on the page is on the glass. */
export function onGlass(e: { clientX: number; clientY: number }, g: Glass = glass): { x: number; y: number } {
  if (!g.turned) return { x: e.clientX, y: e.clientY };
  return g.other ? { x: g.width - e.clientY, y: e.clientX } : { x: e.clientY, y: g.height - e.clientX };
}

/** The notch and the home bar, as the turned game sees them. */
export const turnEdges = (e: Edges, other = false): Edges =>
  other ? { top: e.left, right: e.top, bottom: e.right, left: e.bottom } : { top: e.right, right: e.bottom, bottom: e.left, left: e.top };
