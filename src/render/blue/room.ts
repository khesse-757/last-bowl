import { FLOOR } from '../../sim/rooms';
import { clampsOf, EYES, isOpen } from '../../sim/scenes/blue/inside';
import { BEAM, BOWL, KIND, OWN, POOL, ROOM } from '../../sim/scenes/blue/plan';
import { guestsOf, WHO } from '../../sim/scenes/blue/regulars';
import { skyOf } from '../../sim/scenes/blue/weapons';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';
import { behind } from './moon';

const BOARDS: Readonly<Record<number, string>> = { [OWN.chin]: 'bar', [OWN.ledge]: 'ledge', [OWN.shelf]: 'tongue' };

/** Inside: gold light, a bowl on strings, and a face on the wall that would like to talk about it. */
export function room(w: World, front: Put, clip: ClipOf, left: number, width: number): void {
  const put = behind(front);
  const { tick, b, part } = w.run;
  const n = 4 - clampsOf(w).length;
  const lean = part === STEP.deeper ? b : 0;
  const still = (sheet: string, name: string): number => clip(sheet, name).frames[0] ?? 0;
  put('cathedral', 0, 380 + lean * 6, 0, { tint: n > 2 ? 0xd8b8c8 : 0xe8d8e0 });
  face(w, put, clip, n, lean);
  const swing = Math.sin(tick * 0.02) * 2 + lean * 12;
  put('goldlight', 0, BOWL.x + lean * 9, 0, { alpha: 0.86 + Math.sin(tick * 0.05) * 0.06 });
  // four strings, and every bead of them sags a little
  for (const f of clampsOf(w)) {
    const on = isOpen(w, f);
    const [x, y] = [BOWL.x + swing + Math.sign(f.x - BOWL.x) * 20, BOWL.y];
    const steps = Math.ceil(Math.hypot(f.x - x, f.y - 26 - y) / 5);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const sag = Math.sin(u * Math.PI) * (10 + Math.sin(tick * 0.05 + f.tag) * 2) + (f.flash ? Math.sin(i + tick) * 3 : 0);
      put('cheesebead', still('cheesebead', on ? 'on' : 'off'), x + (f.x - x) * u, y + (f.y - 26 - y) * u + sag);
    }
  }
  front('soup', frameAt(clip('soup', 'loop'), tick), BOWL.x + swing, BOWL.y + 12 + (part === STEP.last ? Math.min(66, w.run.partT) : 0));
  for (const z of zonesOf(w, ZONE.plat)) {
    const name = BOARDS[z.owner];
    if (name) put('cheeseboard', still('cheeseboard', name === 'ledge' && z.w < 100 ? 'small' : name), z.x, z.y);
  }
  for (const f of clampsOf(w)) {
    const hot = f.tag === KIND.beam && zonesOf(w, ZONE.beam).length > 0 && tick % 20 < 10;
    front('clamp', still('clamp', f.flash > 0 ? 'hurt' : !isOpen(w, f) ? 'shut' : hot ? 'hot' : 'open'), f.x, f.y);
  }
  guests(w, front, clip);
  const { frames } = clip('cheesefloor', 'strip');
  for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32)
    put('cheesefloor', frames[((x / 32) % frames.length + frames.length) % frames.length] ?? 0, x, FLOOR + 1); // prettier-ignore
  if (n > 0 && part !== STEP.last) put('hotpool', frameAt(clip('hotpool', 'loop'), tick), (POOL.from + POOL.to) / 2, FLOOR + 3);
  // the walls come closer after the second string
  const close = part === STEP.deeper ? Math.min(1, w.run.b === undefined ? 1 : w.run.partT / 90) : n > 1 ? 1 : 0;
  const at = (k: 0 | 1): number => ROOM.wide[k] + (ROOM.tight[k] - ROOM.wide[k]) * close;
  put('cheeseside', 0, at(0), 0);
  put('cheeseside', 0, at(1), 0, { face: -1 });
}

