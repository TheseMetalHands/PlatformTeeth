import { Builder, EAST } from '../level';
import type { V3 } from '../field';
import { CAPE, DASH2 } from '../sim';
import { ALL, Tower, approach } from './kit';

const D = Math.PI / 180;
const cone = (h: number, base: number, tip = 2.6) => (y: number) => tip + base * Math.pow(Math.max(0, 1 - Math.max(0, y) / h), 0.75);
/** The oval crown every premolar shares, with two peaks at `a` and `b` along x. */
function crown(peaks: { x: number; h: number; base: number }[], rx: number, sz = 0.8, filth = 1.3) {
  const b = new Builder(-16, -10, filth), f = b.f; f.drum(0, 0, -16, 0, rx, rx - 3, 1.2, { sz });
  const t = peaks.map(p => { const r = cone(p.h + 3, p.base); f.spire(p.x, 0, -4, p.h - 0.6, r, p.base + 2.8, 0.95, { k: 2 }); f.drum(p.x, 0, p.h - 6, p.h, 3.4, 3.8, 0.6, { k: 1 }); return new Tower(b, p.x, 0, r); }); return { b, f, t };
}
const peakViews = (b: Builder, t: Tower[], split = 0, low = 5) => { b.guide(...ALL, -99, low, ...ALL, { look: 'travel', dist: 11.5, pitch: 0.5 }).guide(-150, split, low, 99, ...ALL, { look: 'orbit', ax: t[0].ax, az: t[0].az, dist: 12, pitch: 0.36 }).guide(split, 400, low, 99, ...ALL, { look: 'orbit', ax: t[1].ax, az: t[1].az, dist: 12, pitch: 0.36 }); };

/** Two peaks with a great wheel turning between them. */
export function bigWheel() {
  const { b, t: [A, B] } = crown([{ x: -19, h: 20, base: 8.5 }, { x: 19, h: 26, base: 8.5 }], 35);
  approach(b, [-2, 0, 25], 180, ['wide', 'ledge'], { bottom: -16 }); b.hint(-2, 0, 19, 6, 'peaks2'); for (const [x, z] of [[-2, 17], [-14, 20], [14, 20], [0, -17], [-15, -19], [15, -19], [31, 3], [-31, 3]]) b.plaque(x, 0, z, 2.8); b.foe('gunk', [-10, 0, 19], [-16, 0, 19]).foe('bean', [12, 0, 19]).foe('crust', [-4, 0, -18], [4, 0, -18], 1.8).foe('gunk', [30, 0, 0], [30, 0, 6]); b.coin(0, 0, -22); b.islet(-54, 0, 0, CAPE); b.mints([4, 0, 20], [16, 0, 19], 4).mints([-6, 0, -18], [6, 0, -18], 4);
  // Up the left peak
  A.wood(262, 1.8, 1.6); A.shelf(226, 176, 3.6, 5.6, 2, { mints: true }); b.foe('gunk', A.p(214, 4, 1.7), A.p(190, 5, 1.7), 1.8); b.cup(...A.p(222, 3.8, 1.7)); A.wood(156, 7.3); A.wood(134, 9); A.shelf(112, 60, 10.6, 11.2, 2); b.foe('crust', A.p(100, 10.7, 1.7), A.p(76, 11, 1.7), 1.6); b.coin(...A.p(134, 11.6, 4.6), true); A.crumble(40, 12.6); A.shelf(20, -24, 14, 14, 2.2); b.cup(...A.p(-16, 14, 1.8)).hint(...A.p(0, 14), 5, 'wheel');
  // The wheel fills the gap between the peaks
  const c: V3 = [0.6, 15.4, 0]; b.wheel(c, 6.6, 6, 1.6, 1.6, 13, EAST); b.f.tube([0.6, -2, -3.8], [0.6, 15, -3.8], 1.5, 0.7); b.coin(0.6, 15.6, 0, true).life(0.6, 24.4, 0, true);
  B.shelf(206, 150, 18, 18, 2.2); b.cup(...B.p(196, 18, 1.8)).foe('gunk', B.p(180, 18, 1.8), B.p(158, 18, 1.8)).foe('bug', B.p(150, 19.8, 1.4), B.p(130, 20.4, 1.4), 1.8); B.wood(128, 19.6); B.wood(104, 21.4); B.shelf(84, 30, 23, 23.4, 1.9, { mints: true }); b.heart(...B.p(76, 23, 2)); B.crumble(8, 24.6); b.plaque(19, 26, 0, 2.6).goal(19, 26, 0);
  // A lower wheel for the way back over
  b.plaque(-19, 20, 0, 2.6); A.wood(-50, 15.8); A.wood(-76, 17.6); b.mints([-19, 20, 1.4], [-19, 20, -1.4], 3);
  b.guide(-9, 9, 8, 99, -9, 9, { look: 'dir', yaw: EAST, dist: 14, pitch: 0.3 }); peakViews(b, [A, B]);
  return b.build({ id: 'bigwheel', name: 'The Big Wheel', tooth: 'First premolar', theme: 'premolar', blurb: 'A fairground wheel spins between two peaks.', par: 150 });
}

