import { Builder } from '../level';
import { DASH2 } from '../sim';
import { ALL, Tower, approach, inward } from './kit';

const fang = (h: number, base: number, tip = 2.2) => (y: number) => tip + base * Math.pow(Math.max(0, 1 - Math.max(0, y) / h), 0.72);
const setUp = (h: number, base: number, skirt = 21) => { const b = new Builder(-14, -12, 1.25), r = fang(h, base); b.f.spire(0, 0, -14, h - 2, r, base + 2.2, 0.95); b.f.drum(0, 0, -14, 0, skirt, skirt - 3.5, 0.8, { k: 1.5 }); return { b, t: new Tower(b, 0, 0, r) }; };
const ground = (b: Builder, t: Tower, from = 0) => { for (let d = from; d < from + 360; d += 45) b.plaque(...t.p(d, 0, 3.6), 2.6); };

/** One long ramp round the fang, with gobstoppers coming down it. */
export function corkscrew() {
  const { b, t } = setUp(46, 9); ground(b, t); const at = (d: number, y: number, w = 2.5) => t.p(d, y, w * 0.85);
  /** Ramp with balls rolling back down it. */
  const ramp = (d0: number, d1: number, y0: number, y1: number, every: number, speed = 5, phase = 0, w = 2.6) => { t.shelf(d0, d1, y0, y1, w, { mints: true }); const pts = []; for (let i = 0; i <= 12; i++) pts.push(at(d1 - 2 + (d0 - d1 + 4) * i / 12, y1 + (y0 - y1) * i / 12, w)); if (every) b.roller(pts, 0.72, speed, every, phase); };
  { const e = t.p(-34, 0, 6); approach(b, e, inward(e), ['far', 'ledge'], { bottom: -14 }); } b.caged(...t.p(157.5, 0, 4.2), 'shot'); b.hint(...t.p(-10, 0, 4), 6, 'spin'); b.foe('gunk', t.p(110, 0, 4), t.p(150, 0, 4)).foe('gunk', t.p(200, 0, 4), t.p(240, 0, 4)).foe('crust', t.p(280, 0, 4), t.p(300, 0, 4), 1.7); b.coin(...t.p(180, 0, 4.4)); b.mints(t.p(60, 0, 4.4), t.p(100, 0, 4.4), 4);
  ramp(0, 118, 0.6, 8, 15); b.cup(...at(110, 7.6)); b.wood(...t.p(134, 9.2, 1.6), 1.6, 1.2, 134 * Math.PI / 180);
  ramp(150, 262, 10, 16, 14, 5.4, 0.3); t.crumble(278, 17); t.crumble(297, 18); b.life(...t.p(215, 14.8, 5.4), true); t.wood(215, 11.8, 5.2, 1.3, 1.3, false);
  t.shelf(314, 356, 19, 19, 2.2); b.cup(...at(322, 19, 2.2)).foe('crust', at(334, 19, 2.2), at(350, 19, 2.2), 1.5).heart(...at(328, 19, 2.6)); b.brush(...at(355, 19, 2), 24); for (const y of [22, 24, 26]) { const q = at(355, y, 2); b.mint(q[0], y, q[2]); }
  ramp(372, 480, 26, 31, 12.5, 5, 0.5, 2.4); b.cup(...at(376, 26, 2.2)); b.coin(...t.p(430, 32.6, 5), true); { const q = t.p(430, 29.4, 5); b.bubble(...q); }
  t.wood(497, 32.8, 1.5); t.wood(519, 34.6, 1.5); t.shelf(536, 575, 36, 36.6, 2); b.cup(...at(542, 36.1, 2)).foe('bug', t.p(552, 37.8, 1.6), t.p(570, 38, 1.6), 1.8); { const q = t.p(598, 37.6, 2.2), r = t.p(598, 40.6, 2.2); b.mover(q, r, 1.4, 1.4, 4, 0, 598 * Math.PI / 180); }
  t.shelf(622, 700, 41, 43, 1.8, { mints: true }); b.coin(...t.p(660, 45, 4.4), true); b.foe('gunk', at(640, 41.5, 1.8), at(680, 42.5, 1.8), 1.6); b.f.drum(0, 0, 38, 44.6, 3.4, 3.8, 0.6, { k: 1.2 }); b.plaque(1.2, 44.6, 0.4, 2.6).goal(0, 44.6, 0);
  b.guide(...ALL, 43.4, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 10, pitch: 0.45 }).guide(...ALL, -99, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 12, pitch: 0.38 });
  return b.build({ id: 'corkscrew', name: 'The Corkscrew', tooth: 'Canine', theme: 'canine', look: 'premolar', blurb: 'One long ramp, and something big is rolling down it.', par: 170 });
}

