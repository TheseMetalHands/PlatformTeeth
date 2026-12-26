import { LevelBuilder, T } from '../level';
import { cocoon } from './gates';

// Canine: one long climb to the tip, with a soda flood chasing the second half.
export function canine() {
  const b = new LevelBuilder(32, 132);
  const H = 132;
  // The fang narrows towards the tip.
  for (let y = 0; y < H; y++) {
    const inset = 2 + Math.floor(Math.max(0, 60 - y) / 12);
    b.fill(0, y, inset, 1); b.fill(32 - inset, y, inset, 1);
  }
  b.fill(0, 126, 32, 6);
  b.startAt(6, 126);
  b.hint(4, 121, 9, 'climb');

  // A. Stairs of enamel.
  b.fill(11, 124, 4, 2); b.gunk(17, 126, 27);
  b.fill(17, 121, 5, 1); b.ledge(24, 118, 6); b.fill(15, 115, 6, 1); b.gunk(16, 115, 20);
  b.ledge(8, 113, 5); b.fill(2, 110, 5, 1); b.bug(10, 109.5, 14);
  b.mints(18, 120, 3); b.mints(25.5, 117, 3); b.mints(9, 112, 3); b.mints(3, 109, 3);
  b.ledge(9, 107, 4);
  b.checkpoint(4, 110);

  // B. Wall-jump chimney.
  b.fill(14, 95, 2, 12); b.fill(20, 98, 2, 12); b.fill(16, 109, 6, 1);
  b.fill(14, 107, 2, 1);
  b.hint(15.5, 106, 5, 'wall');
  b.clear(14, 104, 2, 4); b.ledge(14, 108, 2);
  b.mints(18, 106, 5, 0, -2);
  b.fill(22, 98, 4, 1); b.crust(22.5, 98, 25.5);
  b.coin(28, 104); b.ledge(26, 105, 4);
  b.fill(5, 96, 5, 1); b.heart(6, 95);

  // C. Swing across the hollow.
  b.ledge(26, 95, 4); b.fill(20, 92, 4, 1); b.mints(21, 91, 2);
  b.rope(15.5, 82.5, 6.2, 0.9, 2.9);
  b.fill(4, 88, 5, 1); b.mints(14, 89.6, 4);
  b.bug(7, 86, 10); b.mover(4, 85, 10, 81, 3, 4.5);
  b.fill(13, 79, 6, 1); b.gunk(13.6, 79, 18.4);
  b.ledge(22, 77, 4); b.fill(26, 74, 4, 1); b.checkpoint(28, 74);
  b.coin(3, 80);

  // D. Soda rises: bubbles, biscuits and a chimney.
  b.soda = { triggerY: 73.2 * T, startY: 84 * T, stopY: 24 * T, speed: 62 };
  b.hint(19, 71, 9, 'soda');
  b.ledge(20, 71, 4); b.bubble(17, 70); b.bubble(13.5, 67.5); b.bubble(10, 65);
  b.mints(17, 67.6, 3, -3.5, -2.5);
  b.fill(4, 63, 5, 1);
  b.crumble(10, 60.5, 2); b.crumble(14, 58, 2); b.crumble(18, 56, 2); b.crumble(22, 54, 2);
  b.mints(11, 59.4, 4, 4, -2);
  b.fill(24, 51, 6, 1); b.checkpoint(26, 51);
  b.fill(17, 39, 2, 9); b.fill(23, 37, 2, 11);          // chimney
  b.mints(21, 47, 5, 0, -2); b.ledge(19, 50, 4);
  b.fill(25, 41, 3, 1); b.coin(26.4, 40);
  b.ledge(12, 38, 4); b.sour(13, 38, 1, 2.6);
  b.fill(5, 35, 5, 1); b.checkpoint(7, 35);

  // E. The tip.
  b.brush(10, 35, 2, 1300); b.ledge(10, 35, 2);
  b.fill(12, 28, 5, 1); b.bug(18, 25.5, 21);
  b.ledge(20, 26, 4); b.mover(17, 23, 11, 20, 3, 4);
  b.fill(7, 18, 4, 1); b.crust(7.6, 18, 10.4);
  b.bubble(13.5, 16); b.bubble(17, 13.7); b.mints(13.5, 14, 2, 3.5, -2);
  b.fill(12, 9, 8, 1); b.ledge(20, 11, 3);
  b.clear(12, 9, 8, 1); b.fill(11, 9, 4, 1); b.ledge(15, 9, 5);
  b.goalAt(13, 9);
  cocoon(b, 25, 113);
  return b.build({ id: 'canine', name: 'Fang Tower', tooth: 'Canine', theme: 'canine', blurb: 'Climb to the tip before the soda gets you.', par: 110, spot: 12, route: [[19, 121], [27, 118], [18, 115], [10, 113], [4, 110], [24, 98], [28, 95], [22, 92], [6, 88], [16, 79], [24, 77], [28, 74], [7, 63], [26, 51], [7, 35], [14, 28], [9, 18]] });
}
