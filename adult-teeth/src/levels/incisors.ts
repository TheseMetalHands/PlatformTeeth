import { Builder } from '../level';
import { CAPE, DASH2 } from '../sim';
import { Trail } from './kit';

/** Gobstoppers roll down the ridge towards you: hop them or slip past. */
export function gobstoppers() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 0, 0); b.f.drum(0, 0, -28, 0, 5.4, 4.6);
  t.road(18, { w: 4, mints: 4 }); b.start(-1, 0, 0, Math.PI / 2).hint(14, 0, 0, 7, 'gob');
  const up = t.road(28, { w: 4.4, rise: 6 }); b.roller([up.at(0.97, -1.9), up.at(0.05, -1.9), up.at(-0.35, -1.9)], 0.85, 6, 13).roller([up.at(0.97, 1.9), up.at(0.05, 1.9), up.at(-0.35, 1.9)], 0.85, 6, 13, 0.5); b.life(...t.pillar(up.at(0.6, 9.6, -1), 2));
  const top = t.road(10, { w: 5 }); b.cup(...top.at(0.4, 3)); b.coin(...t.pillar(top.at(0.5, -10, -2.5), 2.3));
  const g1 = t.gap(13, { rise: 0.6 }); b.crumble(...g1.at(0.3, -0.9)).crumble(...g1.at(0.68, 0.9)); b.mint(...g1.at(0.3, -0.9, 1.2)).mint(...g1.at(0.68, 0.9, 1.2));
  // Down the far side with the balls chasing from behind
  const down = t.road(44, { w: 4.2, rise: -7, turn: 40 }); b.roller([down.at(0.02, 0), down.at(0.25), down.at(0.5), down.at(0.75), down.at(1)], 0.95, 6.4, 17).hint(...down.at(0.05), 6, 'chase'); b.foe('gunk', down.at(0.4, -2.4), down.at(0.4, 2.4)).foe('crust', down.at(0.72, -2), down.at(0.72, 2), 1.6);
  const g2 = t.gap(4.6); b.mint(...g2.at(0.5, 0, 2.6)); const flat = t.road(16, { w: 4.6 }); b.cup(...flat.at(0.2, -2.8)).foe('bean', flat.at(0.7)).heart(...flat.at(0.35, 3)); b.islet(...flat.at(0.5, 26.6), CAPE);
  const g3 = t.gap(15, { rise: 3 }); b.wood(...g3.at(0.24), 1.6, 1.5, g3.yaw(0)).mover(g3.at(0.62, -3.4), g3.at(0.62, 3.4), 1.6, 1.6, 4.6, 0, g3.yaw(0)); b.coin(...g3.at(0.62, 4.4, 2.6), true);
  // Two crossing streams, then the long last climb
  const x = t.road(18, { w: 5 }); b.cup(...x.at(0.15, 3.4)); b.roller([x.at(0.5, -4.6), x.at(0.5, 4.6)], 0.8, 5, 9.4).roller([x.at(0.78, 4.6), x.at(0.78, -4.6)], 0.8, 5, 9.4, 0.5);
  const g4 = t.gap(4.4, { rise: 0.8 }); b.mint(...g4.at(0.5, 0, 2.6)); const climb = t.road(38, { w: 5, rise: 9, turn: -30 }); for (const [i, s] of [-3, 0, 3].entries()) b.roller([0.97, 0.75, 0.5, 0.25, 0.02].map(k => climb.at(k, s)), 0.9, 6.6, 19.5, i / 3);
  b.coin(...t.pillar(climb.at(0.55, -11, 0.4), 2.4)); const end = t.road(14, { w: 5.4 }); b.goal(...end.at(0.7)); b.plaque(...end.at(0.7), 3);
  return b.build({ id: 'gobstoppers', name: 'Gobstopper Alley', tooth: 'Central incisor', theme: 'incisor', blurb: 'Someone keeps rolling sweets down the hill.', par: 110 });
}

