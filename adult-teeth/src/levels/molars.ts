import { Builder } from '../level';
import type { V3 } from '../field';
import { ALL, approach } from './kit';

const TAU = Math.PI * 2;
/** The broad chewing surface: a rounded slab with a raised rim. */
function slab(hx: number, hz: number, floorY = -30, filth = 1.35) { const b = new Builder(floorY, floorY + 5, filth); b.f.box([0, floorY / 2 - 1, 0], [hx, 1 - floorY / 2, hz], 3.4); return b; }
/** A stepped cusp to hop up, three tiers high. */
const cusp = (b: Builder, x: number, z: number, h: number, r: number) => { b.f.drum(x, z, -2, h * 0.36, r + 2.4, r + 0.8, 1.1, { k: 2 }); b.f.drum(x, z, -2, h * 0.68, r - 0.8, r - 2, 0.9, { k: 1.4 }); b.f.drum(x, z, -2, h, r - 3.6, r - 4.2, 0.8, { k: 1 }); };
const spread = (b: Builder, y: number, pts: [number, number][], r = 2.8) => { for (const [x, z] of pts) b.plaque(x, y, z, r); };
/** A round shaft with a stair winding down it. Returns points on it: angle, radius, height. */
const shaft = (b: Builder, x: number, z: number, r: number, bottom: number, steps: [number, number][]) => { b.f.drum(x, z, bottom, 3, r, r + 0.4, 1.2, { carve: true, k: 0.8 }); const at = (deg: number, q: number, y: number): V3 => [x + Math.cos(deg * TAU / 360) * q, y, z - Math.sin(deg * TAU / 360) * q]; for (const [d, y] of steps) { b.f.box(at(d, r - 1, y - 0.6), [1.9, 0.6, 2.1], 0.4, d * TAU / 360, { k: 0.5 }); b.plaque(...at(d, r - 1.2, y), 1.6); const q = at(d, r - 1.2, y); b.mint(q[0], y + 0.8, q[2]); } return at; };

/** Four cusps, four challenges, a cavity on top of each. */
export function corners() {
  const b = slab(30, 28), f = b.f; f.drum(0, 0, -1, 1.6, 6.4, 5.2, 0.8, { k: 1.2 });
  // North-west: a stepped cusp. North-east: a wheel. South-west: chomping stones. South-east: rising air.
  cusp(b, -18, -16, 9, 9.4); f.drum(18, -17, -2, 11, 6.4, 5, 0.8, { k: 1.6 }); f.drum(-18, 17, -2, 7, 6, 4.8, 0.8, { k: 1.4 }); f.drum(18, 17, -2, 12, 6.2, 4.8, 0.8, { k: 1.6 });
  approach(b, [0, 0, 25.6], 180, ['far']); b.caged(26, 0, -9, 'mega').hint(0, 1.6, 2, 6, 'corners').goal(0, 1.6, -1.4); b.cup(3.4, 1.6, 1.4); spread(b, 1.5, [[-8, 2], [8, 2], [0, -10], [0, 12], [-9, -5], [10, -6], [-8, 11], [9, 10], [-26, 0], [26, 0], [0, 23], [0, -23]]);
  b.core(-18, 9, -16).plaque(-18, 9, -16, 2.6).cup(-7.6, 0, -11).foe('gunk', [-18, 4, -8.2], [-13, 4, -9.4], 1.6).foe('crust', [-18, 7, -10.6], [-15, 7, -11.4], 1.4).foe('sour', [-10.4, 4, -19]).mints([-9.6, 4, -15], [-11, 4, -20], 3).coin(-27, 0, -25);
  b.core(18, 11, -17).plaque(18, 11, -17, 2.8).cup(8, 0, -15); b.wheel([9.4, 6.6, -17], 5, 5, 1.5, 1.5, 10, 0); b.hint(9.4, 0, -12, 4.4, 'wheel').foe('bug', [16, 13, -14.6], [20, 13, -14.6], 1.8).coin(9.4, 7, -17, true).heart(26, 0, -24);
  const st: V3[] = [[-7.8, 1.6, 18], [-10.6, 3.6, 22.4], [-10.8, 5.2, 14]]; for (const [i, p] of st.entries()) { f.drum(p[0], p[2], -2, p[1], 2.5, 2.1, 0.5, { k: 0.8 }); b.plaque(...p, 1.7).hammer(...p, 1.8, 3.3, i * 0.33).mint(p[0], p[1] + 0.9, p[2]); } b.core(-18, 7, 17).plaque(-18, 7, 17, 2.8).cup(-4, 0, 17.6).hint(-5.6, 0, 18, 3.6, 'chomp').coin(-26, 0, 25);
  b.updraft(9.6, 17, 2.4, -1, 15); b.mints([9.6, 6, 17], [9.6, 12.6, 17], 4, true).hint(8, 0, 14, 4.6, 'updraft').core(18, 12, 17).plaque(18, 12, 17, 2.8).cup(5.6, 0, 21).foe('crust', [16, 12, 14.8], [20, 12, 14.8], 1.4).life(18, 14.4, 17, true);
  b.foe('bean', [-9, 0, 4]).foe('gunk', [8, 0, 1], [12, 0, 4]).foe('gunk', [-2, 0, 21], [3, 0, 21]).foe('bean', [24, 0, 2]).foe('gunk', [-26, 0, -4], [-26, 0, 4]).mints([-8, 0, 0], [-24, 0, 0], 5).mints([8, 0, 0], [24, 0, 0], 5).mints([0, 0, 8], [0, 0, 20], 4).mints([0, 0, -8], [0, 0, -20], 4);
  b.guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12, pitch: 0.5 });
  return b.build({ id: 'corners', name: 'Four Corners', tooth: 'First molar', theme: 'molar', blurb: 'Four cusps, four ways up, four cavities to fill.', par: 200 });
}