/** Two iced buns: slippery terraces and a frozen slide. */
export function icing() {
  const { b, f, t: [A, B] } = crown([{ x: -18, h: 17, base: 9 }, { x: 18, h: 23, base: 9 }], 35);
  approach(b, [0, 0, 25], 180, ['wide', 'far'], { bottom: -16 }); b.islet(-61, 0, 0, DASH2).hint(0, 0, 19, 6, 'ice'); for (const [x, z] of [[0, 16], [-14, 21], [14, 21], [-31, -4], [31, -4], [0, -16], [-14, -20], [14, -20]]) b.plaque(x, 0, z, 2.8); b.foe('gunk', [-10, 0, 20], [-16, 0, 20]).foe('gunk', [10, 0, 20], [16, 0, 20], 2.4, 0.5).foe('crust', [-3, 0, -17], [3, 0, -17], 1.8).foe('sour', [31, 0, 2]);
  for (const [x, z] of [[-5, 6], [0, 0], [5, -6]]) b.ice(x, 0.15, z, 3, 3); b.spike(0, 0, 6.4, 1.3).spike(0, 0, -6.4, 1.3); b.mints([-5, 1, 6], [5, 1, -6], 4, true).coin(-32, 0, 2);
  for (const [i, d] of [250, 224, 198].entries()) { A.ice(d, 1.8 + i * 1.7, 1.9, 1.7, 1.8); b.mint(...A.p(d, 2.7 + i * 1.7, 1.9)); } A.shelf(174, 118, 6.6, 7, 2.1); b.cup(...A.p(166, 6.7, 1.7)).foe('gunk', A.p(152, 6.8, 1.7), A.p(126, 7, 1.7)).foe('bug', A.p(110, 9, 1.6), A.p(96, 9.6, 1.6), 1.8);
  for (const [i, d] of [96, 72, 48].entries()) A.ice(d, 8.6 + i * 1.6, 1.9, 1.7, 1.6); b.coin(...A.p(72, 11.8, 5), true); A.shelf(24, -30, 13, 13, 2); b.cup(...A.p(16, 13, 1.7)).foe('crust', A.p(0, 13, 1.7), A.p(-22, 13, 1.7), 1.5); A.wood(-52, 14.7); A.wood(-78, 16); b.plaque(-18, 17, 0, 2.6).heart(-18, 17, 1.2);
  // Frozen bridge down to the other peak, then round and round
  for (let i = 0; i < 6; i++) { const k = i / 5; b.ice(-11.4 + k * 18, 15.8 - k * 3.4, Math.sin(k * Math.PI) * 5, 1.75, 1.9, EAST * 0 + Math.cos(k * Math.PI) * -0.3); b.mint(-11.4 + k * 18, 16.8 - k * 3.4, Math.sin(k * Math.PI) * 5); } b.hint(-15, 17, 1, 4, 'ice');
  B.shelf(196, 140, 12.4, 12.8, 2.1); b.cup(...B.p(186, 12.5, 1.7)).foe('gunk', B.p(170, 12.6, 1.7), B.p(148, 12.7, 1.7)); b.life(...B.p(236, 14.6, 1.8), true); B.ice(222, 13.4, 1.9, 1.5, 1.5); for (const [i, d] of [118, 94, 70].entries()) { B.ice(d, 14.4 + i * 1.6, 1.9, 1.6, 1.6); b.mint(...B.p(d, 15.4 + i * 1.6, 1.9)); } B.shelf(48, -8, 19, 19.4, 1.9); b.coin(...B.p(94, 18.6, 4.8), true); b.foe('sour', B.p(0, 19.4, 1.6)); B.crumble(-30, 20.6); B.crumble(-54, 21.8); b.plaque(18, 23, 0, 2.6).goal(18, 23, 0); void f;
  b.guide(-9, 7, 10.6, 99, -10, 10, { look: 'dir', yaw: EAST, dist: 12.5, pitch: 0.42 }); peakViews(b, [A, B]);
  return b.build({ id: 'icing', name: 'Icing on Top', tooth: 'Second premolar', theme: 'premolar', look: 'mint', blurb: 'Two peaks, iced all over. Skate up one and down the other.', par: 150 });
}

