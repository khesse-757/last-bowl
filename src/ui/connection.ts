import { wordScreen } from './together';

export const connectionScreen = (back: () => void): HTMLElement =>
  wordScreen('Test my connection', 'Coming soon.', [{ text: 'Back', go: back }]);