/** Tunnels under the crown, and most of them are flooded. */
export function caves() {
  const b = slab(29, 25), f = b.f; f.drum(0, 0, -1, 1.8, 6, 5, 0.8, { k: 1.2 }); cusp(b, 0, -17, 6.4, 7.6);
  approach(b, [0, 0, 22.6], 180, ['far', 'ledge']); b.caged(13, 0, -21, 'mega').hint(0, 1.8, 2, 5, 'caves').goal(0, 1.8, -1).cup(3.4, 1.8, 1); spread(b, 1.5, [[-8, 4], [8, 4], [0, 10], [-10, -8], [10, -8], [-20, -18], [20, -18], [0, 20], [-24, 4], [24, 4]]); b.plaque(0, 6.4, -17, 2.8).coin(0, 6.4, -17).mints([-6, 0, 6], [6, 0, 6], 4);
  b.foe('gunk', [-6, 0, 10], [2, 0, 11]).foe('bean', [9, 0, -5]).foe('gunk', [-10, 0, -6], [-13, 0, -10]).foe('sour', [22, 0, -14]);
  // West: a big round cave with a lake, open at the top
  f.drum(-17, 13, -15, 3, 9, 7, 1.4, { carve: true, k: 1 }); b.pool(-17, -11.6, 13, 9.4, 9.4, true); const isle = (x: number, z: number, y: number, r: number): V3 => { f.drum(x, z, -18, y, r + 0.5, r, 0.5); b.plaque(x, y, z, r * 0.85); return [x, y, z]; };
  b.wood(-11, -2.6, 11.6, 1.6, 1.5).wood(-13.4, -5.4, 7.4, 1.5, 1.5); isle(-18.6, 7.4, -8, 2.2); isle(-23, 12, -8.6, 2); b.crumble(-20.4, -8.8, 16.4, 1.2, 1.2); b.core(...isle(-16, 14.4, -9.4, 3)); b.brush(...isle(-11.6, 16.6, -9, 1.8), 34); b.mints([-11.6, -5, 16.6], [-11.6, 1, 16.6], 4, true).foe('bug', [-22, -6, 14], [-18, -6, 17]).cup(-9, 0, 8).hint(-9.6, 0, 9, 4, 'lake'); b.coin(-24, -5.4, 16.4, true).bubble(-23.6, -7.6, 16);
  // East: a sloping tunnel to a chamber with a hole in the roof
  f.tube([29, -4.6, 0], [20, -5.6, 4], 3.4, 3.4, { carve: true, k: 0.7 }); f.tube([20, -5.6, 4], [16, -7.6, 12], 3.4, 3.4, { carve: true, k: 0.8 }); f.blob([17, -8, 17], [9.4, 6.4, 7], { carve: true, k: 1.2 }); f.drum(24.6, 1.4, -4, 3, 3.6, 4, 0.6, { carve: true, k: 0.8 }); f.drum(10.4, 18, -11, 3, 3, 3.4, 0.6, { carve: true, k: 1 }); f.box([17, -13.6, 17], [9, 1.4, 7], 0.6, 0, { k: 0.6 });
  b.cup(20, 0, 1).hint(21, 0, 1, 4, 'tunnel').plaque(24, -8, 2, 2.4).plaque(18.6, -10, 7.6, 2.4).plaque(17, -12, 14, 2.6).plaque(21.6, -12, 18, 2.4).foe('gunk', [21, -8.8, 4], [17.4, -9.8, 9], 1.8).foe('crust', [14, -12, 14], [20, -12, 14], 1.6).core(20, -12.2, 19.4).seal(20, -12.2, 19.4, 'shot', 1.9).brush(10.6, -12, 18, 37); b.mints([22, -8.6, 3.6], [17, -10.4, 11], 4).coin(23.4, -11, 14.4); 
  // North-west: straight down a stair to a sealed cavity
  const at = shaft(b, -19, -9, 5.8, -15, [[300, -2.6], [2, -5.2], [64, -7.8], [126, -10.4]]); b.cup(-12.4, 0, -13).hint(-13, 0, -11, 3.6, 'well').foe('bug', at(200, 2, -6.4), at(20, 2, -6.4), 2).plug(-19, -10.8, -9, 2.8, 2.8, 0.5).core(-19, -15, -9).plaque(...at(270, 3.4, -15), 2).plaque(...at(90, 3.4, -15), 2).brush(...at(180, 3.8, -15), 40).foe('gunk', at(240, 3.6, -15), at(300, 3.6, -15), 1.6); b.life(...at(210, 4.2, -9.6), true);
  b.heart(-24, 0, -2); b.guide(-25, -13, -99, -2.2, -15, -3, { look: 'inner', ax: -19, az: -9, dist: 9.5, pitch: 0.72 }).guide(-27, -7, -99, -1.6, 3, 24, { look: 'inner', ax: -17, az: 13, dist: 11, pitch: 0.66 }).guide(5, 30, -99, -2, -4, 25, { look: 'travel', dist: 8, pitch: 0.36 }).guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 11.5, pitch: 0.5 });
  return b.build({ id: 'caves', name: 'Coffee Caves', tooth: 'Second molar', theme: 'molar', blurb: 'Three flooded caves run under this crown. Fill them all.', par: 220 });
}