/** A gorge full of coffee. When you reach the far end it starts to climb. */
export function canyon() {
  const b = new Builder(-16, -12, 1.3), f = b.f, at = (s: number): [number, number] => [Math.sin(s * 0.09) * 9, 40 - s];
  f.box([0, -8, 0], [34, 22, 46], 5); f.box([0, 12.5, 0], [31, 2.5, 43], 2, 0, { k: 3 });
  { let p = at(-4); for (let s = 2; s <= 82; s += 6) { const q = at(s); f.tube([p[0], 4, p[1]], [q[0], 4, q[1]], 8.6, 8.6, { carve: true, k: 1.5 }); f.box([(p[0] + q[0]) / 2, 11, (p[1] + q[1]) / 2], [9.4, 8, 4.4], 3, Math.atan2(q[0] - p[0], q[1] - p[1]), { carve: true, k: 1.5 }); p = q; } }
  f.box([0, -5, -47.4], [22, 19.6, 3.4], 2.4, 0, { k: 1 }); b.pool(0, -0.9, 0, 34, 47); const stone = (s: number, side: number, y: number, r: number, dirt = true): V3 => { const [x, z] = at(s); f.drum(x + side, z, -8, y, r + 0.5, r, 0.5); if (dirt) b.plaque(x + side, y, z, r * 0.9); return [x + side, y, z]; };
  const pt = (s: number, side: number, y: number): V3 => { const [x, z] = at(s); return [x + side, y, z]; };
  b.start(...stone(3, 0, 1, 4), Math.PI).hint(...pt(5, 0, 1), 6, 'river'); b.cup(...stone(17, 2, 1.4, 3)); { const p = pt(10.4, 0, 1); b.wood(...p, 1.5, 1.3); b.mint(p[0], 2, p[2]); }
  b.mover(pt(23, -3.4, 1.4), pt(23, 3.4, 1.4), 1.6, 1.6, 4.4); stone(29.6, -2, 1.6, 2.8); b.foe('gunk', pt(29.6, -3.4, 1.6), pt(29.6, -0.6, 1.6), 1.6); b.coin(...stone(29, 5, 0.4, 1.8)); b.foe('bug', pt(24, 1, 3.4), pt(20, 3, 3.4));
  b.crumble(...pt(35.2, -0.6, 2)).crumble(...pt(39.4, 1.8, 2.4)).mint(...pt(35.2, -0.6, 3)).mint(...pt(39.4, 1.8, 3.4)); b.cup(...stone(45.6, 0.6, 2.4, 3.6)); b.foe('crust', pt(46, -1.4, 2.4), pt(46, 2.8, 2.4), 1.6); b.wheel(pt(55, 0, 3.6), 4.2, 4, 1.4, 1.4, 9, Math.PI); b.hint(...pt(47, 0, 2.4), 4, 'wheel').coin(...pt(55, 0, 4), true);
  stone(64.4, -0.6, 3, 3.2); b.foe('sour', pt(65.6, -2.2, 3)).heart(...pt(63, 1, 3)); b.wood(...pt(70.6, 1, 3.8), 1.6, 1.4);
  // The end of the gorge: up the bank while the coffee follows
  b.cup(...stone(77, 0, 4.4, 3.4)).hint(...pt(76, 0, 4.4), 5, 'coffee'); b.flood(-2, 13.4, 0.75, 5.4); const [ex, ez] = at(77); for (const [i, q] of [[4.4, 1.2], [5.6, 5], [3.2, 8.4], [-0.4, 9.6]].entries()) { const p: V3 = [ex + q[0], 6.2 + i * 1.9, ez + q[1]]; if (i % 2) b.crumble(...p, 1.3, 1.3); else b.wood(...p, 1.5, 1.5); b.mint(p[0], p[1] + 0.9, p[2]); } b.brush(...stone(68.5, 5.4, 6.4, 1.9, false), 24);
  // Along the rim to the golden brush, with side trips to both banks
  const rim: [number, number][] = [[-22, -34], [-22, -20], [-24, -4], [-22, 12], [-21, 28], [24, -32], [25, -16], [24, 0], [24, 16], [22, 32]]; for (const [x, z] of rim) b.plaque(x, 15, z, 2.8); b.cup(-19, 15, -36); b.foe('gunk', [-24, 15, -26], [-19, 15, -26]).foe('bean', [-23, 15, 4]).foe('gunk', [22, 15, -24], [27, 15, -24]).foe('bean', [24, 15, 8]).foe('crust', [-24, 15, 20], [-18, 15, 20], 1.8); b.mints([-22, 15, -30], [-22, 15, 24], 9).mints([24, 15, -28], [24, 15, 28], 9); b.coin(25, 15, 36).life(-26, 15, 38);
  b.zip([-15.5, 18.2, -30], [0, 16.4, -31], [17.5, 17.6, -31]).zip([17, 18.2, 20], [0, 16.6, 22], [-16, 17.6, 24]); for (const z of [-6, 6]) b.mover([-11.5 + (z > 0 ? 2 : -2), 15, z], [13.5 + (z > 0 ? 2 : -2), 15, z], 1.8, 1.8, 9, z > 0 ? 0.5 : 0); b.goal(-22, 15, 34).sealGoal('shot').hint(-22, 15, 28, 5, 'gumdoor').islet(61, 15, 0, DASH2);
  b.guide(...ALL, -99, 13.6, ...ALL, { look: 'dir', yaw: Math.PI, dist: 11, pitch: 0.55 }).guide(...ALL, 13.6, 99, ...ALL, { look: 'travel', dist: 11.5, pitch: 0.5 });
  return b.build({ id: 'canyon', name: 'Coffee Canyon', tooth: 'Second premolar', theme: 'premolar', blurb: 'Down the gorge by stone and wheel, then up before it fills.', par: 170 });
}

