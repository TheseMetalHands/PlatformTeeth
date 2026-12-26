import { Builder, EAST } from '../level';
import { DOUBLE } from '../sim';

// Incisor: a fast run along the biting edge. The way on is always east.
export function incisor() {
  const b = new Builder(-26, -13, 1.4), f = b.f, D = 32;
  // The edge itself, chipped into five stretches.
  f.road([{ x: -4, y: 0, z: 0, w: 4.6 }, { x: 12, y: 0, z: 0, w: 4.6 }, { x: 22, y: 1.2, z: 2.5, w: 3.4 }, { x: 33, y: 2, z: 5, w: 3.2 }], D, 0.6, 0.12);
  f.road([{ x: 38.5, y: 2, z: 5, w: 3 }, { x: 48, y: 1, z: 2, w: 3 }, { x: 58, y: 2, z: -2, w: 3.4 }, { x: 70, y: 2, z: -2, w: 3.6 }], D, 0.6, 0.12);
  f.box([65, 2.6, -2], [5.6, 1.9, 3.6], 0.6);
  f.road([{ x: 78.5, y: 4, z: -2, w: 4.4 }, { x: 98, y: 4, z: -2, w: 4.8 }], D, 0.6, 0.12);
  f.road([{ x: 118, y: 5, z: 0, w: 4 }, { x: 126, y: 5, z: 0, w: 4 }], D, 0.6, 0.12); f.drum(130, 0, -28, 11, 4.4, 3.4);
  f.road([{ x: 168, y: 2, z: 4, w: 4.6 }, { x: 182, y: 2, z: 4, w: 4 }, { x: 190, y: 3, z: 2, w: 1.5 }, { x: 200, y: 3.6, z: -2, w: 1.35 }, { x: 208, y: 4, z: -3, w: 1.6 }], D, 0.55, 0.12);
  f.road([{ x: 228, y: 6, z: -2, w: 4.5 }, { x: 240, y: 6, z: -2, w: 4 }, { x: 262, y: 1.5, z: 2, w: 3.6 }, { x: 272, y: 1.5, z: 2, w: 5.4 }], D, 0.6, 0.12);
  // Growth waves
  f.blob([45, 1.2, 3.2], [2.6, 1.5, 4], { k: 1.4 }); f.blob([53, 1.2, 0], [2.4, 1.6, 4], { k: 1.4 });
  // Side ledges that hide the coins, and a pillar half way along the long zip
  f.drum(62, 9.5, -28, 5, 3, 2.1); f.drum(148, 8.8, -28, 4.5, 3, 2.3); f.drum(194, 9.5, -28, -1.2, 3.4, 2.8);

  b.start(-3, 0, 0, EAST).hint(-2, 0, 0, 7, 'move').hint(9, 0, 0, 5, 'jump');
  b.plaque(5, 0, 1.5, 2.8).plaque(10, 0, -1.8, 2.6).plaque(17, 0.6, 1.6, 2.8).plaque(25, 1.5, 3, 3).plaque(31, 2, 4.6, 2.4);
  b.mints([3, 0, 0], [11, 0, 0], 5).mints([15, 0.5, 1], [29, 1.8, 4], 7); b.foe('gunk', [20, 1.5, 0.5], [20, 1.5, 4.6]).hint(16, 0, 1, 5, 'stomp'); b.foe('gunk', [28, 2, 5.8], [28, 2, 2.4], 2.6, 0.4);
  b.mints([34, 4.6, 5], [38, 4.6, 5], 3, true, 1);
  b.plaque(41, 2, 4.4, 2.6).plaque(48, 1.4, 1.6, 2.8).plaque(56, 2, -1.6, 2.8).plaque(66, 4.5, -2, 3); b.mints([42, 2, 4], [56, 2, -1.4], 7); b.foe('bug', [50, 4, -0.6], [47, 4, 4]); b.foe('crust', [56, 2, 0], [56, 2, -4], 1.8).hint(52, 2, 0, 5, 'crust');
  b.coin(62, 5, 9.5).bubble(61, 7.2, 4.4); b.mints([72, 7, -2], [76.5, 7, -2], 3, true, 1.2).hint(67, 4.5, -2, 4.5, 'dash');
  b.cup(80.5, 4, -4.6).plaque(83, 4, -2, 3).plaque(89, 4, -4, 2.8).plaque(90, 4, 0.4, 2.8).plaque(96, 4, -2, 3); b.foe('bean', [90, 4, -2]).foe('bean', [96, 4, 0.5]).hint(82, 4, -2, 5, 'bean'); b.mints([84, 4, 1], [95, 4, 1], 5);
  b.crumble(102.5, 4.2, -2).crumble(106.4, 4.8, 0).crumble(110.4, 5.2, -1.6).crumble(114, 5.2, 0.4).hint(98, 4, -2, 3.4, 'crumble'); b.mints([102.5, 5.4, -2], [106.4, 6, 0], 2, true).mints([110.4, 6.4, -1.6], [114, 6.4, 0.4], 2, true);
  b.plaque(120, 5, 0, 3).plaque(130, 11, 0, 2.6).brush(124.2, 5, 0, 26).hint(121, 5, 0, 3.4, 'brush').heart(119, 5, -2.8).mints([124.2, 7.5, 0], [124.2, 12, 0], 4, true);
  b.zip([133.5, 14, 0], [150, 9.5, 2], [172, 5.6, 4]).hint(130, 11, 0, 4, 'zip').coin(148, 4.5, 8.8).bubble(149, 6.6, 5).zip([148.5, 7.2, 8.8], [168, 5, 6.5]); b.mints([138, 11.4, 0.5], [164, 5.6, 3.5], 7, true, -0.4); b.plaque(148, 4.5, 8.8, 2.2);
  b.cup(173, 2, 6.6).plaque(174, 2, 3, 3).plaque(181, 2, 4.6, 2.8).plaque(190, 3, 2, 2).plaque(197, 3.4, -0.8, 2).plaque(205, 3.9, -2.6, 2); b.foe('sour', [208, 4, -3]).hint(184, 2, 3.8, 5, 'sour'); b.foe('gunk', [180, 2, 6.4], [180, 2, 1.6], 2.6); b.mints([188, 2.8, 2.6], [205, 3.9, -2.6], 8);
  b.coin(194, -1.2, 9.5).brush(195, -1.2, 8.6, 21).bubble(193, 1.6, 5.6); 
  b.mover([212.5, 4.2, -6], [212.5, 4.2, 2], 1.7, 1.7, 4.4).mover([219, 5, 2], [219, 5, -6], 1.7, 1.7, 4.4); b.mints([218, 6.6, -2], [218, 6.6, -2], 1, true);
  b.cup(230, 6, 0.6).plaque(233, 6, -2, 3).plaque(239, 6, -2, 3).plaque(247, 4.6, -0.8, 3).plaque(255, 3, 0.8, 3).plaque(266, 1.5, 2, 3.4); b.hint(236, 6, -2, 5, 'rush');
  for (const [i, x] of [243, 247.5, 252, 256.5].entries()) b.foe('gunk', [x, 6 - (x - 240) * 0.2, (x - 240) * 0.18 - 4], [x, 6 - (x - 240) * 0.2, (x - 240) * 0.18], 2.4, i * 0.25); b.mints([242, 5.6, -1.6], [260, 2, 1.7], 8); b.goal(272, 1.5, 2); b.islet(90, 4, -23, DOUBLE);

  const all = [-99, 99] as const; b.guide(-20, 34, ...all, ...all, { look: 'dir', yaw: EAST, dist: 10 }).guide(34, 58, ...all, ...all, { look: 'dir', yaw: EAST + 0.18 }).guide(126, 170, ...all, ...all, { look: 'dir', yaw: EAST - 0.1, dist: 11.5, pitch: 0.5 }).guide(170, 212, ...all, ...all, { look: 'dir', yaw: EAST + 0.22 }).guide(58, 300, ...all, ...all, { look: 'dir', yaw: EAST });
  return b.build({ id: 'incisor', name: 'The Long Edge', tooth: 'Central incisor', theme: 'incisor', blurb: 'A flat-out run along the biting edge.', par: 110 });
}
