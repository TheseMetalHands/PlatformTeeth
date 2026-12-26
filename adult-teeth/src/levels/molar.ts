import { Builder, NORTH } from '../level';

// Molar: roam the chewing surface, find three cavities and fill them to free the golden brush.
export function molar() {
  const b = new Builder(-34, -30, 1.4), f = b.f; type P3 = [number, number, number];
  f.box([0, -16, 0], [36, 16, 31], 3.4); f.box([0, -16, 0], [33.5, 17, 28.5], 3, 0, { k: 3 });
  // Four cusps with stepped sides, and the groove that parts them
  const cusp = (x: number, z: number, h: number, r: number) => { f.drum(x, z, -2, h * 0.36, r + 2.4, r + 0.6, 1.2, { k: 2.4 }); f.drum(x, z, -2, h * 0.68, r - 1, r - 2.4, 0.9, { k: 1.6 }); f.drum(x, z, -2, h, r - 4.2, r - 5, 0.8, { k: 1.2 }); };
  cusp(-19, -17, 8.4, 9.5); cusp(20, -16.5, 9, 10); cusp(-20, 18, 7.6, 9); cusp(20, 17.5, 8.4, 9.5);
  for (const [a, c] of [[[-34, 1.6, 0], [34, 1.6, 0]], [[0, 1.8, -29], [0, 1.8, 29]]] as [P3, P3][]) f.tube(a, c, 1.9, 1.9, { carve: true, k: 1.6 });
  f.drum(0, 0, -1, 2, 6.4, 5, 0.8, { k: 1.2 });

  // --- West cavity, "the well": down a winding stair, out by brush
  f.drum(-25, 0, -17, 3, 6.2, 6.8, 1.4, { carve: true, k: 0.8 });
  const well = (deg: number, r: number, y: number): P3 => { const a = deg * Math.PI / 180; return [-25 + Math.cos(a) * r, y, -Math.sin(a) * r]; };
  for (const [d, y] of [[30, -2.6], [88, -5.2], [146, -7.8], [204, -10.4], [262, -12.8]] as const) { const q = well(d, 5.2, y - 0.6); f.box(q, [1.9, 0.6, 2.1], 0.4, d * Math.PI / 180, { k: 0.5 }); }
  // --- North-east cavity: a tunnel under the cusp to a hollow with a hole in its roof
  f.tube([34, -5.4, -4], [24, -6, -7], 3.4, 3.4, { carve: true, k: 0.6 }); f.tube([24, -6, -7], [12, -8, -10], 3.4, 3.2, { carve: true, k: 0.8 }); f.tube([12, -8, -10], [9, -9, -17], 3.2, 3.2, { carve: true, k: 0.8 }); f.blob([13, -9, -19.6], [10, 6, 8], { carve: true, k: 1.2 });
  f.drum(28.5, -4.2, -8.4, 2, 3.7, 4.2, 0.6, { carve: true, k: 0.8 }); f.drum(9, -23, -10, 3, 3, 3.4, 0.6, { carve: true, k: 1 }); f.box([15, -14.4, -20], [10, 1.6, 11], 0.6, 0, { k: 0.6 });
  // --- South cavity: a coffee lake under an open sky
  f.box([1, -5, 21], [11.6, 6.6, 7.2], 2, 0, { carve: true, k: 1 }); f.box([14, -3, 10.4], [3.4, 5, 3.6], 1.2, 0, { carve: true, k: 0.8 }); f.drum(-7.4, 21, -14, -5, 3.4, 2.8, 0.5); f.drum(9.4, 16.8, -14, -5.4, 3, 2.4, 0.5); f.box([13, -8.4, 11.6], [3.6, 2.4, 3], 0.6, 0, { k: 0.6 });

  b.start(0, 0, 10, NORTH).hint(0, 0, 9.4, 5, 'cavities').goal(0, 2, 0); b.cup(-3.6, 0, 9.6);
  const top = (x: number, z: number, r: number, y = 12) => b.plaque(x, y, z, r);
  top(-7, 7, 3, 3); top(8, 6.6, 2.8, 3); top(-8, -7, 3, 3); top(8, -7.4, 3, 3); top(-1, -13, 2.6, 3); top(-15, 6, 2.8, 3); top(18, 3, 2.6, 3); top(-1, -23, 2.8, 3); top(-31, -10, 2.6, 3); top(32, 6, 2.6, 3); top(-31, 11, 2.6, 3); top(-19, -17, 3); top(20, -16.5, 3); top(-20, 18, 3); top(20, 17.5, 3);
  b.foe('gunk', [-8, 1, 8], [-13, 1, 5]).foe('bean', [9, 1, -8]).foe('gunk', [-2, 1, -13], [2, 1, -16]).foe('bug', [-9, 3, -10], [-5, 3, -5]).foe('crust', [17, 1, 3], [21, 1, 4.6], 1.6).foe('sour', [-19, 6, -9.4]).foe('gunk', [-31, 1, 9], [-31, 1, 14]);
  b.mints([-4, 1, 6], [-12, 1, 5], 4).mints([4, 1, 7], [14, 1, 5], 5).mints([-7, 1, -6], [-14, 1, -3], 4).mints([5, 1, -6], [9, 1, -9], 3).mints([-1, 1, -11], [-1, 1, -25], 6);
  b.caged(-7, 1, -26, 'mega');
  // Coins on three of the hard-to-reach places
  b.coin(-20, 12, 19.6).coin(27.5, -0.4, -27.6); b.mints([20, 12, -14.5], [20, 12, -18.5], 3).heart(20, 12, 17.5);

  b.hint(-17, 0, 0, 4, 'well').cup(-17.4, 1, 4); for (const [d, y] of [[30, -2.6], [88, -5.2], [146, -7.8], [204, -10.4], [262, -12.8]] as const) { const q = well(d, 5, y); b.plaque(...q, 1.7).mint(q[0], y + 0.8, q[2]); }
  b.foe('gunk', [-28, -16.4, 2.4], [-22.4, -16.4, 2.4], 2).foe('bug', [-27, -8, -1], [-23, -8, 1]); b.plug(-25, -12.6, 0, 2.9, 2.9, 0.5); b.core(-25, -17, 0); b.plaque(-25, -16.8, -2.6, 2.4).plaque(-27.4, -16.8, 1.8, 2.2); b.brush(-21.2, -16.8, -2, 42);
  b.hint(26, 1, -1, 5, 'tunnel').cup(25.4, 1, 0.4); b.plaque(28, -8, -4.8, 2.4).plaque(20, -9, -8, 2.4).plaque(12.4, -11, -10.4, 2.4).plaque(9.4, -12, -16, 2.2).plaque(14, -12, -21, 3).plaque(18.4, -12, -23, 2);
  b.foe('gunk', [22, -8.8, -7.6], [17, -9.6, -8.8], 2).foe('crust', [11.6, -11, -11], [9.6, -12, -15], 1.5).foe('gunk', [17, -12, -20], [17, -12, -25], 2); b.spike(15.4, -10, -10.4, 0.8); b.mints([25, -8, -6.6], [18, -9, -8.6], 4).mints([10, -11.6, -14], [11, -12, -19], 3); b.core(14, -12.6, -23.4); b.brush(8.9, -12.4, -23, 38);
  b.hint(4, 1, 11, 4.6, 'lake').cup(8.6, 1, 11.4); b.pool(1, -8.6, 21, 11.8, 8); b.wood(3.4, -2.2, 15.2, 1.5, 1.2).crumble(-0.6, -4, 19).core(-7.4, -5, 21); b.plaque(-7.4, -5, 21, 2.4).plaque(9.4, -5.4, 16.8, 2.2).plaque(13.4, -6, 11.6, 2.4); b.mover([4.4, -4.8, 20.6], [-2.6, -4.6, 24], 1.6, 1.6, 5); b.foe('bug', [-1, -2.4, 22], [4, -2.4, 18]);
  b.wood(12.4, -3.8, 9, 1.3, 1.2).wood(15.4, -1.4, 9.2, 1.3, 1.2); b.brush(-5.4, -5, 21, 27); b.coin(9.4, -1.6, 24.4, true).bubble(9.4, -3.4, 24).bubble(9.6, -4.4, 20.6);
  b.guide(-32.5, -17.5, -99, -2.4, -7, 7, { look: 'inner', ax: -25, az: 0, dist: 9.5, pitch: 0.7 }).guide(5, 30, -99, -3.6, -29, -5, { look: 'travel', dist: 7.5, pitch: 0.34 }).guide(-11, 13, -99, -1.6, 13.6, 29, { look: 'travel', dist: 11, pitch: 0.62 }).guide(-99, 99, -99, 99, -99, 99, { look: 'travel', dist: 11, pitch: 0.5 });
  return b.build({ id: 'molar', name: 'Cavity Country', tooth: 'First molar', theme: 'molar', blurb: 'Explore the crown and fill three deep cavities.', par: 260 });
}