/** Mint ice: hard to start, harder to stop. */
export function ice() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 0, 0); b.f.drum(0, 0, -28, 0, 5.4, 4.6);
  const a = t.road(14, { w: 4 }); b.start(-1, 0, 0, Math.PI / 2).hint(...a.at(0.9), 7, 'ice');
  const slab = (s: { at: (t: number, side?: number, up?: number) => [number, number, number]; yaw: (t: number) => number }, k: number, side: number, up: number, hx = 1.8, hz = 1.8) => { b.ice(...s.at(k, side, up), hx, hz, s.yaw(k)); b.mint(...s.at(k, side, up + 0.9)); };
  const g1 = t.gap(24, { rise: 1.4 }); slab(g1, 0.16, 0, 0, 2.4, 3); slab(g1, 0.5, 1.6, 0, 2.4, 3); slab(g1, 0.84, 0, 0, 2.4, 3);
  const r1 = t.road(16, { w: 4 }); b.cup(...r1.at(0.2, 2.6)).foe('gunk', r1.at(0.6, -2.4), r1.at(0.6, 2.4)).foe('bug', r1.at(0.85, -2, 2), r1.at(0.85, 2, 2)); b.coin(...t.pillar(r1.at(0.6, 9.5, -1.4), 2.2)); slab(r1, 0.6, 5.7, -0.4, 1.5, 1.5);
  // The rink: a frozen pond with holes in the ice
  const rink = t.road(30, { w: 9, dirt: 0, mints: 0 }); for (let i = 0; i < 4; i++) for (const s of [-5.4, -1.8, 1.8, 5.4]) { if ((i === 1 && s === -1.8) || (i === 2 && s === 5.4)) continue; b.ice(...rink.at(0.14 + i * 0.24, s, 0.12), 1.8, 3.6, rink.yaw(0)); } b.spike(...rink.at(0.38, -1.8), 1.5).spike(...rink.at(0.62, 5.4), 1.5); b.plaque(...rink.at(0.03, 0), 2).plaque(...rink.at(0.98, 0), 2.4).plaque(...rink.at(0.98, 5.4), 2);
  b.sweeper(...rink.at(0.5, 0), 6.4, 1, 4.6).foe('bean', rink.at(0.86, -5)).mints(rink.at(0.2, 5, 0.9), rink.at(0.8, 1.8, 0.9), 6, true).hint(...rink.at(0.05), 6, 'sweep');
  const g2 = t.gap(4.6); b.mint(...g2.at(0.5, 0, 2.6)); const r2 = t.road(12, { w: 3.6 }); b.cup(...r2.at(0.3, -2.4)).heart(...r2.at(0.3, 2.4));
  // Two tests for the new double jump
  t.test('ledge'); const up = t.road(12, { w: 3.8 }); b.cup(...up.at(0.3, 2.4)).foe('gunk', up.at(0.7, -2.2), up.at(0.7, 2.2)); t.test('wide'); const far = t.road(12, { w: 3.8 }); b.cup(...far.at(0.3, -2.4)).foe('bug', far.at(0.65, -2, 1.8), far.at(0.65, 2, 1.8));
  // The bridge: one long bending slide of ice
  const br = t.gap(48, { rise: 2, turn: 70, w: 7 }); for (let i = 0; i < 11; i++) { const k = (i + 0.5) / 11; if (i === 5) continue; b.ice(...br.at(k), 1.9, 2.3, br.yaw(k)); if (i % 2) b.mint(...br.at(k, 0, 0.9)); } b.bubble(...br.at(0.3, 6, 1)).coin(...br.at(0.3, 6, 4), true); b.foe('bug', br.at(0.7, -1.6, 1.4), br.at(0.7, 1.6, 1.4));
  const r3 = t.road(14, { w: 4 }); b.cup(...r3.at(0.25, 2.8)).foe('crust', r3.at(0.7, -2.4), r3.at(0.7, 2.4), 1.7);
  b.islet(...r3.at(0.5, 26), CAPE);
  // Frozen steps
  const st = t.gap(26, { rise: 9, turn: -40 }); for (const [i, s] of [-1.4, 1.4, -1.4, 1.4, 0].entries()) slab(st, 0.12 + i * 0.19, s, 0.2, 1.7, 1.7); b.life(...st.at(0.5, 6.4, 1.2), true); b.wood(...st.at(0.5, 5.8, -0.2), 1.3, 1.3, st.yaw(0.5));
  const r4 = t.road(16, { w: 4.6 }); b.coin(...t.pillar(r4.at(0.3, -10, 1), 2.2)); b.foe('sour', r4.at(0.75, -3)).goal(...r4.at(0.8)); b.plaque(...r4.at(0.85), 3);
  return b.build({ id: 'ice', name: 'Slip and Slide', tooth: 'Lateral incisor', theme: 'incisor', look: 'mint', blurb: 'Fresh mint ice. Mind the corners!', par: 110 });
}

