import { Builder } from '../level';
import type { V3 } from '../field';
import { DASH2 } from '../sim';
import { approach } from './kit';

const TAU = Math.PI * 2, ring = (n: number, r: number, turn = 0): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU + turn) * r, -Math.sin(i / n * TAU + turn) * r]);
/** A round floor in a moat of coffee inside a high rim. You land from the south and leave by the north. */
function arena(outer: number, stones: V3[], steps: Parameters<typeof approach>[3], sealed: 'shot' | 'mega') {
  const b = new Builder(-20, -16, 1.2), f = b.f; f.drum(0, 0, -20, 3, outer, outer - 3, 1.4); f.drum(0, 0, -5, 9, 26.5, 27.5, 1.2, { carve: true, k: 1.4 }); f.drum(0, 0, -20, 0, 17, 16, 0.8, { k: 0.8 });
  for (const [x, y, z] of stones) f.drum(x, z, -20, y, 2.4, 1.9, 0.5); b.pool(0, -1.5, 0, 28, 28, true); approach(b, [0, 3, outer - 3], 180, steps, { bottom: -20 }); b.cup(-3.4, 3, 29.2).goal(0, 3, -29.6).sealGoal(sealed, 1.9).heart(0, 0, 13);
  return b;
}
const finish = (b: Builder, dist = 12.5, pitch = 0.58) => { const w = [-99, 99] as const; b.guide(-16.5, 16.5, -3, 14, -16.5, 16.5, { look: 'boss', dist, pitch }).guide(...w, ...w, ...w, { look: 'travel', dist: 11, pitch: 0.5 }); };

/** A giant gobstopper that ricochets round a pinball table. */
export function gob() {
  const b = arena(35, [[0, 1.2, 21.4], [0, 1.2, -21.4], [15.2, 1.6, 15.2], [-15.2, 1.6, 15.2]], ['far', 'ledge'], 'shot');
  for (const [x, z] of ring(5, 8.6, 0.314)) b.f.drum(x, z, -2, 2.2, 1.5, 1.7, 0.5, { k: 0.5 });
  b.hint(0, 3, 29.4, 4, 'gobking').hint(0, 0, 0, 14, 'bounce').boss(0, 0, 0, 15.6, 3, 'King Gob', 'gob'); b.mint(0, 2.4, 21.4).mints([5, 3, 29.2], [20, 3, 21.6], 6).mints([-5, 3, 29.2], [-20, 3, 21.6], 6).mints([14, 3, -26], [21, 3, -21], 3).mints([-14, 3, -26], [-21, 3, -21], 3);
  b.coin(29.6, 3, 0).coin(-29.6, 3, 0).coin(0, 6.4, -21.4, true); for (const [x, z] of ring(5, 12.4)) b.plaque(x, 0, z, 2.8); for (const [x, z] of ring(5, 4.6)) b.plaque(x, 0, z, 2.2); for (const [x, z] of ring(6, 29.6)) b.plaque(x, 3, z, 2.3);
  b.life(26, 3, -14).islet(-61, 3, 0, DASH2); finish(b); return b.build({ id: 'gob', name: 'Gob Smacked', tooth: 'Wisdom tooth', theme: 'premolar', look: 'mint', blurb: 'Boss fight! King Gob never stops bouncing. Until he does.', par: 130 });
}

/** A heap of tartar in a cape, breathing through three vents. */
export function crud() {
  const b = arena(35, [[0, 1.2, 21.4], [0, 1.2, -21.4], [21.4, 1.2, 0], [-21.4, 1.2, 0]], ['ledge', 'far'], 'mega'); const v = ring(3, 10.4, Math.PI / 2);
  for (const [x, z] of v) { b.f.drum(x, z, -2, 0.7, 3.6, 2.6, 0.5, { k: 0.8 }); b.core(x, 0.7, z); }
  b.hint(0, 3, 29.4, 4, 'crud').hint(0, 0, 0, 15, 'vents').boss(0, 0, 0, 15.6, 4, 'Count Crud', 'crud').sweeper(0, 0, 0, 13, 1, 6.6); b.mint(0, 2.4, 21.4).mints([5, 3, 29.2], [20, 3, 21.6], 6).mints([-5, 3, 29.2], [-20, 3, 21.6], 6).mints([14, 3, -26], [21, 3, -21], 3).mints([-14, 3, -26], [-21, 3, -21], 3);
  b.coin(29.6, 3, 0).coin(-29.6, 3, 0).coin(0, 6.4, -21.4, true); for (const [x, z] of ring(3, 10.6, -Math.PI / 2)) b.plaque(x, 0, z, 3); for (const [x, z] of ring(6, 5.4)) b.plaque(x, 0, z, 2); for (const [x, z] of ring(6, 29.6, 0.3)) b.plaque(x, 3, z, 2.3);
  b.life(-26, 3, -14); finish(b, 13.5, 0.62); return b.build({ id: 'crud', name: 'Count Crud', tooth: 'Upper wisdom tooth', theme: 'premolar', look: 'night', blurb: 'Boss fight! He never leaves his tomb. Stop him breathing.', par: 150 });
}

/** The last fight: a runaway dentist's drill, and four lumps of chewed gum. */
export function drill() {
  const b = arena(36, [[0, 1.2, 21.4], [0, 1.2, -21.4], [15.2, 1.6, 15.2], [-15.2, 1.6, 15.2]], ['far', 'vast'], 'shot');
  for (const [x, z] of ring(8, 31.4, 0.39)) b.f.drum(x, z, -2, 8, 1.7, 1.2, 0.6, { k: 0.8 });
  b.hint(0, 3, 29.4, 4, 'drill').hint(0, 0, 0, 15, 'gum').boss(0, 0, 0, 15.6, 4, 'Dr. Drill', 'drill', ring(4, 9, Math.PI / 4).map(([x, z]) => [x, 0, z, 2.7])); b.mint(0, 2.4, 21.4).mints([5, 3, 29.2], [18, 3, 23], 5).mints([-5, 3, 29.2], [-18, 3, 23], 5).mints([10, 3, -27.4], [18, 3, -23], 3).mints([-10, 3, -27.4], [-18, 3, -23], 3);
  b.coin(29.6, 3, 0).coin(-29.6, 3, 0).coin(0, 6.4, -21.4, true); b.plaque(0, 0, 0, 3.4); for (const [x, z] of ring(4, 11)) b.plaque(x, 0, z, 3); for (const [x, z] of ring(6, 29.2, 0.52)) b.plaque(x, 3, z, 2.2);
  b.roller([[-14.6, 0, 5.4], [14.6, 0, 5.4]], 0.8, 6, 11).roller([[14.6, 0, -5.4], [-14.6, 0, -5.4]], 0.8, 6, 11, 0.5);
  finish(b, 16, 0.5); return b.build({ id: 'drill', name: 'Dr. Drill', tooth: 'Upper wisdom tooth', theme: 'premolar', look: 'storm', blurb: 'The last fight! The dentist has gone home. His drill has not.', par: 160 });
}
