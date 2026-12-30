/** The part of the screen the game is drawn on. On an upright phone it lies on its side, a quarter turn clockwise. */
export interface Glass {
  /** Size as the game sees it: sideways, even on an upright phone. */
  width: number;
  height: number;
  turned: boolean;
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
export function layGlass(pageWidth: number, pageHeight: number, mayTurn: boolean): Glass {
  const turned = mayTurn && pageHeight > pageWidth;
  return turned ? { width: pageHeight, height: pageWidth, turned } : { width: pageWidth, height: pageHeight, turned };
}

/** Where a finger on the page is on the glass. */
export function onGlass(e: { clientX: number; clientY: number }, g: Glass = glass): { x: number; y: number } {
  return g.turned ? { x: e.clientY, y: g.height - e.clientX } : { x: e.clientX, y: e.clientY };
}

/** The notch and the home bar, as the turned game sees them. */
export const turnEdges = (e: Edges): Edges => ({ top: e.right, right: e.bottom, bottom: e.left, left: e.top });