/** A gap between two front teeth where the wind never stops. */
export function windy() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 0, 0); b.f.drum(0, 0, -28, 0, 5.4, 4.6);
  const a = t.road(16, { w: 4 }); b.start(-1, 0, 0, Math.PI / 2).hint(...a.at(0.8), 6, 'updraft').foe('gunk', a.at(0.55, -2.4), a.at(0.55, 2.4));
  const lift = (p: [number, number, number], y0: number, y1: number, speed = 7) => { b.updraft(p[0], p[2], 2.4, y0, y1, speed); b.mints([p[0], y1 - 5.5, p[2]], [p[0], y1 - 1.8, p[2]], 3, true); };
  const g1 = t.gap(20, { rise: 7 }); lift(g1.at(0.42), -9, 11.5);
  const r1 = t.road(14, { w: 4 }); b.cup(...r1.at(0.25, 2.6)).foe('crust', r1.at(0.65, -2.2), r1.at(0.65, 2.2), 1.6);
  // Narrow bridge with a sideways gale
  const br = t.road(34, { w: 1.9, rise: -2, dirt: 6 }); { const [p, q] = [br.at(0.12), br.at(0.88)]; b.gust(p[0], q[0], p[1] - 6, p[1] + 9, p[2] - 9, p[2] + 9, 0, 5); } b.hint(...br.at(0), 5, 'gust').foe('gunk', br.at(0.45), br.at(0.6)).foe('bug', br.at(0.75, 0, 1.6), br.at(0.86, 0, 1.6)); b.coin(...t.pillar(br.at(0.5, 9, -2), 2.3));
  const r2 = t.road(12, { w: 4.2 }); b.cup(...r2.at(0.3, -2.6)).heart(...r2.at(0.5, 3));
  // Three columns in a row
  const g2 = t.gap(38, { rise: 5, turn: 30, w: 7 }); for (const k of [0.17, 0.5, 0.83]) lift(g2.at(k), g2.at(k)[1] - 12, g2.at(k)[1] + 5.5); b.wood(...g2.at(0.34, 0), 1.5, 1.4, g2.yaw(0.3)).wood(...g2.at(0.67, 0), 1.5, 1.4, g2.yaw(0.7)); b.coin(...g2.at(0.5, 0, 6.6), true);
  const r3 = t.road(18, { w: 4.2 }); b.cup(...r3.at(0.2, 2.8)).foe('bean', r3.at(0.7)).foe('sour', r3.at(0.92, -2.8));
  b.lonely(...r3.at(0.5, -8), 'shot'); t.test('far'); const mid = t.road(12, { w: 4 }); b.cup(...mid.at(0.3, 2.6)).foe('bean', mid.at(0.75));
  // Biscuits in a crosswind
  const g3 = t.gap(25, { rise: 2.4 }); for (const [i, s] of [0.6, -0.8, 0.8, -0.6, 0].entries()) { b.crumble(...g3.at(0.12 + i * 0.19, s)); b.mint(...g3.at(0.12 + i * 0.19, s, 1.1)); } { const p = g3.at(0.5); b.gust(p[0] - 11, p[0] + 11, p[1] - 6, p[1] + 9, p[2] - 12, p[2] + 12, -1.2, -3); }
  const r4 = t.road(12, { w: 4 }); b.cup(...r4.at(0.3, -2.6)); const g4 = t.gap(26, { rise: 14, w: 7 }); lift(g4.at(0.3), g4.at(0)[1] - 6, g4.at(1)[1] + 5, 8.5); b.life(...t.pillar(g4.at(0.55, 11, -3), 2)); b.coin(...t.pillar(r4.at(0.5, -9.5, 0.6), 2.2));
  const end = t.road(18, { w: 5 }); b.foe('gunk', end.at(0.4, -3), end.at(0.4, 3)).foe('crust', end.at(0.6, 3), end.at(0.6, -3), 1.8).goal(...end.at(0.82)); b.plaque(...end.at(0.85), 3);
  return b.build({ id: 'windy', name: 'Windy Gap', tooth: 'Lateral incisor', theme: 'incisor', look: 'storm', blurb: 'A gale whistles between the front teeth. Open your cape!', par: 120 });
}