/** Warm breath rises round this fang: open the cape and go with it. */
export function updraft() {
  const { b, t } = setUp(50, 8.6); ground(b, t, 20); const at = (d: number, y: number, w = 2) => t.p(d, y, w * 0.85);
  const blow = (d: number, out: number, y0: number, y1: number, speed = 7.5) => { const a = d * Math.PI / 180, R = t.r(y0) + out; const x = Math.cos(a) * R, z = -Math.sin(a) * R; b.updraft(x, z, 2.3, y0, y1, speed); for (let y = y0 + 4; y < y1 - 1; y += 2.4) b.mint(x, y, z); };
  { const e = t.p(-40, 0, 6); approach(b, e, inward(e), ['ledge', 'far'], { bottom: -14 }); } b.islet(...t.p(-40, -5.4, 92.6), DASH2); b.hint(...t.p(-10, 0, 4), 8, 'updraft'); b.foe('gunk', t.p(80, 0, 4), t.p(120, 0, 4)).foe('bean', t.p(200, 0, 4)).foe('gunk', t.p(260, 0, 4), t.p(290, 0, 4)); b.coin(...t.p(160, 0, 4.6));
  blow(0, 4.4, -1, 12); t.shelf(22, 80, 8, 8.4, 2.2); b.cup(...at(30, 8.1, 2.2)).foe('gunk', at(48, 8.2, 2.2), at(72, 8.3, 2.2));
  t.wood(98, 9.8, 1.8); blow(122, 3.4, 5, 20); t.shelf(142, 190, 16, 16, 2.2); b.cup(...at(150, 16, 2.2)).foe('crust', at(165, 16, 2.2), at(184, 16, 2.2), 1.5); b.coin(...t.p(122, 21.6, 3.4), true);
  // Three quick columns, hopping from one to the next
  blow(214, 3.4, 11, 22); blow(248, 3.4, 13, 25); blow(282, 3.4, 15, 28); t.shelf(304, 350, 24, 24, 2.1); b.cup(...at(312, 24, 2.1)).heart(...at(320, 24, 2.4)).foe('bug', t.p(326, 25.8, 1.6), t.p(344, 25.8, 1.6), 1.8);
  for (const [i, d] of [368, 388, 408].entries()) t.crumble(d, 25 + i * 0.8); t.shelf(426, 470, 27.6, 28, 2); b.cup(...at(434, 27.7)).foe('sour', at(462, 28)); { const q = t.p(448, 27, 6); b.wood(...q, 1.4, 1.4, 448 * Math.PI / 180); b.life(q[0], 28, q[2], true); }
  blow(496, 3.6, 22, 38, 8.5); t.shelf(520, 566, 34, 34.4, 1.9); b.cup(...at(528, 34.1)).foe('gunk', at(540, 34.2), at(560, 34.3), 1.6); t.wood(586, 36, 1.5); t.wood(610, 37.8, 1.5); blow(640, 3.2, 32, 47, 8.5); b.coin(...t.p(640, 47.6, 3.2), true);
  t.shelf(668, 720, 43, 43.4, 1.7, { mints: true }); t.wood(746, 45.2, 1.6); b.f.drum(0, 0, 40, 48.6, 3.4, 3.9, 0.6, { k: 1.2 }); t.wood(778, 46.9, 2.6); b.plaque(1.2, 48.6, 0.4, 2.6).goal(0, 48.6, 0).sealGoal('mega', 2.1);
  b.guide(...ALL, 47.4, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 10, pitch: 0.45 }).guide(...ALL, -99, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 12.5, pitch: 0.36 });
  return b.build({ id: 'updraft', name: 'Hot Air Heights', tooth: 'Upper canine', theme: 'canine', look: 'storm', blurb: 'Warm breath blows up round this fang. Spread your cape and rise.', par: 170 });
}