/** A bowl of warm wind with ledges all the way round. */
export function breezy() {
  const b = slab(30, 28, -30), f = b.f; f.drum(0, 0, -14, 4, 21, 24, 2, { carve: true, k: 1.6 }); f.drum(0, 0, -20, -14, 21.6, 21, 0.5, { k: 0.6 });
  const pillar = (x: number, z: number, y: number, r: number): V3 => { f.drum(x, z, -16, y, r + 1.4, r, 0.7, { k: 1 }); b.plaque(x, y, z, r * 0.85); return [x, y, z]; };
  spread(b, 0, [[0, 25], [-17, 20.6], [17, 20.6], [-26, 6], [26, 6], [-26, -8], [26, -8], [-15, -22], [15, -22], [0, -25]], 2.7); approach(b, [0, 0, 25.6], 180, ['far']); b.hint(0, 0, 24.6, 6, 'updraft').cup(3.4, 0, 25).foe('gunk', [-14, 0, 22], [-19, 0, 19]).foe('bean', [18, 0, 20]).foe('gunk', [26, 0, -4], [26, 0, 2]).foe('crust', [-26, 0, -6], [-26, 0, 2], 1.8).foe('sour', [0, 0, -26]).coin(0, 0, -23.4).mints([26, 0, 4], [26, 0, -10], 5).mints([-26, 0, 4], [-26, 0, -10], 5);
  // Floor of the bowl
  spread(b, -14, [[-8, 8], [9, 9], [-10, -7], [8, -10], [-15, 2], [15, 1], [0, 15], [0, -15]], 2.8); b.foe('bean', [-9, -14, 5]).foe('gunk', [7, -14, 9], [12, -14, 6]).foe('gunk', [-12, -14, -4], [-7, -14, -9]).foe('crust', [6, -14, -11], [11, -14, -7], 1.7).sweeper(0, -14, 14.6, 4.4, 2, 4.4).mints([-12, -14, 9], [-15, -14, -2], 4).mints([12, -14, -8], [15, -14, 2], 4).cup(5, -14, 16.4);
  const vent = (x: number, z: number, top: number, speed = 8) => { b.updraft(x, z, 2.5, -15, top, speed); for (let y = -8; y < top - 2; y += 3.4) b.mint(x, y, z); }; vent(-16, 9, 4.5); vent(16, -9, 4.5);
  pillar(0, 0, -4, 4); b.core(0, -4, 0).seal(0, -4, 0, 'mega', 1.9).hint(0, -4, 0, 4, 'rockdoor').cup(0, -14, -7); vent(6.8, 3, 1); pillar(-11, -12, -7, 2.8); b.core(-11, -7, -12); b.wood(-6.4, -11.8, -14.6, 1.5, 1.4).wood(-10, -9.4, -17.6, 1.5, 1.4); pillar(12.6, 11, 3, 2.6); b.core(12.6, 3, 11); vent(7.4, 13.6, 8);
  b.wood(-4.6, 0.2, -8.6, 1.5, 1.5).coin(-4.6, 1.4, -8.6, true).life(3, 3.4, -19, true).updraft(3, -19.4, 2.2, -15, 5, 8); f.drum(0, 0, -5, -4, 3.9, 3.9, 0.4); b.heart(-16, -14, -3); b.coin(17.6, -14, -5); b.goal(-19, 0, -20); b.plaque(-19.6, 0, -19.6, 2.8);
  b.guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12.5, pitch: 0.52 });
  return b.build({ id: 'breezy', name: 'Breezy Basin', tooth: 'Upper second molar', theme: 'molar', look: 'storm', blurb: 'Warm air pours out of a deep bowl. Float to every cavity.', par: 200 });
}