/** Liquorice bars that sweep the ridge clean. */
export function liquorice() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 0, 0, 90); b.f.drum(0, 0, -28, 0, 5.4, 4.6);
  const disc = (len: number, r: number, rise = 0) => { const g = t.gap(len, { rise, w: r + 1 }), c = g.at(0.5); b.f.drum(c[0], c[2], -28, c[1], r + 1.6, r, 0.6); return { g, c }; };
  const ring = (c: [number, number, number], r: number, n = 5) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; b.plaque(c[0] + Math.cos(a) * r * 0.62, c[1], c[2] + Math.sin(a) * r * 0.62, r * 0.42); b.mint(c[0] + Math.cos(a) * r * 0.62, c[1] + 0.8, c[2] + Math.sin(a) * r * 0.62); } };
  const a = t.road(12, { w: 3.8 }); b.start(-1, 0, 0, Math.PI / 2).hint(...a.at(1), 7, 'sweep');
  { const { c } = disc(16, 6.4, 0); ring(c, 6.4); b.sweeper(...c, 5.8, 1, 3.6); }
  const r1 = t.road(12, { w: 3, rise: 2 }); b.cup(...r1.at(0.35, 1.8)).foe('gunk', r1.at(0.7, -1.8), r1.at(0.7, 1.8)); t.gap(4.4);
  { const { c } = disc(15, 7, 0); ring(c, 7, 6); b.sweeper(...c, 6.4, 2, 4.8); b.coin(...t.pillar([c[0], c[1] + 1.4, c[2] - 12.2], 2.2)); }
  const g2 = t.gap(12, { rise: 2.4 }); b.crumble(...g2.at(0.28, 0.6)).crumble(...g2.at(0.66, -0.6));
  const r2 = t.road(26, { w: 4.4, turn: -40 }); b.cup(...r2.at(0.12, -3)).sweeper(...r2.at(0.42), 4.2, 2, 4.2).sweeper(...r2.at(0.78), 4.2, 2, -3.8).foe('bug', r2.at(0.6, -2, 1.8), r2.at(0.6, 2, 1.8)); b.heart(...r2.at(0.05, 3));
  t.test('far'); const rf = t.road(12, { w: 4 }); b.cup(...rf.at(0.3, 2.6)).sweeper(...rf.at(0.65), 3.6, 1, 3.4);
  const g3 = t.gap(22, { rise: 3 }); b.wheel(g3.at(0.5, 0, -0.3), 4.6, 4, 1.4, 1.4, 9, g3.yaw(0.5)); b.life(...g3.at(0.5, 0, 0.4), true); b.hint(...g3.at(0), 6, 'wheel');
  const r3 = t.road(12, { w: 3.6 }); b.cup(...r3.at(0.4, 2.2)).foe('crust', r3.at(0.75, -2), r3.at(0.75, 2), 1.6); b.coin(...t.pillar(r3.at(0.5, 9.8, 1), 2.2)); b.lonely(...r3.at(0.5, -8), 'mega');
  // The mixer: a wide disc with two bars at different speeds
  { const { c } = disc(22, 10, 0); ring(c, 10, 8); b.plaque(...c, 2.6).sweeper(...c, 9.4, 2, 6.2).sweeper(c[0], c[1], c[2], 5, 1, -3.4).foe('bean', [c[0], c[1], c[2] + 7]).foe('gunk', [c[0] - 4, c[1], c[2] - 6], [c[0] + 4, c[1], c[2] - 6]); }
  const g4 = t.gap(13, { rise: 4 }); b.brush(...t.pillar(g4.at(0.45, 0, -5), 1.9, { dirt: false }), 25); b.coin(...g4.at(0.45, 0, 4.4), true);
  const r4 = t.road(30, { w: 4, rise: 3, turn: 40 }); b.cup(...r4.at(0.08, 2.8)); for (const [i, k] of [0.27, 0.48, 0.69].entries()) b.sweeper(...r4.at(k), 3.7, 1, i % 2 ? -2.9 : 2.9, i / 3); const end = t.road(10, { w: 5 }); b.goal(...end.at(0.6)).sealGoal('shot').hint(...end.at(0.1), 5, 'gumdoor'); b.plaque(...end.at(0.7), 3);
  return b.build({ id: 'liquorice', name: 'The Liquorice Line', tooth: 'Lateral incisor', theme: 'incisor', look: 'premolar', blurb: 'Hop the sweeping bars, and keep your feet up.', par: 120 });
}