/** A crater of coffee crossed on bubbles and brushes. */
export function bubbles() {
  const b = new Builder(-16, -10, 1.3), f = b.f; f.drum(0, 0, -16, 6, 36, 32, 1.6, { sz: 0.9 }); f.drum(0, 0, -4, 12, 26, 28, 1.4, { carve: true, k: 1.4, sz: 0.88 });
  const isle = (x: number, z: number, y: number, r: number): V3 => { f.drum(x, z, -14, y, r + 1.2, r, 0.6); b.plaque(x, y, z, r * 0.85); return [x, y, z]; }; b.pool(0, -1.4, 0, 28, 26, true);
  approach(b, [0, 6, 28.6], 180, ['wide', 'far'], { bottom: -16 }); b.hint(0, 6, 28, 6, 'bubbles'); isle(0, 19, 3.2, 3.2); b.cup(...isle(-15, 9, 3.4, 3.4)); isle(-15, -9, 4.6, 3); b.cup(...isle(0, -16.5, 5.4, 3.2)); isle(15, -8, 4.4, 3); b.cup(...isle(15.6, 8, 3.6, 3.4)); isle(0, 0, 8.4, 4.2);
  const hop = (a: V3, c: V3, n: number, lift = 0.4) => { for (let i = 1; i <= n; i++) { const k = i / (n + 1), x = a[0] + (c[0] - a[0]) * k, z = a[2] + (c[2] - a[2]) * k, y = a[1] + (c[1] - a[1]) * k + lift; b.bubble(x, y, z); b.mint(x, y + 1.9, z); } };
  hop([-2.6, 3.2, 17.6], [-12.6, 3.4, 11], 2); hop([-15, 3.4, 5.8], [-15, 4.6, -6], 2, 0.6); hop([-12.6, 4.6, -10.8], [-3, 5.4, -15.6], 1); hop([3, 5.4, -15.4], [12.6, 4.4, -9.8], 2, 0); hop([15, 4.4, -5], [15.6, 3.6, 4.8], 2, 0.4);
  // From the last island a brush throws you up to the middle
  b.brush(...isle(8.6, 15.4, 4.4, 1.9), 25.5); b.bubble(5.6, 9.6, 8.6).bubble(3.6, 10, 5.4); b.mints([8.6, 7.6, 15.4], [8.6, 11.4, 15.4], 3, true).coin(8.6, 12.8, 15.4, true); b.foe('crust', [-1.8, 8.4, 2.6], [1.8, 8.4, 2.6], 1.5).goal(0, 8.4, -1).sealGoal('mega', 2.1).hint(0, 8.4, 0, 4, 'rockdoor').islet(61, 6, 0, DASH2);
  b.foe('gunk', [-16.8, 3.4, 9], [-13.2, 3.4, 9], 1.6).foe('sour', [-15, 4.6, -10]).foe('gunk', [-1.6, 5.4, -16.6], [1.6, 5.4, -16.6], 1.5).foe('bug', [-15, 6.6, 1], [-15, 6.6, -3]).foe('bug', [6, 7.6, -13], [10, 7.6, -11]).foe('gunk', [14, 4.4, -8], [16.4, 4.4, -8], 1.4); b.heart(14, 3.6, 9.4);
  // The rim
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2; b.plaque(Math.cos(a) * 29.6, 6, Math.sin(a) * 26.8, 2.3); } for (const [i, a] of [0.9, 2.2, 3.4, 4.6, 5.8].entries()) { const x = Math.cos(a) * 29.8, z = Math.sin(a) * 27; b.foe(i % 2 ? 'gunk' : 'bean', [x, 6, z], i % 2 ? [Math.cos(a + 0.18) * 29.8, 6, Math.sin(a + 0.18) * 27] : undefined); } b.mints([29.8, 6, 2], [22, 6, 19.4], 5).mints([-29.8, 6, 2], [-22, 6, 19.4], 5).coin(0, 6, -27.6); b.coin(-22, 8.8, -1, true).bubble(-20, 5.4, 4).bubble(-21.6, 5.6, 0); b.life(23, 10.4, 0, true).bubble(22.6, 6.8, 0.6).brush(15.6, 3.6, 10.4, 21).cup(4, 6, 28.4);
  b.guide(-6, 6, 7.6, 99, -6, 6, { look: 'travel', dist: 11, pitch: 0.45 }).guide(...ALL, -99, 99, ...ALL, { look: 'travel', dist: 12, pitch: 0.55 });
  return b.build({ id: 'bubbles', name: 'Bubble Bath', tooth: 'Upper first premolar', theme: 'premolar', look: 'mint', blurb: 'A coffee crater full of bubbles. Do not look down!', par: 140 });
}