/** Down one root and up the other, with coffee behind. */
export function rootCanal() {
  const b = slab(27, 21, -46, 1.3), f = b.f; f.drum(0, 0, -1, 1.6, 5, 4.2, 0.8, { k: 1.2 });
  approach(b, [-2, 0, 18.6], 180, ['ledge', 'far']); b.hint(-2, 0, 13, 5, 'root').cup(-5.4, 0, 12.6); spread(b, 1.5, [[0, 9], [-8, 14], [9, 13], [0, -12], [-12, -15], [12, -15], [22, 10], [-22, 12]], 2.7); b.foe('gunk', [4, 0, 12], [10, 0, 12]).foe('bean', [0, 0, -12]).foe('crust', [-10, 0, -15], [-15, 0, -14], 1.7).foe('gunk', [21, 0, 8], [22, 0, 13], 1.8).coin(-23, 0, -16).mints([6, 0, 13], [21, 0, 12], 5);
  // The way down
  const L = shaft(b, -14, 0, 6.6, -36, [[40, -2.6], [92, -5.2], [144, -7.8], [196, -10.4], [330, -16.4], [22, -19], [128, -23.4], [180, -26], [284, -30.6]]);
  b.wood(...L(262, 5.2, -13.4), 1.5, 1.5).wood(...L(74, 5.2, -21.2), 1.5, 1.5).crumble(...L(232, 5.2, -28.3), 1.4, 1.4); b.foe('bug', L(120, 1.6, -9), L(300, 1.6, -9), 2).foe('bug', L(0, 1.6, -24), L(180, 1.6, -24), 2); b.cup(...L(340, 5.3, -16.4)); b.coin(...L(74, 1, -17), true); b.plaque(...L(0, 0, -36), 3).plaque(...L(180, 4, -36), 2.2).core(...L(150, 2.6, -36)).seal(...L(150, 2.6, -36), 'mega', 1.8).hint(...L(0, 0, -36), 6, 'canal').foe('gunk', L(260, 4, -36), L(200, 4, -36), 1.8);
  // A low passage to the second root
  f.tube([-12, -33.4, 0], [14, -33.4, 0], 3.2, 3.2, { carve: true, k: 0.8 }); b.plaque(-3, -36.4, 0, 2.4).plaque(3, -36.4, 0, 2.4).foe('crust', [-3, -36.4, 0], [4, -36.4, 0], 1.6).mints([-5, -36, 0], [6, -36, 0], 4);
  const R = shaft(b, 14, 0, 6.4, -36, [[250, -33.6], [198, -31], [146, -28.4], [40, -22.8], [348, -20.2], [230, -14.2], [178, -11.6], [70, -5.6], [18, -3]]);
  b.cup(...R(100, 3, -36)).heart(...R(60, 3.6, -36)); b.wood(...R(93, 5, -25.6), 1.5, 1.5).crumble(...R(290, 5, -17.2), 1.4, 1.4).wood(...R(124, 5, -8.6), 1.5, 1.5); b.foe('bug', R(0, 1.6, -22), R(180, 1.6, -22), 1.8).coin(...R(290, 1.4, -14.4), true).life(...R(0, 0, -7), true); b.wood(...R(-34, 5, -1), 1.4, 1.4); b.plaque(...R(0, 0, -36), 3).hint(...R(100, 3, -36), 5, 'coffee');
  b.flood(-44, -3.4, 1.2, 0, 2); b.cup(22.6, 0, -2).plaque(22, 0, -4, 2.6); b.goal(0, 1.6, 0);
  b.guide(-21, -7, -99, -2, -7, 7, { look: 'inner', ax: -14, az: 0, dist: 10.5, pitch: 0.7 }).guide(7.4, 21, -99, -2, -7, 7, { look: 'inner', ax: 14, az: 0, dist: 10.5, pitch: 0.62 }).guide(-8, 8, -99, -10, -6, 6, { look: 'dir', yaw: Math.PI / 2, dist: 8, pitch: 0.3 }).guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 11.5, pitch: 0.5 });
  return b.build({ id: 'rootcanal', name: 'Root Canal', tooth: 'Second molar', theme: 'molar', look: 'night', blurb: 'All the way down one root. Then race the coffee up the other.', par: 220 });
}

