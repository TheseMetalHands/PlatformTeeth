import { Builder } from '../level';
import { approach, inward } from './kit';

// Canine: wind round and round the fang to its tip. Angles are in degrees and climb to the right.
export function canine() {
  const b = new Builder(-14, -12, 1.25), f = b.f, rad = (y: number) => 2.2 + 8.8 * Math.pow(Math.max(0, 1 - Math.max(0, y) / 54), 0.72), P = (deg: number, r: number, y: number) => { const a = deg * Math.PI / 180; return [Math.cos(a) * r, y, -Math.sin(a) * r] as [number, number, number]; };
  const yaw = (deg: number) => deg * Math.PI / 180;   // turns a block's long z side along the climb
  f.spire(0, 0, -14, 52, rad, 11, 0.9); f.drum(0, 0, -14, 0, 21, 17.5, 0.8, { k: 1.5 });
  /** Shelf hugging the fang from one angle to another. */
  const shelf = (d0: number, d1: number, y0: number, y1: number, w = 1.7, out = 0) => { const n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 11)), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, q = P(d0 + (d1 - d0) * t, rad(y) + w * 0.75 + out, y); pts.push({ x: q[0], y, z: q[2], w }); } f.road(pts, 1.5, 0.45, 0, { k: 0.8 }); };
  const mid = (deg: number, y: number, w = 1.7) => P(deg, rad(y) + w * 0.85, y);

  shelf(28, 100, 1.8, 6, 1.9); shelf(118, 165, 7.4, 8.6, 1.9); shelf(207, 262, 13, 13, 2);
  // Chimney: two ribs to wall-jump between
  for (const [d, y] of [[268, 19.9], [296, 17.5]] as const) { const q = P(d, 11.2, y); f.box(q, [2.6, 24.1 - y, 0.7], 0.4, yaw(d), { k: 0.8 }); } { const q = P(282, 10, 11.6); f.box(q, [2.6, 1.4, 3.2], 0.4, yaw(282), { k: 0.6 }); }
  shelf(296, 345, 23.2, 23.2, 1.9); shelf(425, 470, 26.4, 27.4, 1.9); shelf(590, 640, 26, 26, 2.1);
  shelf(668, 700, 31.2, 32.2, 1.6); shelf(770, 806, 36.4, 37, 1.6); shelf(850, 890, 41.6, 42.4, 1.5); shelf(940, 985, 46.4, 46.8, 1.6);
  f.drum(0, 0, 44, 52.3, 3, 3.4, 0.6, { k: 1.2 });

  { const e = P(-22, 17, 0); approach(b, e, inward(e), ['wide', 'ledge'], { bottom: -14 }); } b.caged(...P(172, 15, 0), 'shot'); b.hint(...P(-22, 14.6, 0), 7, 'orbit'); b.hint(...P(24, 13, 1), 5, 'climb');
  for (const d of [-60, -20, 16, 62, 104, 150, 196, 240, 278]) b.plaque(...P(d, 14.6, 0), 2.6); b.mints(P(-8, 14.6, 0), P(18, 14.6, 0), 4); b.foe('gunk', P(96, 14.4, 0), P(130, 14.4, 0)).foe('gunk', P(-80, 14.4, 0), P(-108, 14.4, 0), 2.6).foe('crust', P(182, 14.6, 0), P(204, 14.6, 0), 1.7); b.coin(...P(222, 15, 0));
  // First turn
  for (const d of [40, 58, 76, 92]) { const y = 1.8 + (d - 28) / 72 * 4.2; b.plaque(...mid(d, y, 1.9), 1.9); b.mint(mid(d, y)[0], y + 0.8, mid(d, y)[2]); } b.foe('gunk', mid(66, 4, 1.9), mid(84, 5, 1.9), 1.6);
  for (const d of [124, 142, 160]) b.plaque(...mid(d, 7.4 + (d - 118) / 47 * 1.2, 1.9), 1.9); b.foe('bug', P(130, rad(8) + 1.6, 9.2), P(152, rad(8) + 1.6, 9.6), 1.8);
  for (const [d, y] of [[176, 10.2], [188, 11.9], [199, 13.3]] as const) { const q = P(d, rad(y) + 1.4, y); b.wood(q[0], y, q[2], 1.5, 0.85, yaw(d)); b.mint(q[0], y + 0.9, q[2]); }
  b.cup(...mid(214, 13, 2)); for (const d of [222, 238, 254]) b.plaque(...mid(d, 13, 2), 2); b.foe('gunk', mid(228, 13, 2), mid(250, 13, 2), 2.2); b.hint(...P(262, 11.4, 13), 4.5, 'wall'); for (const y of [15.5, 17.5, 19.5, 21.5]) { const q = P(282, 11.6, y); b.mint(q[0], y, q[2]); }
  // Top of the chimney, biscuits, then the spiral floss
  for (const d of [304, 322, 339]) b.plaque(...mid(d, 23.2, 1.9), 1.9); b.foe('crust', mid(312, 23.2, 1.9), mid(334, 23.2, 1.9), 1.5);
  for (const [i, d] of [357, 372, 387, 402, 414].entries()) { const y = 24 + i * 0.6, q = P(d, rad(y) + 1.9 + (i % 2) * 0.7, y); b.crumble(q[0], y, q[2], 1.05, 1.05, yaw(d)); b.mint(q[0], y + 0.9, q[2]); }
  { const q = P(387, rad(25) + 6.2, 27.2); b.bubble(...q); b.coin(...P(387, rad(25) + 6.2, 30.2), true); }
  b.cup(...mid(431, 26.5, 1.9)); for (const d of [440, 456, 467]) b.plaque(...mid(d, 26.4 + (d - 425) / 45, 1.9), 1.9); b.foe('bug', P(444, rad(27) + 1.6, 28.2), P(464, rad(27) + 1.6, 28.6), 1.8); b.hint(...mid(462, 27.3), 4, 'spiral');
  { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = 31.3 - t * 3; pts.push(P(474 + t * 114, rad(28) + 2.2 + Math.sin(t * Math.PI) * 2.6, y)); } b.zip(...pts); for (let i = 2; i < 11; i += 1) { const t = i / 12; b.mint(...P(474 + t * 114, rad(28) + 2.2 + Math.sin(t * Math.PI) * 2.6, 30.4 - t * 3)); } }
  // The coffee starts here
  b.cup(...mid(600, 26, 2.1)); b.heart(...mid(594, 26, 2.1)); for (const d of [608, 622, 635]) b.plaque(...mid(d, 26, 2.1), 2); b.hint(...mid(620, 26, 2), 5, 'coffee'); b.flood(17, 46, 1.45, 28.2);
  for (const [d, y] of [[650, 27.9], [660, 29.7]] as const) { const q = P(d, rad(y) + 1.5, y); b.wood(q[0], y, q[2], 1.5, 0.9, yaw(d)); }
  for (const d of [674, 690]) b.plaque(...mid(d, 31.4 + (d - 668) / 40, 1.6), 1.7);
  for (const [d, y] of [[714, 33.4], [733, 34.4], [752, 35.6]] as const) { const q = P(d, rad(y) + 1.9, y); b.crumble(q[0], y, q[2], 1.05, 1.05, yaw(d)); b.mint(q[0], y + 0.9, q[2]); }
  for (const d of [776, 798]) b.plaque(...mid(d, 36.7, 1.6), 1.7); b.brush(...mid(803, 37, 1.6), 22.5); for (const y of [39, 40.5, 42]) { const q = mid(803, y); b.mint(q[0], y, q[2]); }
  { const q = P(828, rad(40) + 2.2, 40.8); b.wood(q[0], 40.8, q[2], 1.4, 1.2, yaw(828)); b.coin(...P(812, rad(40) + 5.2, 41.6), true); }
  for (const d of [856, 872, 886]) b.plaque(...mid(d, 41.6 + (d - 850) / 50, 1.5), 1.6); b.foe('gunk', mid(862, 41.8, 1.5), mid(884, 42.2, 1.5), 1.4);
  { const q = P(907, rad(43) + 2, 43.2), r = P(907, rad(43) + 2, 45.4); b.mover(q, r, 1.3, 1.2, 3.6, 0, yaw(907)); const s = P(934, rad(45) + 1.9, 45.4); b.wood(s[0], 45.4, s[2], 1.4, 0.8, yaw(934)); }
  b.cup(...mid(950, 46.5, 1.6)); for (const d of [960, 978]) b.plaque(...mid(d, 46.7, 1.6), 1.8); { const q = P(1000, rad(47) + 2, 48.6), r = P(1024, rad(48) + 2.1, 50.2); b.wood(q[0], 48.6, q[2], 1.4, 0.9, yaw(1000)); b.wood(r[0], 50.2, r[2], 1.4, 0.9, yaw(1024)); }
  b.plaque(1.4, 52.3, 0.4, 2.4); b.goal(0, 52.3, 0);
  b.guide(-99, 99, 50.8, 99, -99, 99, { look: 'orbit', ax: 0, az: 0, dist: 10, pitch: 0.45 }).guide(-99, 99, -99, 99, -99, 99, { look: 'orbit', ax: 0, az: 0, dist: 11.5, pitch: 0.36 });
  return b.build({ id: 'canine', name: 'Fang Tower', tooth: 'Canine', theme: 'canine', blurb: 'Climb round the great fang before the coffee rises.', par: 200 });
}
