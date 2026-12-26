import { Builder } from '../level';
import { approach } from './kit';

// Wisdom tooth: a round arena in a moat of coffee, where a giant bean charges at anyone who drops in.
// Four stumps of enamel stop it dead; that is the moment to splat it.
export function roast() {
  const b = new Builder(-20, -16, 1.2), f = b.f;
  f.drum(0, 0, -20, 3, 35, 32, 1.4); f.drum(0, 0, -5, 9, 26.5, 27.5, 1.2, { carve: true, k: 1.4 }); f.drum(0, 0, -20, 0, 17, 16, 0.8, { k: 0.8 });
  for (const [x, z] of [[7, 7], [-7, 7], [7, -7], [-7, -7]]) f.drum(x, z, -2, 5.6, 1.75, 1.35, 0.6, { k: 0.7 });
  // Stepping stones: in from the south, out to the brush in the north, and a detour east and west
  for (const [x, z, y] of [[0, 21.4, 1.2], [0, -21.4, 1.2], [21.4, 0, 1.2], [-21.4, 0, 1.2]]) f.drum(x, z, -20, y, 2.4, 1.9, 0.5);
  b.pool(0, -1.5, 0, 28, 28, true); approach(b, [0, 3, 32], 180, ['ledge', 'wide'], { bottom: -20 }); b.caged(27.4, 3, -11.4, 'mega').hint(0, 3, 29.4, 4, 'roast').hint(0, 0, 0, 14, 'stun'); b.cup(-3.4, 3, 29.2).goal(0, 3, -29.6).boss(0, 0, 0, 15.6, 3, 'Big Roast');
  b.mints([0, 3, 27.6], [0, 1.2, 21.4], 1).mint(0, 2.4, 21.4).mints([5, 3, 29.2], [20, 3, 21.6], 6).mints([-5, 3, 29.2], [-20, 3, 21.6], 6).mints([14, 3, -26], [21, 3, -21], 3).mints([-14, 3, -26], [-21, 3, -21], 3); b.heart(0, 0, 13);
  b.coin(29.6, 3, 0).coin(-29.6, 3, 0).coin(0, 6.4, -21.4, true);
  b.plaque(0, 0, 10, 3).plaque(11, 0, 0, 2.8).plaque(-11, 0, 0, 2.8).plaque(0, 0, -11, 2.8).plaque(0, 0, 0, 3).plaque(21, 3, 20.6, 2.4).plaque(-21, 3, 20.6, 2.4).plaque(21, 3, -20.6, 2.4).plaque(-21, 3, -20.6, 2.4).plaque(29.6, 3, 0, 2.2).plaque(-29.6, 3, 0, 2.2);
  const w = [-99, 99] as const; b.guide(-16.5, 16.5, -3, 14, -16.5, 16.5, { look: 'boss', dist: 12.5, pitch: 0.58 }).guide(...w, ...w, ...w, { look: 'travel', dist: 11, pitch: 0.5 });
  return b.build({ id: 'roast', name: 'The Big Roast', tooth: 'Wisdom tooth', theme: 'premolar', blurb: 'Boss fight! A giant coffee bean guards the wisdom tooth.', par: 120 });
}