/** A works yard of ice belts, hammers and bars. */
export function factory() {
  const b = slab(30, 27), f = b.f; const deck = (x: number, z: number, hx: number, hz: number, y: number) => { f.box([x, y / 2 - 1, z], [hx, y / 2 + 1, hz], 0.8, 0, { k: 0.8 }); };
  approach(b, [0, 0, 24.6], 180, ['ledge', 'vast']); b.hint(0, 0, 22, 6, 'corners').cup(4, 0, 22.6); spread(b, 0, [[-8, 22], [9, 21], [0, 15], [-25, 20], [25, 20], [0, 5], [0, -5], [-26, 2], [26, 2], [0, -24]], 2.7);
  // Press room, west
  deck(-16, 6, 7.4, 8, 3); b.wood(-6.4, 1.6, 8, 1.6, 1.6); for (const [i, p] of [[-12, 10], [-12, 2], [-20, 10], [-20, 2]].entries()) { b.hammer(p[0], 3, p[1], 2.6, 3.4, i * 0.25).plaque(p[0], 3, p[1], 2.5).mint(p[0], 3.8, p[1]); } b.core(-16, 3, 6).cup(-6, 0, 11.6).hint(-7, 0, 9, 3.6, 'chomp').foe('gunk', [-22, 3, 6], [-19, 3, 6], 1.6);
  // Cold store, east
  deck(17, 8, 7, 7.4, 4.6); for (const [x, z] of [[7.6, 14], [7.6, 9.4]] as const) b.ice(x, z > 12 ? 1.8 : 3.4, z, 1.7, 1.8); for (const [x, z] of [[13, 11.6], [13, 6], [20, 4.6]] as const) b.ice(x, 4.72, z, 2.3, 2.3); b.spike(16.6, 4.6, 8.6, 1.2).core(21, 4.6, 12).seal(21, 4.6, 12, 'shot', 1.8).plaque(21, 4.6, 11.4, 2.8).foe('bean', [21, 4.6, 8]).cup(4.6, 0, 11.6).hint(6, 0, 13, 3.4, 'ice').coin(24.6, 0, -1).mints([13, 5.4, 11], [19.6, 5.4, 5], 4, true);
  // Mixing tower, north: up by wheel, along under the bars
  f.drum(-14, -15, -2, 9, 8, 6.6, 0.8, { k: 1.4 }); b.wheel([-4, 5, -15], 4.4, 4, 1.5, 1.5, 9, 0).sweeper(-14, 9, -15, 6, 2, 4.6).core(-14, 9, -15).cup(-4, 0, -8.6).hint(-4, 0, -10, 4, 'wheel'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.plaque(-14 + Math.cos(a) * 4.4, 9, -15 + Math.sin(a) * 4.4, 2.2); } b.life(-22.6, 5.6, -21, true).bubble(-22.4, 2.4, -21);
  // Chimney, north-east
  f.drum(16, -15, -2, 13, 6, 4.6, 0.8, { k: 1.4 }); b.updraft(7.4, -17, 2.4, -1, 18, 8); b.mints([7.4, 6, -17], [7.4, 15, -17], 4, true).core(16, 13, -15).plaque(16, 13, -15, 2.8).cup(8, 0, -10.4).hint(8, 0, -12, 4, 'updraft').coin(7.4, 18.8, -17, true).foe('crust', [14, 13, -13.4], [18, 13, -13.4], 1.4);
  b.roller([[-27, 0, -25], [27, 0, -25]], 0.9, 6, 14).roller([[28, 0, 24.4], [-28, 0, 24.4]].map(([x, y, z]) => [x * 0.96, y, z - 6.4]) as V3[], 0.9, 6, 16); b.foe('gunk', [-2, 0, 4], [3, 0, 4]).foe('gunk', [3, 0, -4], [-2, 0, -4]).foe('sour', [25, 0, 17]).heart(-26, 0, -3).coin(-26, 0, 25).mints([0, 0, 17], [0, 0, -6], 7); f.drum(0, 0, -1, 1.4, 3.6, 2.8, 0.6, { k: 1 }); b.goal(0, 1.4, 0);
  b.guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12, pitch: 0.52 });
  return b.build({ id: 'factory', name: 'The Filling Factory', tooth: 'Upper first molar', theme: 'molar', look: 'premolar', blurb: 'Presses, ice and a chimney. Clock in and fill four cavities.', par: 220 });
}

