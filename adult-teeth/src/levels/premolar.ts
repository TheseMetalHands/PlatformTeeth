import { Builder, NORTH } from '../level';

// Premolar: two peaks with a coffee river between them. Floss is the way across.
export function premolar() {
  const b = new Builder(-16, -9, 1.3), f = b.f, A = -19, B = 19, ra = (y: number) => 2.4 + 10.6 * Math.pow(Math.max(0, 1 - Math.max(0, y) / 27), 0.75), rb = (y: number) => 2.4 + 10.6 * Math.pow(Math.max(0, 1 - Math.max(0, y) / 33), 0.75);
  type P3 = [number, number, number]; const at = (ax: number, r: (y: number) => number, deg: number, y: number, o: number): P3 => { const a = deg * Math.PI / 180; return [ax + Math.cos(a) * (r(y) + o), y, -Math.sin(a) * (r(y) + o)]; }, rad = (d: number) => d * Math.PI / 180;
  f.drum(0, 0, -16, 0, 36, 33, 1.2, { sz: 0.82 }); f.spire(A, 0, -4, 25, ra, 13, 0.95, { k: 2 }); f.spire(B, 0, -4, 31, rb, 13, 0.95, { k: 2 });
  f.drum(A, 0, 20, 25.4, 3.2, 3.6, 0.6, { k: 1 }); f.drum(B, 0, 26, 31.4, 3.2, 3.8, 0.6, { k: 1 });
  // The groove, scooped out and left with stepping stones
  f.tube([0, 0.6, 32], [0, 0.6, -32], 5.4, 5.4, { carve: true, k: 1 }); f.box([0, -2.4, 22.95], [6.5, 3, 5.85], 0.8, 0, { k: 1 }); f.box([0, -2.3, -22.35], [6.5, 3.1, 6.45], 0.8, 0, { k: 1 }); f.drum(-1.8, 12.4, -8, 0.5, 2.6, 1.9); f.drum(1.8, 0, -8, 0.9, 3, 2.3);
  const shelf = (ax: number, r: (y: number) => number, d0: number, d1: number, y0: number, y1: number, w = 1.9) => { const n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 11)), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, q = at(ax, r, d0 + (d1 - d0) * t, y, w * 0.75); pts.push({ x: q[0], y, z: q[2], w }); } f.road(pts, 1.5, 0.45, 0, { k: 0.8 }); };
  // Peak A, first visit: from the north side round the west and up to the floss
  shelf(A, ra, 62, 150, 6.4, 8.6); shelf(A, ra, 172, 240, 10, 12); shelf(A, ra, 300, 366, 13.6, 15);
  // Peak B, first visit: south face round the east side
  shelf(B, rb, 198, 262, 10, 10.6); shelf(B, rb, 292, 350, 12.4, 14.4); shelf(B, rb, 384, 440, 18, 19.4); shelf(B, rb, 490, 536, 22, 22.6);
  // Peak A again, near the top
  shelf(A, ra, -34, 30, 19, 19, 2.1); shelf(B, rb, 160, 216, 27, 27, 1.9);

  b.start(0, 0.6, 22.5, NORTH).hint(0, 0.6, 22, 6, 'river'); b.plaque(0, 0.6, 20.4, 2.6).plaque(-14, 0, 19, 3).plaque(14, 0, 19, 3).plaque(-1.8, 0.5, 12.4, 1.7).plaque(1.8, 0.9, 0, 2).plaque(0, 0.8, -20, 2.8).plaque(-13, 0, -19, 3).plaque(14, 0, -19, 3);
  b.caged(-26.5, 0, 14, 'shot'); b.pool(0, -1.4, 0.4, 5.4, 21); b.mints([-1.8, 1.4, 12.4], [1.8, 1.8, 0], 3, true, 1.2); b.mover([-2.4, 0.9, -8.6], [2.4, 0.9, -8.6], 1.7, 1.6, 4); b.crumble(0, 0.9, -13.4, 1.2, 1.1); b.foe('bug', [-2, 2.6, 6.5], [3, 2.6, 6.5]);
  b.foe('gunk', [-17, 0, 19], [-11, 0, 19.6]).foe('bean', [15, 0, 19.4]).foe('crust', [11, 0, -20], [16, 0, -18.4], 1.7).foe('gunk', [-11, 0, -19.4], [-16, 0, -18.6]); b.mints([-7, 0, 20.5], [-13, 0, 19.6], 3).mints([8, 0, 20.5], [14, 0, 19.6], 3).coin(23.5, 0, 16.6);
  b.cup(3, 0.8, -21).brush(-12.6, 0, -16.4, 22.5).hint(-5, 0.8, -19, 6, 'peaks'); b.mints([-12.6, 3, -16.4], [-12.6, 7.6, -15], 4, true);
  const pa = (d: number, y: number, o = 1.5) => at(A, ra, d, y, o), pb = (d: number, y: number, o = 1.5) => at(B, rb, d, y, o);
  for (const d of [76, 94, 112, 130, 146]) b.plaque(...pa(d, 6.4 + (d - 62) / 40), 1.9); b.foe('gunk', pa(100, 7.4), pa(124, 8), 2); b.mints(pa(84, 7), pa(96, 7.3), 2);
  for (const d of [180, 200, 220, 236]) b.plaque(...pa(d, 10 + (d - 172) / 34), 1.9); b.foe('crust', pa(196, 10.8), pa(222, 11.5), 1.5); b.mints(pa(180, 10.2), pa(232, 11.8), 2);
  for (const [i, d] of [254, 270, 286].entries()) { const y = 12.6 + i * 0.5, q = pa(d, y, 1.8); b.crumble(q[0], y, q[2], 1.1, 1.05, rad(d)); b.mint(q[0], y + 0.9, q[2]); }
  for (const d of [308, 326, 344, 360]) b.plaque(...pa(d, 13.6 + (d - 300) / 47), 1.9); b.foe('gunk', pa(318, 14), pa(342, 14.6), 2.2); b.cup(...pa(303, 13.7)); { const s = pa(368, 15), e = pb(196, 10.4, 2.4); b.zip([s[0] + 1.8, 18.4, s[2]], [0, 14.6, 1], [e[0], 13.4, e[2]]); b.hint(...pa(356, 15), 4.5, 'zip'); b.mints([-3, 14, 0.8], [5, 12.7, 1.4], 3, true); }
  for (const d of [206, 224, 242, 257]) b.plaque(...pb(d, 10 + (d - 198) / 106), 1.9); b.foe('sour', pb(258, 10.6)); b.cup(...pb(203, 10.1)); { const q = pb(277, 11.8, 1.6); b.wood(q[0], 11.8, q[2], 1.5, 1.1, rad(277)); }
  for (const d of [300, 320, 340]) b.plaque(...pb(d, 12.4 + (d - 292) / 29), 1.9); b.foe('gunk', pb(306, 13), pb(334, 13.9), 2.4);
  { const q = pb(364, 15.2, 2), r = pb(364, 18, 2); b.mover(q, r, 1.4, 1.4, 4, 0, rad(364)); b.mint(r[0], 19.4, r[2]); }
  for (const d of [392, 412, 432]) b.plaque(...pb(d, 18 + (d - 384) / 40), 1.9); b.foe('bug', pb(398, 20.2), pb(426, 20.8), 2); b.brush(...pb(438, 19.35), 21); { const q = pb(464, 22, 1.9); b.crumble(q[0], 22, q[2], 1.2, 1.1, rad(464)); b.coin(...pb(438, 27.4, 1.6), true); }
  for (const d of [498, 514, 530]) b.plaque(...pb(d, 22 + (d - 490) / 77), 1.9); b.foe('crust', pb(504, 22.2), pb(524, 22.5), 1.4); b.cup(...pb(494, 22.1)); b.hint(...pb(530, 22.6), 4.5, 'glide');
  { const s = pb(536, 22.6); b.bubble(5.6, 23.6, s[2] * 0.8).bubble(0.6, 23.4, s[2] * 0.55).bubble(-4.4, 23, s[2] * 0.3); b.mints([5.6, 25.4, s[2] * 0.8], [-4.4, 25, s[2] * 0.3], 3, true); }
  for (const d of [-24, -4, 16]) b.plaque(...pa(d, 19), 2); b.cup(...pa(-28, 19, 1.6)); { const q = pa(42, 21.3, 1.5), r = pa(64, 23, 1.5); b.wood(q[0], 21.3, q[2], 1.4, 1, rad(42)); b.wood(r[0], 23, r[2], 1.4, 1, rad(64)); }
  b.plaque(A - 1, 25.4, 0.6, 2.4).brush(A + 1.6, 25.4, 0, 25).coin(A - 2, 25.4, -1); { const e = pb(180, 27, 1.6); b.zip([A + 3.4, 32.6, 0], [0, 31.4, 0], [e[0] - 0.6, 30, e[2]]); b.mints([-9, 31, 0], [4, 30, 0], 5, true); }
  for (const d of [168, 188, 208]) b.plaque(...pb(d, 27), 1.9); { const q = pb(232, 29.2, 1.5); b.wood(q[0], 29.2, q[2], 1.4, 1, rad(232)); } b.plaque(B + 1, 31.4, 0, 2.4).goal(B, 31.4, 0);
  const w = [-99, 99] as const; b.guide(-7.5, 7.5, -99, 5, ...w, { look: 'dir', yaw: NORTH, dist: 10.5, pitch: 0.48 }).guide(-6.5, 6.5, 5, 99, ...w, { look: 'travel', dist: 11.5 }).guide(-99, -6.5, 5, 99, ...w, { look: 'orbit', ax: A, az: 0, dist: 11.5, pitch: 0.36 }).guide(6.5, 99, 5, 99, ...w, { look: 'orbit', ax: B, az: 0, dist: 11.5, pitch: 0.36 });
  return b.build({ id: 'premolar', name: 'Two Peaks', tooth: 'First premolar', theme: 'premolar', blurb: 'Cross the coffee river and ride the floss between peaks.', par: 220 });
}