/** Two flat-topped peaks swept by liquorice, with warm air between. */
export function turbines() {
  const b = new Builder(-16, -10, 1.3), f = b.f; f.drum(0, 0, -16, 0, 36, 33, 1.2, { sz: 0.78 });
  const mesa = (x: number, y: number, r: number, z = 0) => { f.drum(x, z, -2, y, r + 2.4, r, 0.8, { k: 1.6 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.plaque(x + Math.cos(a) * r * 0.62, y, z + Math.sin(a) * r * 0.62, r * 0.36); } b.mints([x, y, z - r * 0.62], [x, y, z + r * 0.62], 2); };
  mesa(-20, 7, 8); mesa(20, 13, 8.4); f.drum(-20, 0, 6, 19, 3.2, 3.6, 0.6, { k: 1 }); f.drum(20, 0, 12, 26, 3, 3.6, 0.6, { k: 1 });
  approach(b, [0, 0, 25.2], 180, ['far', 'ledge'], { bottom: -16 }); b.hint(0, 0, 20, 7, 'updraft'); for (const [x, z] of [[0, 18], [-14, 20], [14, 20], [0, 0], [0, -18], [-14, -19], [14, -19]]) b.plaque(x, 0, z, 2.7); b.sweeper(0, 0, 0, 6, 2, 4.4).foe('gunk', [-12, 0, 18], [-17, 0, 18]).foe('bean', [12, 0, 18]).foe('gunk', [-3, 0, -18], [3, 0, -18]).foe('crust', [13, 0, -18], [17, 0, -17], 1.7).coin(0, 0, -23).mints([0, 0, 15], [0, 0, 8], 3);
  b.updraft(-7, 7, 2.4, -1, 11.5); b.mints([-7, 5, 7], [-7, 9.5, 7], 3, true); b.sweeper(-20, 7, 0, 7.4, 2, 5).cup(-13.6, 7, 3).foe('bug', [-26, 9, 3], [-24, 9, -4]);
  b.updraft(-28.6, 0, 2.3, 4, 23.5, 8); b.mints([-28.6, 12, 0], [-28.6, 21, 0], 4, true).plaque(-20, 19, 0, 2.5).cup(-20, 19, 1.6).coin(-20, 21.8, 0, true);
  // Down and across on the wind to the second mesa
  b.updraft(-9, -3, 2.4, 6, 20).updraft(0.5, 3, 2.4, 6, 21).wood(-3.6, 14, 8, 1.6, 1.6).life(-3.6, 15, 8, true); b.mints([-9, 15, -3], [0.5, 17, 3], 3, true).sweeper(20, 13, 0, 7.8, 3, -6.4).cup(14.4, 13, -3.6).foe('gunk', [18, 13, 6.4], [23, 13, 6], 2).heart(25.6, 13, 3);
  b.updraft(29.4, 0, 2.3, 8, 30.5, 8); b.mints([29.4, 18, 0], [29.4, 28, 0], 4, true).coin(31.6, 0, 6).plaque(20, 26, 0, 2.5).goal(20, 26, 0).sealGoal('mega', 2.1).islet(0, 0, -54.6, DASH2);
  b.guide(...ALL, -99, 5, ...ALL, { look: 'travel', dist: 12, pitch: 0.5 }).guide(-13, 11, 5, 99, ...ALL, { look: 'dir', yaw: EAST, dist: 13, pitch: 0.4 }).guide(-150, -13, 5, 99, ...ALL, { look: 'orbit', ax: -20, az: 0, dist: 13, pitch: 0.5 }).guide(11, 400, 5, 99, ...ALL, { look: 'orbit', ax: 20, az: 0, dist: 13, pitch: 0.5 });
  return b.build({ id: 'turbines', name: 'Twin Turbines', tooth: 'Upper first premolar', theme: 'premolar', look: 'storm', blurb: 'Two whirling tops and a rising wind between them.', par: 130 });
}

/** Two peaks under a busy upper jaw. */
export function hammers() {
  const { b, f, t: [A, B] } = crown([{ x: -19, h: 18, base: 9 }, { x: 19, h: 24, base: 9 }], 36);
  approach(b, [0, 0, 25.6], 180, ['vast'], { bottom: -16 }); b.hint(0, 0, 20, 7, 'chomp'); for (const [x, z] of [[0, 14], [0, 6], [0, -2], [0, -10], [-14, 21], [14, 21], [-14, -20], [14, -20], [0, -20]]) b.plaque(x, 0, z, 2.7); for (const [i, z] of [14, 8.6, -8.4, -13.4].entries()) b.hammer(0, 0, z, 2.7, 3.2, i * 0.25); b.foe('gunk', [-11, 0, 20], [-17, 0, 20]).foe('bean', [13, 0, 20]).foe('crust', [-3, 0, -19], [3, 0, -19], 1.8).mints([0, 0, 15], [0, 0, -12], 6).coin(0, 0, -23.6); b.cup(-5, 0, -16);
  A.wood(104, 1.8, 1.7); A.shelf(128, 214, 3.6, 5.8, 2.5, { mints: true }); for (const [i, d] of [146, 172, 198].entries()) b.hammer(...A.p(d, 4.2 + i * 0.6, 2.1), 1.9, 3.3, i * 0.3); b.cup(...A.p(210, 5.7, 2)); A.wood(236, 7.6); A.wood(258, 9.4); A.shelf(280, 336, 11, 11.4, 2.2); b.foe('gunk', A.p(292, 11.1, 1.8), A.p(326, 11.3, 1.8)); b.coin(...A.p(258, 12.6, 4.6), true); A.crumble(357, 12.8); A.crumble(382, 14.2); A.wood(410, 15.8); b.plaque(-19, 18, 0, 2.6).cup(-19, 18, 1.6);
  // The bridge: four anvils in a row
  for (let i = 0; i < 4; i++) { const x = -10.4 + i * 6.6, y = 15.6 - i * 0.6, z = i % 2 ? 1.6 : -1.6; f.drum(x, z, -4, y, 2.4 + (y + 4) * 0.04, 2.3, 0.5, { k: 0.8 }); b.plaque(x, y, z, 1.9).hammer(x, y, z, 1.9, 3.4, i * 0.27).mint(x, y + 0.9, z); } b.hint(-15.6, 18, 0, 3.4, 'chomp');
  B.shelf(196, 120, 14, 15, 2.4, { mints: true }); b.cup(...B.p(188, 14.1, 2)); for (const [i, d] of [168, 140].entries()) b.hammer(...B.p(d, 14.6, 2), 1.9, 3.1, i * 0.5); b.life(...B.p(214, 17.4, 2), true); B.wood(98, 16.6); B.wood(74, 18.2); B.shelf(50, -6, 19.8, 20.2, 2); b.foe('crust', B.p(38, 19.9, 1.7), B.p(8, 20.1, 1.7), 1.5).heart(...B.p(44, 19.9, 1.9)); b.coin(...B.p(74, 21.4, 4.6), true); B.crumble(-28, 21.4); B.crumble(-54, 22.8); b.plaque(19, 24, 0, 2.6).goal(19, 24, 0).sealGoal('mega', 2.1);
  b.guide(-13.4, 11, 11, 99, -7, 7, { look: 'dir', yaw: EAST, dist: 12, pitch: 0.42 }); peakViews(b, [A, B]);
  return b.build({ id: 'hammers', name: 'Hammer Time', tooth: 'Upper second premolar', theme: 'premolar', look: 'canine', blurb: 'Chomp, chomp, chomp. Pick your moment.', par: 160 });
}

/** Everything the sweet makers left running. */
export function mill() {
  const { b, f, t: [A, B] } = crown([{ x: -20, h: 22, base: 8.8 }, { x: 20, h: 28, base: 8.8 }], 37);
  approach(b, [0, 0, 26.4], 180, ['vast', 'ledge'], { bottom: -16 }); b.hint(0, 0, 21, 6, 'gob'); for (const [x, z] of [[0, 16], [0, 0], [0, -16], [-14, 21], [14, 21], [-15, -20], [15, -20], [32, 0], [-32, 0]]) b.plaque(x, 0, z, 2.7); b.roller([[0, 0.4, -24], [0, 0.4, 0], [0, 0.4, 16]], 0.95, 6, 13).roller([[13, 0, 24], [0, 0, 23.6].map((v, i) => (i === 2 ? 10 : v)) as V3, [-15, 0, 20]], 0.8, 5.4, 15, 0.4).sweeper(0, 0, -19, 4.6, 2, 4).foe('bean', [-31, 0, -3]).foe('gunk', [31, 0, -3], [31, 0, 4]).coin(33, 0, 0).mints([-32, 0, -5], [-32, 0, 5], 4).cup(5, 0, 20);
  b.wheel(A.p(270, 5.6, 3.4), 4.2, 4, 1.5, 1.5, 9, Math.PI / 2); A.shelf(238, 160, 9, 10.4, 2.4, { mints: true }); b.roller([0, 1, 2, 3, 4, 5, 6].map(i => A.p(162 + i * 12.4, 10.3 - i * 0.22, 2.1)), 0.7, 4.6, 10); b.cup(...A.p(234, 9.1, 2)); A.wood(140, 12); A.wood(118, 13.8); A.shelf(96, 40, 15.4, 15.8, 2.2); b.cup(...A.p(90, 15.4, 1.8)).foe('crust', A.p(80, 15.5, 1.8), A.p(54, 15.7, 1.8), 1.5).heart(...A.p(86, 15.5, 2.2)); b.coin(...A.p(118, 17, 4.6), true); A.crumble(18, 17); A.crumble(-6, 18.6); A.wood(-32, 20.4); b.plaque(-20, 22, 0, 2.6).cup(-20, 22, -1.4).hint(-20, 22, 0, 3, 'zip');
  b.zip([-16.4, 24.8, 0], [-8, 22.4, 0], [1, 21.4, 0]); f.drum(3.4, 0, -4, 17.4, 4.6, 3.6, 0.6, { k: 1 }); b.plaque(3.4, 17.4, 0, 3).sweeper(3.4, 17.4, 0, 3.4, 1, 2.9).mints([-12, 22, 0], [-2, 20.2, 0], 4, true).life(3.4, 14.6, 6.4, true).wood(3.4, 13.6, 6.4, 1.4, 1.4);
  B.shelf(200, 150, 16.8, 17, 2.4); b.cup(...B.p(192, 16.8, 2)); for (const [i, d] of [174, 156].entries()) b.hammer(...B.p(d, 17, 2), 1.8, 3.2, i * 0.5); b.wheel(B.p(118, 21, 3.2), 4, 4, 1.4, 1.4, -8.4, 118 * D + Math.PI); B.shelf(86, 20, 24, 24.4, 2, { mints: true }); b.foe('gunk', B.p(74, 24, 1.7), B.p(36, 24.2, 1.7), 1.8); b.coin(...B.p(118, 28.4, 3.2), true); B.crumble(-2, 25.6); B.wood(-26, 26.8); b.plaque(20, 28, 0, 2.6).goal(20, 28, 0).sealGoal('mega', 2.1);
  b.guide(-14, 11, 12, 99, -9, 9, { look: 'dir', yaw: EAST, dist: 12.5, pitch: 0.42 }); peakViews(b, [A, B]);
  return b.build({ id: 'mill', name: 'The Sugar Mill', tooth: 'Upper second premolar', theme: 'premolar', look: 'night', blurb: 'Wheels, rollers and hammers, all running at once.', par: 180 });
}