/** Ride the floss from tooth tip to tooth tip. */
export function express() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 14, 0, 90); b.f.drum(0, 0, -28, 14, 6, 4.6);
  const a = t.road(12, { w: 3.8 }); b.start(-1, 14, 0, Math.PI / 2).hint(...a.at(0.9), 5, 'zip');
  const line = (s: ReturnType<Trail['gap']>, side0: number, side1: number, sag = 1.6, k0 = 0.02, k1 = 0.96) => { b.zip(s.at(k0, side0, 2.7), s.at((k0 + k1) / 2, (side0 + side1) / 2, 2.7 - sag), s.at(k1, side1, 2.9)); for (const k of [0.25, 0.4, 0.55, 0.7]) { const u = k0 + (k1 - k0) * k; b.mint(...s.at(u, side0 + (side1 - side0) * k, 1.4 - sag * Math.sin(k * Math.PI))); } };
  line(t.gap(34, { rise: -5, turn: 30, w: 8 }), 0, 0); const r1 = t.road(13, { w: 4 }); b.cup(...r1.at(0.4, 2.6)).foe('gunk', r1.at(0.7, -2.4), r1.at(0.7, 2.4));
  // Two lines side by side: the left one drops you at a coin
  const g2 = t.gap(40, { rise: -4, w: 13 }); line(g2, 2.4, 2, 1.8); b.zip(g2.at(0.02, -2.4, 2.7), g2.at(0.3, -6, 1), g2.at(0.52, -9.4, 0.4)); b.coin(...t.pillar(g2.at(0.6, -9.8, -2.6), 2.4)); b.zip(g2.at(0.64, -9, 0.6), g2.at(0.82, -5, 0.6), g2.at(0.96, -1, 2.4)); b.hint(...g2.at(0), 5, 'lines');
  const r2 = t.road(16, { w: 4.4 }); b.cup(...r2.at(0.25, 2.8)).foe('sour', r2.at(0.8, 3)).foe('crust', r2.at(0.55, -2.6), r2.at(0.55, 2.6), 1.7); { const p = r2.at(0.92, -1.6); b.brush(...p, 25).mints([p[0], p[1] + 3, p[2]], [p[0], p[1] + 7, p[2]], 3, true); }
  // Up by brush, then swap lines in the air
  const g3 = t.gap(52, { rise: 5, turn: -50, w: 11 }); b.zip(g3.at(0.005, -1.6, 7.6), g3.at(0.2, -1.4, 5.2), g3.at(0.38, 0, 3.8)); t.pillar(g3.at(0.455, 0.4, -0.6), 2.8); b.zip(g3.at(0.51, 0.6, 2.7), g3.at(0.62, 2.4, 0.4), g3.at(0.76, 1, 1.2)); t.pillar(g3.at(0.885, 2.6, -0.6), 3); b.zipMints(4); b.life(...g3.at(0.45, 0.4, 3.4), true); 
  const r3 = t.road(14, { w: 4.2 }); b.cup(...r3.at(0.3, -2.6)).heart(...r3.at(0.3, 2.6)).foe('bean', r3.at(0.75)); b.coin(...t.pillar(r3.at(0.5, 9.6, 0.8), 2.2));
  b.islet(...r3.at(0.5, -34.4), DASH2); t.test('far'); const rf = t.road(11, { w: 3.8 }); b.cup(...rf.at(0.3, -2.4)).foe('crust', rf.at(0.7, -2.2), rf.at(0.7, 2.2), 1.7);
  const g4 = t.gap(12, { rise: 4 }); b.mover(g4.at(0.3), g4.at(0.62, 0, 0.8), 1.6, 1.6, 4.4, 0, g4.yaw(0)); const r4 = t.road(9, { w: 3.6 }); b.cup(...r4.at(0.4, 2)); b.foe('gunk', r4.at(0.6, -2), r4.at(0.6, 2));
  // The long one
  const g5 = t.gap(84, { rise: -12, turn: 60, w: 9 }); b.zip(...[0.01, 0.2, 0.4, 0.6, 0.8, 0.97].map((k, i) => g5.at(k, [0, 3, -3, 3, -2, 0][i], 2.8 - [0, 1.4, 1.8, 1.8, 1.4, 0][i]))); b.zipMints(12); b.coin(...t.pillar(g5.at(0.985, 9.4, -0.6), 2.2));
  const end = t.road(20, { w: 5 }); b.foe('gunk', end.at(0.35, -3), end.at(0.35, 3)).foe('gunk', end.at(0.55, 3), end.at(0.55, -3)).goal(...end.at(0.8)).sealGoal('mega').hint(...end.at(0.6), 5, 'rockdoor'); b.plaque(...end.at(0.85), 3);
  return b.build({ id: 'express', name: 'Floss Express', tooth: 'Central incisor', theme: 'incisor', blurb: 'All aboard! The whole ridge is strung with floss.', par: 110 });
}

