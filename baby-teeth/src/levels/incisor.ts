import { LevelBuilder } from '../level';
import { perch } from './gates';

// Central incisor: a fast left-to-right run along the biting edge.
// Teaches one idea at a time, then chains them for the last stretch.
export function incisor() {
  const b = new LevelBuilder(236, 21);
  const g = b.path(0, 13);
  b.fill(0, 0, 2, 13);
  b.startAt(5, 13);

  // Walk, polish, jump.
  g.flat(9); b.hint(4, 9, 9, 'move');
  g.up(1).flat(3).up(1).flat(4);              // x 20, y 11
  b.mints(9, 11.4, 4); b.hint(15, 7, 8, 'jump');
  g.down(1).flat(3);                          // x 25, y 12
  g.step(-2).flat(4);                         // ledge up, x 29, y 10
  b.mints(26, 9.2, 3);
  g.gap(3); b.arc(28.5, 9, 4, 1.6);           // x 32
  g.step(1).flat(8);                          // x 40, y 11
  b.gunk(33.5, 11, 39); b.hint(31, 6, 10, 'stomp');
  g.gap(3); g.step(-1).flat(3);               // x 46, y 10
  b.arc(39.5, 10, 4, 1.8);

  // Dash over a wide gap.
  g.up(1).flat(5);                            // x 53, y 9
  b.hint(46, 4, 9, 'dash');
  g.gap(7); b.mints(54, 7.4, 6);              // x 60
  g.step(2).flat(4);                          // x 64, y 11
  b.checkpoint(62, 11);

  // First floss line.
  g.up(1).flat(3);                            // x 69, y 10
  b.hint(64, 5, 9, 'zip');
  b.zip(69.5, 6.6, 85, 10.2); b.mints(72, 8.7, 6, 2, 0.46);
  g.gap(15); g.step(2).flat(6);               // x 90, y 12
  b.coin(77.5, 5.3); b.bubble(74, 7.2);

  // Bouncy brush up to a crust.
  g.flat(4);                                  // x 94
  b.brush(91, 12, 2);
  g.step(-5).flat(11);                        // x 105, y 7
  b.mints(92, 9.5, 4, 0, -1.5);
  b.crust(97, 7, 103); b.hint(94, 2.4, 11, 'splat');
  g.down(2).flat(3);                          // x 112, y 9

  // Biscuit bridge.
  b.crumble(113, 9, 2); b.crumble(116, 9, 2); b.crumble(119, 8, 2);
  b.mints(113.5, 8, 7, 1.2, -0.1);
  g.gap(11); g.step(-1).flat(5);              // x 128, y 8
  b.checkpoint(125, 8);
  b.coin(117.5, 12.5); b.ledge(116, 14, 3); b.bubble(120.5, 12.4);

  // Rolling bumps with company.
  g.down(1).flat(1).down(1).flat(4).up(1).flat(2).up(1).flat(3).down(2).flat(3); // x 149, y 10
  b.gunk(133.5, 10, 136.5); b.bug(140, 6.2, 144, 0.5); b.sour(151, 10, -1, 2.4);
  b.mints(131, 8, 4); b.mints(139, 6.9, 5);
  g.flat(4);                                  // x 153
  b.heart(152, 9);

  // Floss swing.
  b.hint(149, 5, 7, 'rope');
  b.rope(158.5, 1.5, 6.2, 0.85, 2.9);
  g.gap(11); g.step(-1).flat(6);              // x 170, y 9
  b.mints(157, 9, 4);

  // Moving cotton rolls, then a wall hop.
  b.mover(171, 9, 177, 9, 3, 4.4); b.mover(184, 9, 184, 4, 3, 4.4, 0.5);
  b.mints(173, 7.4, 6);
  g.gap(18); g.step(-3).flat(6);              // x 194, y 6
  b.checkpoint(194, 6);
  g.step(-4).flat(1);                         // x 195 wall top y 2
  b.hint(187, 1.4, 8, 'wall');
  g.step(1).flat(2);                          // x 197 y3
  b.mints(195.5, 1.8, 2);

  // Final sprint: a long floss line, dash gap and a run to the crown.
  b.zip(198.5, 0.8, 214, 8.6); b.mints(201, 3.2, 6, 2, 1);
  g.gap(16); g.step(8).flat(5);               // x 218, y 11
  g.up(1).flat(1);                            // x 221, y 10
  b.gunk(217.6, 11, 221.4); b.bubble(207, 8.5); b.coin(207, 2.2);
  g.gap(4); g.step(1).flat(20);
  b.arc(221, 9, 4, 1.7);
  b.life(62.6, 4.8);
  perch(b, 34, 11); b.goalAt(231, 11);
  return b.build({ id: 'incisor', name: 'The Biting Edge', tooth: 'Central incisor', theme: 'incisor', blurb: 'A fast run along the edge of the front tooth.', par: 75, spot: 14 });
}