/** The crown after dark, when everything comes out to eat. */
export function midnight() {
  const b = slab(31, 28), f = b.f; cusp(b, -18, 16, 8, 8.6); cusp(b, 19, -15, 9.4, 9); cusp(b, -19, -16, 6.6, 8); f.drum(0, 0, -6, 3, 8, 9, 1.4, { carve: true, k: 1.4 }); f.drum(18, 16, -16, 3, 7.4, 7.8, 1.4, { carve: true, k: 1 });
  approach(b, [0, 0, 25.6], 180, ['far', 'vast']); b.hint(0, 0, 20, 5, 'midnight').cup(-4, 0, 21).goal(0, -6, 0); spread(b, 1, [[6, 21], [-6, 13], [8, 11], [-13, 1], [13, -1], [0, -14], [-26, 2], [27, 3], [4, -23], [-6, -23], [28, 24]], 2.7); b.plaque(0, -6, 4.4, 2.4).plaque(0, -6, -4.4, 2.4);
  b.foe('bean', [-9, 0, 9]).foe('bean', [12, 0, 4]).foe('bean', [0, 0, -13]).foe('bean', [-12, 0, -4]).foe('sour', [27, 0, 1]).foe('sour', [-27, 0, 0]).foe('gunk', [4, 0, 12], [9, 0, 14]).foe('gunk', [-3, 0, -20], [3, 0, -20]).foe('bug', [-6, 2, 14], [-2, 2, 16]).foe('crust', [-3, -6, 4], [3, -6, 4], 1.7).foe('gunk', [3, -6, -4], [-3, -6, -4]); b.brush(5.4, -6, 0, 26).mints([-8, 0, 12], [-13, 0, 2], 5).mints([12, 0, -4], [2, 0, -14], 5).mints([5.4, -3, 0], [5.4, 1, 0], 3, true);
  b.core(-18, 8, 16).seal(-18, 8, 16, 'shot', 1.8).plaque(-18, 8, 16, 2.6).cup(-9, 0, 20).foe('crust', [-18, 5.6, 21.2], [-14.4, 5.6, 19.8], 1.4).foe('gunk', [-9.4, 2.9, 15], [-10.6, 2.9, 10.4], 1.7); b.core(19, 9.4, -15).seal(19, 9.4, -15, 'mega', 1.8).plaque(19, 9.4, -15, 2.8).cup(9, 0, -18).foe('sour', [19, 6.5, -9.4]).foe('gunk', [10.4, 3.4, -15], [11.6, 3.4, -20], 1.7).coin(27.4, 0, -25);
  b.core(-19, 6.6, -16).plaque(-19, 6.6, -16, 2.6).cup(-9, 0, -20).foe('crust', [-19, 4.6, -11.4], [-15.4, 4.6, -12.4], 1.4).sweeper(-19, 6.6, -16, 3.2, 1, 3).coin(-28, 0, 25);
  // The pit in the corner: hop down the stair in the dark
  const P = (deg: number, r: number, y: number): V3 => [18 + Math.cos(deg * TAU / 360) * r, y, 16 - Math.sin(deg * TAU / 360) * r]; for (const [d, y] of [[150, -2.8], [90, -5.6], [30, -8.4], [330, -11.2], [262, -13.6]] as const) { f.box(P(d, 6, y - 0.6), [2, 0.6, 2.2], 0.4, d * TAU / 360, { k: 0.5 }); b.plaque(...P(d, 5.8, y), 1.7); const q = P(d, 5.8, y); b.mint(q[0], y + 0.8, q[2]); } b.core(...P(0, 0, -16)).plaque(...P(120, 4.4, -16), 2.4).plaque(...P(240, 4, -16), 2.4).foe('gunk', P(60, 4, -16), P(140, 4, -16), 1.8).foe('bug', P(0, 2, -8), P(180, 2, -8), 2).brush(...P(182, 4.6, -16), 41).life(...P(210, 5, -9.4), true).cup(10, 0, 9.4).hint(11, 0, 10, 4, 'pit'); b.coin(...P(330, 2, -9), true).heart(24, 0, 25.6);
  b.guide(10, 26, -99, -2.4, 8, 24, { look: 'inner', ax: 18, az: 16, dist: 10.5, pitch: 0.7 }).guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12, pitch: 0.52 });
  return b.build({ id: 'midnight', name: 'Midnight Snack', tooth: 'Upper second molar', theme: 'molar', look: 'night', blurb: 'Lights out, and the whole crown is crawling. Fill four cavities.', par: 230 });
}