/** Smug, then angry, then something else. */
function face(w: World, put: Put, clip: ClipOf, n: number, lean: number): void {
  const { tick, part } = w.run;
  const beams = zonesOf(w, ZONE.beam);
  const hurt = clampsOf(w).some((f) => f.flash > 0);
  const slams = skyOf(w);
  const upset = part === STEP.last || n > 2;
  const attacks = beams.some((z) => z.t < BEAM.fires) || (slams && slams.t < 130);
  const mouth = hurt
    ? 'bite'
    : attacks
      ? 'mad'
      : upset
        ? tick % 240 < 90
          ? 'wail'
          : 'sad'
        : tick % 300 < 110
          ? 'talk'
          : n > 1
            ? 'sad'
            : 'calm';
  const shake = hurt ? Math.sin(tick * 1.4) * 3 : 0;
  const x = BOWL.x + lean * 5 + shake;
  put('wallface', frameAt(clip('wallface', mouth), tick), x, 122 + Math.sin(tick * 0.03) * 1.5);
  const mood = hurt ? 'hurt' : attacks ? 'mad' : upset ? 'sad' : 'loop';
  const near = w.heroes.filter((h) => h.on).sort((a, b) => a.x - b.x)[0];
  EYES.forEach((e) => {
    const lids = frameAt(clip('mooneye', mood), tick);
    put('mooneye', lids, e.x + lean * 5 + shake, e.y);
    if (mood === 'hurt' || lids !== clip('mooneye', mood).frames[0]) return;
    const hot = beams.some((z) => z.x === e.x);
    const look = Math.max(-15, Math.min(15, ((near?.x ?? e.x) - e.x) / 14));
    put('moonpupil', clip('moonpupil', hot ? 'small' : 'loop').frames[0] ?? 0, e.x + look + lean * 5 + shake, e.y + 7, { tint: hot && tick % 8 < 4 ? 0xffc0a0 : undefined }); // prettier-ignore
  });
}

/** The regulars. Dinner is late, and somebody is in the way of it. */
function guests(w: World, put: Put, clip: ClipOf): void {
  const { tick } = w.run;
  for (const z of guestsOf(w)) {
    const { t } = z;
    if (z.owner === WHO.coo) {
      // in from the left with a wok in her feet, and out on the right
      const x = -90 + t * 4.7;
      const y = 92 + Math.sin(t * 0.04) * 16;
      put('coo', frameAt(clip('coo', 'act0'), tick), x, y, { face: 1 });
      if (t < 70) put('wok', clip('wok', 'down').frames[0] ?? 0, x + 6, y + 34);
    } else if (z.owner === WHO.hog) {
      if (t > 34) put('hoghole', frameAt(clip('hoghole', 'loop'), tick), 716, FLOOR);
      if (t > 34 && t < 150) put('hog', frameAt(clip('hog', 'salute'), tick), 800 - (t - 34) * 9, FLOOR, { face: -1 });
    } else if (z.owner === WHO.cook) {
      const x = t < 60 ? 60 + t * 1.6 : t < 180 ? 156 : 156 - (t - 180) * 2.6;
      put('cook', frameAt(clip('cook', 'stand'), tick), x, FLOOR - Math.abs(Math.sin(t * 0.2)) * (t < 60 || t > 180 ? 5 : 1), { face: t > 180 ? -1 : 1 }); // prettier-ignore
    } else if (z.owner === WHO.champ) {
      const [bar] = zonesOf(w, ZONE.plat, OWN.chin);
      if (!bar) put('champ', frameAt(clip('champ', 'walk'), tick), 760 - Math.min(290, t * 4.2), FLOOR, { face: -1 });
      else if (bar.y > 150)
        put('champ', frameAt(clip('champ', bar.y > FLOOR - 12 ? 'clean' : 'lift'), tick), bar.x, FLOOR + 14, { face: -1 });
      else put('champ', frameAt(clip('champ', 'lift'), tick), bar.x, bar.y + 134, { face: -1 });
    }
  }
}