/** Big wheels bolted to the side of a fang, and coffee coming up behind. */
export function ferris() {
  const { b, t } = setUp(54, 8.4); ground(b, t, 10); const at = (d: number, y: number, w = 2) => t.p(d, y, w * 0.85), R = Math.PI / 180;
  /** Wheel standing flat against the fang: its rolls go round along the wall. */
  const wheel = (d: number, y: number, r: number, n: number, period: number, out = 3) => { const q = t.p(d, y, out); b.wheel(q, r, n, 1.4, 1.4, period, d * R + Math.PI); b.mint(q[0], y + 0.4, q[2]); };
  { const e = t.p(-40, 0, 6); approach(b, e, inward(e), ['vast'], { bottom: -14 }); } b.hint(...t.p(-12, 0, 4), 7, 'wheel'); b.foe('gunk', t.p(90, 0, 4), t.p(130, 0, 4)).foe('crust', t.p(170, 0, 4), t.p(200, 0, 4), 1.7).foe('gunk', t.p(250, 0, 4), t.p(290, 0, 4)); b.coin(...t.p(225, 0, 4.6));
  wheel(10, 5, 4.4, 4, 10); t.shelf(46, 100, 8.4, 8.8, 2.1); b.cup(...at(54, 8.5, 2.1)).foe('gunk', at(68, 8.6, 2.1), at(92, 8.7, 2.1));
  t.wood(118, 10.4); t.wood(136, 12.2); wheel(168, 16.6, 4.6, 5, -10); t.shelf(204, 250, 20, 20, 2); b.cup(...at(212, 20)).foe('crust', at(224, 20), at(244, 20), 1.5); b.coin(...t.p(168, 23.8, 3), true);
  // The coffee starts here
  b.cup(...at(240, 20)); b.heart(...at(232, 20, 2.4)).hint(...at(240, 20), 5, 'coffee'); b.flood(8, 48.6, 1.02, 21.6);
  t.wood(268, 21.8); t.wood(287, 23.6); wheel(320, 27.6, 4, 4, 8.4); t.shelf(352, 392, 30.4, 31, 1.9, { mints: true }); b.foe('gunk', at(364, 30.6), at(386, 30.9), 1.5); b.life(...t.p(320, 34.4, 3), true);
  t.crumble(411, 32); t.crumble(431, 33.2); wheel(466, 37.4, 4, 4, -8); t.shelf(502, 540, 40.4, 41, 1.7); b.cup(...at(510, 40.5, 1.7)); b.coin(...t.p(530, 43.6, 4.4), true); t.wood(560, 42.6); wheel(604, 46, 3.4, 4, 7, 3.2); t.shelf(650, 700, 48.6, 48.6, 1.6);
  b.f.drum(0, 0, 44, 52, 3.4, 3.9, 0.6, { k: 1.2 }); b.cup(...at(664, 48.6, 1.6)); t.wood(726, 50.4, 2.4); b.plaque(1.2, 52, 0.4, 2.6).goal(0, 52, 0);
  b.guide(...ALL, 50.8, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 10, pitch: 0.45 }).guide(...ALL, -99, 99, ...ALL, { look: 'orbit', ax: 0, az: 0, dist: 13, pitch: 0.32 });
  return b.build({ id: 'ferris', name: 'Ferris Fang', tooth: 'Upper canine', theme: 'canine', blurb: 'Ride the big wheels up, before the coffee does.', par: 170 });
}