/** A gold crown, built like a castle. */
export function golden() {
  const b = slab(32, 29, -30, 1.25), f = b.f; const wall = (x0: number, z0: number, x1: number, z1: number) => { const hx = Math.abs(x1 - x0) / 2, hz = Math.abs(z1 - z0) / 2; f.box([(x0 + x1) / 2, 2, (z0 + z1) / 2], [Math.max(hx, 2.4), 4.6, Math.max(hz, 2.4)], 0.5, 0, { k: 0.6 }); };
  // Ring wall with a gate to the south, four corner towers and the keep
  wall(-22, 16, -5, 16); wall(5, 16, 22, 16); wall(-22, -18, 22, -18); wall(-22, -18, -22, 16); wall(22, -18, 22, 16); for (const [x, z, h] of [[-22, 16, 9.4], [22, 16, 11], [22, -18, 13], [-22, -18, 15]] as const) { f.drum(x, z, -2, h, 5, 4.4, 0.5, { k: 0.8 }); b.plaque(x, h, z, 2.6); } f.drum(0, -2, -2, 7, 7.6, 7, 0.6, { k: 1 }); f.drum(0, -2, 6, 14, 5, 4.6, 0.6, { k: 0.8 }); f.drum(0, -2, 13, 21, 3.4, 3.6, 0.6, { k: 0.8 });
  approach(b, [0, 0, 26.6], 180, ['vast']); b.hint(0, 0, 24, 6, 'castle').cup(4, 0, 24.6); spread(b, 0, [[-10, 24], [10, 24], [0, 16], [-14, 9], [14, 9], [-14, -8], [14, -8], [0, 9.4], [0, -13]], 2.7); b.hammer(0, 0, 16, 3, 3.2).foe('gunk', [-9, 0, 24], [-15, 0, 24]).foe('bean', [11, 0, 24]).foe('bean', [-14, 0, 2]).foe('gunk', [13, 0, 4], [13, 0, 10]).foe('sour', [15, 0, -12]).foe('crust', [-15, 0, -11], [-10, 0, -13], 1.7).roller([[-15.6, 0, 11.6], [15.6, 0, 11.6]], 0.85, 5.4, 12).mints([0, 0, 20], [0, 0, 9], 4).mints([-14, 0, 8], [-14, 0, -10], 5).mints([14, 0, 8], [14, 0, -10], 5);
  // Up on the wall by brush, then a tour of the towers
  b.brush(-14, 0, 5, 24).hint(-14, 0, 8, 4, 'brush'); for (const [x, z] of [[-14, 16], [14, 16], [-22, -2], [22, -2], [-10, -18], [10, -18], [0, -18]]) b.plaque(x, 6.6, z, 2.4); b.wood(-15.4, 5, 10.8, 1.4, 1.4).core(-22, 9.4, 16).cup(-22, 6.6, 9.4).foe('gunk', [-22, 6.6, 5], [-22, 6.6, -9], 2.2).foe('bug', [-21, 8.6, -4], [-23, 8.6, 2]); b.wood(-22, 8.4, 10.6, 1.4, 1.2).mints([-22, 6.6, 6], [-22, 6.6, -10], 5);
  b.wheel([-17.4 + 3.6, 11, -18], 3.8, 4, 1.4, 1.4, 8.4, Math.PI / 2).core(-22, 15, -18).cup(-8, 6.6, -18).foe('crust', [-6, 6.6, -18], [4, 6.6, -18], 1.8).sweeper(6, 6.6, -18, 2.4, 1, 3); b.ice(11, 8.6, -18, 1.6, 1.6).ice(15, 10.6, -18, 1.6, 1.6).core(22, 13, -18).foe('gunk', [22, 6.6, 5], [22, 6.6, -8], 2.2).mints([22, 6.6, 6], [22, 6.6, -9], 5).cup(22, 6.6, 8.6); b.updraft(28.6, 10, 2.3, -1, 17, 8); b.mints([28.6, 6, 10], [28.6, 13, 10], 3, true).core(22, 11, 16).coin(28.6, 17.4, 10, true); for (const x of [10, 14.6]) b.hammer(x, 6.6, 16, 2, 3.2, x / 20); b.life(-29.4, 3.4, -25, true).bubble(-29.2, 0.8, -25).plaque(28, 0, 10, 2.6).plaque(-28, 0, -10, 2.6);
  // The keep
  b.wood(9.6, 2.4, 3.4, 1.5, 1.5).wood(8.4, 4.8, 7, 1.5, 1.5); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; b.plaque(Math.cos(a) * 5.9, 7, -2 + Math.sin(a) * 5.9, 1.6); } b.cup(4.4, 7, 2.2); for (const [i, a] of [0.9, 1.75, 2.6].entries()) b.wood(Math.cos(a) * 6.6, 9 + i * 1.9, -2 - Math.sin(a) * 6.6, 1.4, 1.4); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.plaque(Math.cos(a) * 4.1, 14, -2 + Math.sin(a) * 4.1, 1.3); } b.coin(0, 9, 5.8, true).heart(-4.2, 7, 2.4); for (const [i, a] of [3.6, 4.5, 5.4].entries()) b.crumble(Math.cos(a) * 5.6, 15.8 + i * 1.8, -2 - Math.sin(a) * 5.6, 1.2, 1.2); b.plaque(0, 21, -2, 2.6).goal(0, 21, -2).sealGoal('mega', 2.1); b.coin(0, 0, -25); b.plaque(0, 0, -25, 2.6);
  b.guide(-9, 9, 6.8, 99, -11, 7, { look: 'orbit', ax: 0, az: -2, dist: 12, pitch: 0.4 }).guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12, pitch: 0.52 });
  return b.build({ id: 'golden', name: 'The Golden Crown', tooth: 'Upper first molar', theme: 'molar', look: 'gold', blurb: 'A castle of solid gold. Fill the four towers to open the keep.', par: 240 });
}