/** The jaw above keeps closing. */
export function chomp() {
  const b = new Builder(-26, -13, 1.25), t = new Trail(b, 0, 0, 0, 90); b.f.drum(0, 0, -28, 0, 5.4, 4.6);
  const a = t.road(14, { w: 4 }); b.start(-1, 0, 0, Math.PI / 2).hint(...a.at(1), 7, 'chomp');
  const r1 = t.road(26, { w: 3.6 }); for (const [i, k] of [0.18, 0.5, 0.82].entries()) b.hammer(...r1.at(k), 2.6, 3.4, i * 0.3); b.cup(...r1.at(0.98, 2.2));
  t.gap(4.6, { rise: 0.8 }); const r2 = t.road(30, { w: 5.4, turn: 45 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.hammer(...r2.at(0.16 + i * 0.22, s * 2.7), 2.3, 3, i * 0.18 + (s > 0 ? 0.5 : 0)); b.foe('gunk', r2.at(0.05, -3), r2.at(0.05, 3)).foe('crust', r2.at(0.93, -3), r2.at(0.93, 3), 1.8); b.coin(...t.pillar(r2.at(0.6, -11.6, 0.8), 2.3));
  const g2 = t.gap(17, { rise: 1 }); b.wood(...g2.at(0.2), 1.7, 1.7, g2.yaw(0)).wood(...g2.at(0.5), 1.7, 1.7, g2.yaw(0)).wood(...g2.at(0.8), 1.7, 1.7, g2.yaw(0)); b.mints(g2.at(0.2, 0, 1), g2.at(0.8, 0, 1), 3, true);
  const r3 = t.road(14, { w: 4 }); b.cup(...r3.at(0.3, 2.6)).heart(...r3.at(0.3, -2.8)).foe('bean', r3.at(0.7)); b.life(...t.pillar(r3.at(0.55, 10, -1), 2.1));
  t.test('far'); const rf = t.road(16, { w: 4 }); b.cup(...rf.at(0.2, 2.6)).hammer(...rf.at(0.5), 2.6, 3).hammer(...rf.at(0.85), 2.6, 3, 0.4);
  // Stepping stones, each with a tooth above it
  const g3 = t.gap(34, { rise: 3, turn: -45, w: 8 }); for (let i = 0; i < 5; i++) { const p = g3.at(0.11 + i * 0.195, i % 2 ? 1.6 : -1.6); t.pillar(p, 2.3); b.hammer(...p, 1.9, 3.6, i * 0.23); b.mint(...g3.at(0.11 + i * 0.195, i % 2 ? 1.6 : -1.6, 0.9)); }
  const r4 = t.road(18, { w: 4 }); b.cup(...r4.at(0.2, -2.6)).foe('sour', r4.at(0.85, 2.8)).foe('gunk', r4.at(0.55, 2.6), r4.at(0.55, -2.6)); b.coin(...t.pillar(r4.at(0.6, 9.8, -1.6), 2.2));
  const g4 = t.gap(14, { rise: 3.4 }); b.mover(g4.at(0.3, -3), g4.at(0.3, 3), 1.5, 1.5, 4.2, 0, g4.yaw(0)).mover(g4.at(0.72, 3, -0.4), g4.at(0.72, -3, -0.4), 1.5, 1.5, 4.2, 0, g4.yaw(0));
  // The gauntlet: a wave of chomping runs down the ridge
  const r5 = t.road(48, { w: 3.8, rise: 4 }); b.cup(...r5.at(0.05, 2.6)); for (let i = 0; i < 8; i++) b.hammer(...r5.at(0.15 + i * 0.1), 2.5, 2.9, 1 - i * 0.16); b.coin(...r5.at(0.5, 5.4, 1.6), true).bubble(...r5.at(0.44, 5.4, -1.2));
  const end = t.road(12, { w: 5 }); b.goal(...end.at(0.65)).sealGoal('mega').hint(...end.at(0.1), 5, 'rockdoor'); b.plaque(...end.at(0.7), 3);
  return b.build({ id: 'chomp', name: 'Chomp Street', tooth: 'Central incisor', theme: 'incisor', look: 'canine', blurb: 'The other jaw is hungry. Watch what is above you.', par: 120 });
}

/** Up a long broken stair with coffee at your heels. */
export function espresso() {
  const b = new Builder(-30, -23, 1.25), t = new Trail(b, 0, -8, 0, 90, -34, 0.08); b.f.drum(0, 0, -34, -8, 6, 4.8);
  const a = t.road(18, { w: 4.2 }); b.start(-1, -8, 0, Math.PI / 2).hint(...a.at(0.8), 6, 'coffee').foe('gunk', a.at(0.6, -2.4), a.at(0.6, 2.4)); b.coin(...t.pillar([-2, -10.4, 10.4], 2.3)); b.cup(...a.at(0.85, 2.8));
  t.test('vast'); const over = t.road(14, { w: 4 }); b.cup(...over.at(0.4, -2.6)).foe('bean', over.at(0.75)).foe('gunk', over.at(0.6, -2.4), over.at(0.6, 2.4));
  b.flood(-22, 27, 1.2, -5.2);
  const steps = (n: number, len: number, rise: number, turn = 0, each: (p: [number, number, number], yaw: number, i: number) => void = (p, y) => b.wood(...p, 1.7, 1.6, y)) => { const g = t.gap(len, { rise, turn, w: 6 }); for (let i = 0; i < n; i++) { const k = (i + 0.7) / (n + 0.4), p = g.at(k, i % 2 ? 1.2 : -1.2, 0.2); each(p, g.yaw(k), i); b.mint(p[0], p[1] + 0.9, p[2]); } return g; };
  steps(3, 15, 5); const r1 = t.road(20, { w: 3.6, rise: 3, turn: 45 }); b.foe('gunk', r1.at(0.4, -2.2), r1.at(0.4, 2.2)).foe('bug', r1.at(0.75, -2, 1.6), r1.at(0.75, 2, 1.6)); b.cup(...r1.at(0.12, 2.4));
  steps(3, 16, 4.6, 0, (p, y) => b.crumble(...p, 1.3, 1.3, y)); const r2 = t.road(18, { w: 3.6, rise: 3.4, turn: 45 }); b.roller([0.97, 0.7, 0.4, 0.05].map(k => r2.at(k)), 0.8, 5.5, 12); b.cup(...r2.at(0.04, -2.4)); b.heart(...r2.at(0.5, 2.6));
  { const g = t.gap(13, { rise: 7 }), p = g.at(0.4, 0, -1.6); b.brush(...t.pillar(p, 2, { dirt: false }), 25.5); b.mints([p[0], p[1] + 3, p[2]], [p[0], p[1] + 7, p[2]], 3, true); b.coin(...g.at(0.4, 0, 7.6), true); }
  const r3 = t.road(20, { w: 3.8, rise: 2.6, turn: 45 }); b.cup(...r3.at(0.1, 2.4)).foe('crust', r3.at(0.5, -2.2), r3.at(0.5, 2.2), 1.6).foe('gunk', r3.at(0.8, 2.2), r3.at(0.8, -2.2)); b.life(...t.pillar(r3.at(0.6, -11, 0.4), 2));
  steps(4, 20, 6.4, 0, (p, y, i) => (i % 2 ? b.crumble(...p, 1.3, 1.3, y) : b.wood(...p, 1.6, 1.6, y))); const r4 = t.road(18, { w: 3.6, rise: 3, turn: 45 }); b.cup(...r4.at(0.1, -2.4)).sweeper(...r4.at(0.6), 3.4, 1, 3);
  { const g = t.gap(13, { rise: 3 }); b.mover(g.at(0.5, 0, -2.4), g.at(0.5, 0, 0.4), 1.5, 1.7, 3.4, 0, g.yaw(0)); } const end = t.road(18, { w: 5 }); b.cup(...end.at(0.15, 3)); b.coin(...t.pillar(end.at(0.5, -10, -1), 2.2)); b.goal(...end.at(0.75)); b.plaque(...end.at(0.8), 3);
  return b.build({ id: 'espresso', name: 'Espresso Express', tooth: 'Lateral incisor', theme: 'incisor', look: 'premolar', blurb: 'Coffee up to here, and rising. Run for the top!', par: 100 });
}
