import { STEP } from '../sim/scenes/finale';
import { SCENE_ROOMS } from '../sim/scenes/rooms';
import { button, el } from './dom';
import { pageScreen } from './page';

/** Where the levels start. The last fight is long, so it has more than one way in. */
export const LEVELS: readonly { title: string; words: string; scene: number; part: number }[] = [
  ...SCENE_ROOMS.map((room, i) => ({ title: room.title, words: room.words ?? '', scene: i + 1, part: 0 })),
  { title: 'Blue Moon', words: 'It takes the street apart', scene: 8, part: STEP.siege },
  { title: 'On the moon', words: 'Run, and do not look down', scene: 8, part: STEP.surface },
  { title: 'Inside the moon', words: 'Four strings, two eyes', scene: 8, part: STEP.inside },
  { title: 'The last stand', words: 'Everybody lands one', scene: 8, part: STEP.stand },
];
/** "5. The noodle truck" */
export const levelName = (scene: number): string => `${scene}. ${SCENE_ROOMS[scene - 1]?.title ?? ''}`;

/** Level Select: any level, for the crew that was picked one screen before. `now` is where the story is. */
export function sceneSelect(now: number, go: (scene: number, part: number) => void, back: () => void, more?: Node): HTMLElement {
  const list = el('div', 'levels');
  for (const level of LEVELS) {
    const b = button(level.part ? level.title : levelName(level.scene), () => go(level.scene, level.part));
    b.append(el('small', '', level.words));
    if (!level.part && level.scene === now) b.classList.add('here');
    list.append(b);
  }
  return pageScreen({ title: 'Level Select', back, body: more ? [list, more] : [list], name: 'level-page' });
}
