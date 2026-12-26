// The other seven molars: caves to explore, with three cavities to fill in each.
// The chewing surface is always at row 17, which is where the cave light starts to fade.
import { LevelBuilder } from '../level';
import { cocoon, door, under, vault, wide } from './gates';

const Y = 17;
/** Solid tooth with a surface of cusps: pairs of [flat, height], ending on a flat. */
function crown(w: number, h: number, ...shape: number[]) {
  const b = new LevelBuilder(w, h), g = b.path(0, Y); b.fill(0, 0, 2, h); b.fill(w - 2, 0, 2, h);
  for (let i = 0; i < shape.length; i += 2) { g.flat(shape[i]); const n = shape[i + 1]; if (n) g.up(n).flat(4).down(n); }
  if (g.x < w) g.flat(w - g.x); return b;
}
/** A zigzag of brush sticks from y0 up to y1, two tiles wide, three rows apart. */
const rungs = (b: LevelBuilder, x: number, y0: number, y1: number, dx = 2) => { for (let y = y0 - 3, i = 0; y >= y1; y -= 3, i++) b.ledge(x + (i & 1 ? dx : 0), y, 2); };

// Popcorn Pits: every floor has a bouncy brush, and they throw you a long way.
export function bounce() {
  const b = crown(120, 58, 10, 2, 14, 3, 14, 3, 12, 2);        // flats at 0, 22, 52, 82, 106
  b.startAt(55, Y); b.goalAt(62, Y); b.hint(52, 11, 12, 'popcorn'); b.checkpoint(58, Y);
  b.gunk(23, 17, 26); b.bug(14, 11, 20); b.mints(39, 13, 5); b.mints(72, 13, 5); b.gunk(108, 17, 115);
  // West: a pit with an alcove halfway up
  b.clear(28, 17, 4, 11); b.clear(14, 28, 27, 8); b.clear(4, 21, 10, 9); b.clear(12, 27, 3, 3); b.brush(29, 36, 2, 1980); b.mints(30, 33, 6, 0, -2.6);
  b.brush(15, 36, 2, 1250); b.core(6, 30); b.crust(18, 36, 25); b.checkpoint(33, 36); b.ledge(10, 26, 3); b.coin(5, 23); b.bug(22, 31.6, 27); b.mints(19, 34.8, 5);
  // East: spikes with bubbles over them
  b.clear(85, 17, 4, 11); b.clear(76, 28, 38, 8); b.brush(86, 36, 2, 1980); b.mints(87, 33, 6, 0, -2.6); b.spikes(94, 35, 10); b.bubble(96, 32.6); b.bubble(100, 32); b.mints(96, 30.4, 3, 2, -0.2);
  b.checkpoint(82, 36); b.core(110, 36); b.sour(112.6, 36, -1, 2.6); b.gunk(77, 36, 80); b.coin(98, 29.4); b.heart(112, 35);
  // Deep: hop from brush to brush over the soda
  b.clear(36, 36, 4, 6); b.clear(36, 38, 11, 4); b.clear(46, 38, 28, 12); b.brush(37, 42, 2, 1300); b.checkpoint(43, 42);
  b.acid(50, 50, 16, 3); b.fill(54, 48, 3, 5); b.fill(60, 48, 3, 5); b.brush(54.5, 48, 2, 950); b.brush(60.5, 48, 2, 950); b.bug(57.5, 43.6, 57.5, 1.4); b.mints(52, 45, 7, 2, 0);
  b.brush(47, 50, 2, 1450); b.core(69, 50); b.brush(72, 50, 2, 1950); b.clear(71, 28, 6, 11); b.fill(75, 32, 2, 7); b.mints(73, 46, 6, 0, -2.6); b.coin(57, 40.4); b.bubble(51, 43.6);
  cocoon(b, 65, 11); wide(b, 108, 36); wide(b, 8, 30);
  return b.build({ id: 'bounce', name: 'Popcorn Pits', tooth: 'Lower second molar', theme: 'molar', blurb: 'Big brushes, big bounces. Fill all three cavities.', par: 150, spot: 10, mood: 'candy' });
}

// The Soda Works: pools of fizz, crossed by cotton rolls and floss.
export function works() {
  const b = crown(122, 60, 16, 3, 12, 2, 16, 2);        // flats at 0, 32, 56, 84
  b.startAt(60, Y); b.goalAt(68, Y); b.checkpoint(64, Y); b.life(104.4, 10.8); b.hint(56, 11, 14, 'works');
  b.gunk(34, 17, 38); b.bug(22, 10, 28); b.mints(45, 14, 5); b.mints(75, 14, 5); b.crust(87, 17, 92); b.mints(4, 16, 6);
  b.gunk(107, 17, 114); b.mints(106, 15.6, 6);
  // West works: two cotton rolls over a long pool
  b.clear(10, 17, 4, 9); b.clear(4, 26, 36, 9); rungs(b, 10, 33, 18); b.fill(4, 33, 9, 2); b.acid(13, 34, 19, 3); b.fill(32, 34, 1, 3); b.fill(13, 37, 20, 1);
  b.mover(14, 32, 19, 32, 3, 4.4); b.mover(29, 32, 24, 30, 3, 4.4); b.checkpoint(8, 33); b.sour(35, 35, -1, 2.6); b.core(38, 35); b.mints(15, 30.4, 9, 2, 0); b.coin(21.5, 27.4); b.bug(23, 28, 23, 1);
  // Down the drain from the west to a floss line under the pool
  b.tartar(33, 35, 3, 1); b.clear(33, 36, 3, 6); b.hint(31, 30, 9, 'tartar'); b.clear(8, 41, 28, 12); b.fill(32, 47, 4, 6); b.checkpoint(34, 47); rungs(b, 33, 47, 36, 1);
  b.zip(31, 43.4, 15, 47.6); b.mints(28, 45.4, 5, -2.4, 0.62); b.acid(13, 53, 19, 2); b.core(10, 53); b.coin(29, 49.6); b.bubble(28, 48); b.bubble(24, 48.8); b.bubble(20, 49.6); b.bubble(16, 50.4); b.gunk(9, 53, 11.6);
  b.brush(8, 53, 1, 1300); b.ledge(9, 46, 3); b.rope(20, 41.2, 4.6, 0.8, 2.6); b.rope(27, 41.2, 4, 0.8, 2.6, 0.5); b.heart(9, 43);
  // East works: rolls going up and down between pools
  b.clear(100, 17, 4, 8); b.ledge(100, 22, 2); b.ledge(102, 19, 2); b.clear(76, 25, 42, 16); b.fill(98, 25, 8, 1); b.clear(98, 25, 8, 1); b.fill(97, 27, 10, 2); b.checkpoint(104, 27); b.gunk(98, 27, 101);
  b.mover(108, 28, 108, 38, 3, 5); b.fill(112, 39, 6, 2); b.coin(116, 28); b.ledge(114, 31, 3); b.sour(116.6, 39, -1, 2.4); b.acid(94, 41, 18, 2); b.mover(103, 38, 97, 36, 3, 4); b.mints(98, 34.6, 5, 1.7, 0.3);
  b.fill(86, 37, 7, 4); b.crust(87, 37, 91); b.acid(82, 41, 4, 2); b.core(79, 41); b.brush(76, 41, 2, 1350); b.ledge(77, 32, 4); b.ledge(82, 31, 4); b.ledge(88, 30, 4); b.ledge(93, 28.4, 3); b.ledge(93, 28, 3); b.mints(83, 29.6, 3);
  vault(b, 115, 17); wide(b, 80, 41); b.ledge(81, 32, 3); b.insertX(37, 5); door(b, 38, 35, 9);
  return b.build({ id: 'works', name: 'The Soda Works', tooth: 'Lower second molar', theme: 'molar', blurb: 'Cross the fizzing pools. Do not fall in.', par: 170, spot: 19, mood: 'ember', way: { 2: [[10, 46], [33, 47], [34, 35], [8, 33], [11, 24], [12, 17]] } });
}

// Toffee Mines: sticky seams and tartar plugs. Splatting is the way down, and the way out.
export function mines() {
  const b = crown(116, 60, 12, 2, 14, 2, 18, 2, 14, 2);        // flats at 0, 24, 46, 72, 94
  b.startAt(50, Y); b.goalAt(60, Y); b.checkpoint(56, Y); b.hint(46, 11, 14, 'mines');
  b.toffee(26, 17, 6); b.toffee(73, 17, 6); b.gunk(4, 17, 10); b.bug(38, 12, 42); b.mints(38, 13.6, 4); b.mints(65, 13.6, 4); b.life(64, 10.8); b.crust(98.4, 15, 101.6);
  // West seam
  b.clear(33, 17, 4, 5); b.tartar(33, 17, 4, 1); b.clear(8, 21, 30, 6); b.toffee(26, 27, 7); b.gunk(18, 27, 24); b.mints(20, 25.6, 6); rungs(b, 33, 27, 19); b.checkpoint(37, 27);
  b.clear(8, 27, 4, 6); b.tartar(8, 27, 4, 1); b.clear(4, 32, 26, 7); b.toffee(6, 39, 6); b.toffee(14, 39, 6); b.crust(13, 39, 19); b.fill(22, 36, 8, 3); b.core(27, 36); b.mints(8, 37.6, 6, 2, 0);
  b.coin(5, 34); b.ledge(4, 35.4, 3); b.ledge(4, 35, 3); rungs(b, 8, 39, 24); b.checkpoint(12.6, 39);
  // East seam: toffee on every step
  b.clear(82, 17, 4, 6); b.tartar(82, 17, 4, 1); b.clear(80, 21, 30, 5); rungs(b, 82, 26, 19); b.toffee(87, 26, 7); b.bug(90, 23, 98); b.checkpoint(82, 26); b.mints(88, 24.6, 7);
  b.clear(100, 26, 10, 14); b.fill(104, 29, 6, 1); b.toffee(105, 29, 5); b.fill(100, 32, 5, 1); b.fill(105, 35, 5, 1); b.toffee(105, 35, 5); b.core(103, 40); b.gunk(101, 32, 104); b.sour(108.6, 40, -1, 2.4); b.ledge(102, 37, 3); b.ledge(100, 29, 3); b.coin(108.6, 27.4); b.heart(108.6, 33.6);
  // Deep seam, under two plugs, with a long climb out on fresh rungs
  b.clear(78, 26, 3, 8); b.clear(78, 24, 4, 2); b.tartar(78, 26, 3, 1); b.clear(44, 34, 37, 7); b.checkpoint(77, 41); rungs(b, 78, 41, 27, 1);
  b.toffee(62, 41, 7); b.toffee(70, 41, 5); b.sour(60, 41, 1, 2.4); b.crust(63, 41, 68); b.mints(62, 39.6, 6, 2, 0);
  b.clear(44, 41, 4, 6); b.tartar(44, 41, 4, 1); b.clear(44, 46, 34, 7); b.toffee(50, 53, 7); b.toffee(60, 53, 7); b.gunk(49, 53, 57); b.bug(59, 49.6, 66); b.core(74, 53); b.coin(76, 48); b.ledge(74, 49.4, 3); b.ledge(74, 49, 3); b.mints(52, 51.6, 8, 2, 0); rungs(b, 44, 53, 38);
  b.checkpoint(80.8, 17); vault(b, 64, 17); wide(b, 74, 15, 18); wide(b, 43, 15); b.insertX(25, 5); door(b, 26, 36, 4);
  return b.build({ id: 'mines', name: 'Toffee Mines', tooth: 'Lower first molar', theme: 'molar', blurb: 'Splat through tartar and toffee to find the cavities.', par: 180, spot: 11, mood: 'amber' });
}

// Fizz Chambers: fountains lift you between the caves.
export function chambers() {
  const b = crown(118, 62, 14, 3, 14, 2, 16, 3, 14, 2);        // flats at 0, 28, 50, 80, 102
  b.startAt(56.6, Y); b.goalAt(66, Y); b.checkpoint(59, Y); b.life(98, 10.8); b.hint(50, 11, 14, 'chambers');
  b.gunk(30, 17, 34); b.bug(18, 9.6, 24); b.mints(42, 14, 4); b.mints(70, 13.4, 4); b.gunk(78.4, 14, 81.6); b.crust(106.4, 15, 109.6);
  // West: one tall chamber with fountains on a rhythm
  b.clear(36, 17, 3, 14); b.clear(6, 24, 33, 7); b.fountain(36, 31, 3, 15, 4, 0.75); b.mints(37.5, 28, 5, 0, -2.4); b.checkpoint(33, 31); b.spikes(20, 30, 8); b.fountain(22, 30, 3, 4, 2.6, 0.55); b.mints(20, 26.4, 5, 2, 0); b.bug(12, 28, 18);
  b.clear(6, 31, 4, 12); b.fountain(6, 43, 4, 13, 3.6, 0.7); b.clear(6, 37, 24, 6); b.crust(14, 43, 20); b.sour(28, 43, -1, 2.4); b.core(25, 43); b.mints(12, 41.6, 6, 2, 0); b.coin(29, 39); b.ledge(26, 40, 4); b.coin(7.4, 25.6);
  // East: up through a chimney to an attic, or down to the pool
  b.clear(90, 17, 3, 12); b.clear(84, 29, 28, 8); b.fountain(90, 37, 3, 21, 4, 0.75); b.mints(91.5, 34, 6, 0, -2.6); b.checkpoint(87, 37); b.gunk(95, 37, 100);
  b.clear(105, 21, 7, 10); b.fountain(108, 37, 3, 12, 3.4, 0.65); b.fill(105, 25, 3, 4); b.clear(100, 21, 6, 4); b.core(103, 25); b.mints(109.5, 34, 4, 0, -2.4); b.bug(106, 23, 110);
  b.heart(101, 24); b.coin(86, 30.6); b.ledge(84, 32, 4);
  // Deep: a hall of fountains over soda
  b.clear(80, 33, 5, 4); b.clear(78, 33, 4, 17); b.fountain(78, 50, 4, 17, 4, 0.7); b.clear(42, 38, 40, 12); b.checkpoint(76, 50); b.acid(54, 50, 20, 3); b.fountain(69, 50, 3, 8, 3, 0.62); b.fountain(63, 50, 3, 8, 3, 0.62, 0.35); b.fountain(57, 50, 3, 8, 3, 0.62, 0.7);
  b.mints(70.5, 41.6, 3, -6, 0); b.bug(60, 40, 66, 0.5); b.ledge(66, 45, 3); b.ledge(60, 45, 3); b.core(47, 50); b.gunk(49, 50, 52); b.coin(43.4, 41); b.ledge(42, 43, 3); b.ledge(44, 46.6, 3); b.ledge(45, 46, 3); b.hint(70, 42, 12, 'pulse');
  vault(b, 113, 17); wide(b, 49, 50); wide(b, 41, 17, 18); b.insertX(22, 5); door(b, 23, 43, 6);
  return b.build({ id: 'chambers', name: 'Fizz Chambers', tooth: 'Upper first molar', theme: 'molar', blurb: 'Time the fountains to reach every cavity.', par: 170, spot: 1, mood: 'mint' });
}

// Floss Works: huge caves strung with lines and loops.
export function lines() {
  const b = crown(124, 62, 14, 2, 14, 3, 16, 3, 14, 2);        // flats at 0, 26, 50, 82, 108
  b.startAt(56.6, Y); b.goalAt(66, Y); b.checkpoint(59, Y); b.hint(50, 11, 16, 'lines');
  b.gunk(28, 17, 32); b.bug(42, 10, 47); b.mints(42, 13, 4); b.mints(74, 13, 4); b.crust(78.4, 14, 81.6); b.mints(16, 14.4, 5); b.gunk(114.4, 17, 118);
  // West: one long line down, two loops back
  b.clear(35, 17, 4, 9); b.clear(4, 24, 35, 16); b.fill(33, 26, 6, 3); b.checkpoint(37, 26); rungs(b, 35, 26, 18); b.zip(32.4, 23.4, 13, 33); b.mints(29, 26.2, 6, -2.8, 1.39);
  b.fill(4, 37, 9, 3); b.core(8, 37); b.spikes(13, 39, 20); b.rope(18, 29, 5.6, 0.95, 2.6); b.rope(26, 26.6, 5.6, 0.95, 2.6, 0.5); b.brush(11, 37, 2, 900); b.coin(6, 27); b.ledge(4, 34, 3); b.ledge(6, 31, 3); b.ledge(4, 28.4, 3); b.ledge(4, 28, 3); b.bug(19, 26, 25); b.bubble(17, 36); b.bubble(22, 35); b.bubble(27, 34); b.ledge(30, 31, 3);
  // East: criss-crossing lines
  b.clear(96, 17, 4, 7); b.clear(84, 23, 36, 20); b.fill(94, 25, 8, 2); b.checkpoint(98, 25); rungs(b, 96, 25, 18); b.zip(101, 22.4, 117, 28); b.fill(115, 31, 5, 2); b.zip(114.4, 28.4, 92, 34.4); b.gunk(116, 31, 119); b.fill(84, 37, 9, 6); b.checkpoint(86, 37); b.crust(87, 37, 91);
  b.mints(104, 24.6, 5, 2.4, 0.84); b.mints(111, 30.4, 6, -3, 0.8); b.zip(93, 34, 112, 40.6); b.core(116, 43); b.mints(97, 36.6, 5, 3, 1.04); b.coin(103, 33); b.bubble(103, 35.4); b.spikes(93, 42, 18);
  b.ledge(117, 40, 3); b.ledge(114, 37, 3); b.ledge(117, 34, 3); b.ledge(111, 33, 3); b.rope(106, 23.4, 5, 0.95, 2.6); b.ledge(110, 30, 2); b.heart(88, 30); b.ledge(86, 34, 3); b.ledge(89, 31, 3); b.ledge(86, 28, 3); b.ledge(90, 26, 3);
  // Deep: a pool under a string of loops
  b.clear(84, 43, 3, 8); b.tartar(84, 37, 3, 6); b.hint(83, 32, 8, 'tartar'); b.clear(44, 45, 43, 9); b.checkpoint(82, 54); rungs(b, 84, 54, 37, 1); b.acid(54, 54, 22, 3);
  b.rope(72, 45, 4.4, 0.9, 2.5); b.swing(3); b.rope(65, 45, 4.4, 0.9, 2.5, 0.5); b.swing(3); b.rope(58, 45, 4.4, 0.9, 2.5); b.swing(3); b.core(48, 54); b.gunk(49, 54, 52.4); b.coin(61.6, 47); b.sour(46, 54, 1, 2.6);
  under(b, 115, 43, 33); b.fill(120, 31, 9, 2); b.ledge(117, 34, 3); b.ledge(111, 40, 3);
  b.insertX(49, 5); door(b, 50, 54, 9); wide(b, 40, 17, 18, true); wide(b, 10, 37);
  return b.build({ id: 'lines', name: 'Floss Works', tooth: 'Upper first molar', theme: 'molar', blurb: 'Great caves strung with floss lines and loops.', par: 190, spot: 8, mood: 'peach' });
}

// Dark Decay: almost no light, tight tunnels and the meanest plaque.
export function decay() {
  const b = crown(114, 60, 12, 2, 12, 2, 18, 2, 14, 2);        // flats at 0, 22, 42, 68, 90
  b.startAt(48.6, Y); b.goalAt(58, Y); b.checkpoint(51, Y); b.life(62, 10.8); b.hint(42, 11, 16, 'decay');
  b.crust(24, 17, 27); b.bug(34, 11, 40); b.gunk(70.4, 15, 73.6); b.mints(35, 13.6, 4); b.mints(61, 13.6, 4); b.crust(96.4, 15, 99.6); b.mints(4, 16, 6);
  // West tunnels
  b.clear(29, 17, 3, 11); rungs(b, 29, 28, 18, 1); b.clear(6, 24, 26, 4); b.checkpoint(27, 28); b.spikes(17, 27, 4); b.gunk(9, 28, 15); b.bug(17, 25.6, 21, 0.3); b.mints(16, 25, 6);
  b.clear(6, 28, 3, 10); b.ledge(6, 28, 3); b.ledge(6, 31, 2); b.ledge(7, 34, 2); b.clear(6, 34, 30, 4); b.crust(12, 38, 18); b.fill(21, 36, 2, 2); b.spikes(23, 37, 4); b.fill(27, 36, 2, 2); b.sour(33.6, 38, -1, 2.2); b.core(31.6, 38); b.checkpoint(10, 38); b.mints(12, 36.6, 5); b.coin(35, 35.6); b.coin(7, 25.4);
  // East tunnels: a crumbling bridge in the dark
  b.clear(80, 17, 3, 9); rungs(b, 80, 26, 18, 1); b.clear(78, 22, 30, 4); b.checkpoint(83, 26); b.clear(88, 26, 14, 8); b.spikes(88, 33, 14); b.crumble(89, 26, 2); b.crumble(92.5, 27, 2); b.crumble(96, 26, 2); b.crumble(99.5, 26, 2); b.bug(90, 23, 98, 0.4); b.mints(89.6, 24.6, 6, 2, 0); b.gunk(103, 26, 106);
  b.clear(105, 26, 3, 15); b.ledge(105, 26, 3); rungs(b, 105, 41, 27, 1); b.clear(84, 37, 24, 4); b.sour(97, 41, 1, 2.2); b.crust(87, 41, 94); b.core(85.6, 41); b.checkpoint(102, 41); b.mints(88, 39.6, 6, 2, 0); b.brush(88, 33, 1, 1150); b.brush(101, 33, 1, 1150); b.ledge(88, 30, 1); b.heart(107, 23);
  // Deep: a long gauntlet between the two
  b.clear(34, 34, 3, 16); rungs(b, 34, 50, 38, 1); b.ledge(34, 38, 3); b.clear(34, 46, 46, 4); b.checkpoint(38, 50); b.gunk(39, 50, 42.8); b.spikes(47, 49, 5); b.fill(52, 48, 2, 2); b.spikes(54, 49, 5); b.bug(48, 47.2, 58, 0.3); b.crust(60, 50, 65); b.sour(76, 50, -1, 2.2); b.mints(42, 48.6, 4); b.mints(60, 48.6, 5);
  b.core(73, 50); b.clear(66, 42, 14, 4); b.ledge(66, 46, 4); b.ledge(74, 46, 6); b.coin(78, 43.4); b.toffee(66, 50, 5);
  b.insertX(87, 5); door(b, 88, 41, 4); wide(b, 74, 15, 18, true); under(b, 60, 50, 46); wide(b, 43, 15, 11, true);
  return b.build({ id: 'decay', name: 'Dark Decay', tooth: 'Upper second molar', theme: 'molar', blurb: 'The darkest tooth in the mouth. Stay close to the light.', par: 190, spot: 0, mood: 'night', tune: 'night', dark: true });
}

// King Tartar: one last dive through everything you have learned, then the king himself.
export function king() {
  const b = new LevelBuilder(150, 62); b.fill(0, 0, 150, 62); b.clear(2, 0, 148, Y); const g = b.path(0, Y); g.flat(14).up(2).flat(4).down(2).flat(8); b.fill(0, 0, 2, 62); b.fill(148, 0, 2, 62);
  b.startAt(5, Y); b.hint(3, 11, 12, 'kingroad'); b.mints(12, 15, 5, 1.6, -0.2); b.gunk(27, 17, 31); b.fill(38, 0, 110, 17);          // the surface ends in a wall of tartar
  b.clear(33, 17, 4, 9); b.tartar(33, 17, 4, 1); rungs(b, 33, 26, 19); b.clear(33, 22, 30, 7); b.checkpoint(38, 29); b.fill(33, 26, 4, 3); b.mints(40, 27.6, 5);
  b.toffee(42, 29, 6); b.crust(43, 29, 50); b.clear(52, 29, 6, 3); b.spikes(52, 31, 6); b.mints(52, 26.6, 5); b.sour(61, 29, -1, 2.4); b.coin(55, 23); b.bubble(55, 26);
  // Fountain hall
  b.clear(60, 24, 3, 16); b.clear(60, 34, 34, 8); b.ledge(60, 29, 3); b.ledge(60, 32, 2); b.ledge(61, 35, 2); b.ledge(60, 38, 2); b.checkpoint(64, 42); b.acid(68, 42, 18, 2); b.fountain(69, 42, 3, 6, 2.8, 0.6); b.fountain(75, 42, 3, 6, 2.8, 0.6, 0.35); b.fountain(81, 42, 3, 6, 2.8, 0.6, 0.7); b.mints(70.5, 36.6, 3, 6, 0); b.ledge(72, 38, 3); b.ledge(78, 38, 3); b.gunk(87, 42, 91); b.coin(76.5, 35); b.heart(92, 41);
  // Frost slope down to the court
  b.clear(93, 34, 16, 18); const s = b.path(92, 42); s.flat(2).down(4).flat(4); b.ice(92, 42, 4); b.ice(96, 44, 4); b.ice(100, 46, 6); b.mints(95, 41.6, 7, 1, 0.5); b.rope(110.5, 38.6, 5.4, 0.9, 2.6); b.clear(106, 38, 12, 20); b.acid(106, 55, 11, 3); b.bug(108, 43, 112, 0.6); b.ledge(106, 52, 1); b.bubble(112, 49);
  // The court
  b.clear(117, 30, 29, 18); b.checkpoint(119, 48); b.hint(116, 38, 30, 'king'); b.coin(144.6, 38.4); b.ledge(143, 40, 3); b.brush(144, 48, 1, 1300); b.brush(145, 48, 1, 1300);
  b.fill(117, 48, 31, 14); b.bossAt('king', 121, 142, 48, 3); b.goalAt(119, 48);
  wide(b, 92, 42, 18, true); wide(b, 66, 42, 11, true); b.insertX(40, 6); door(b, 41, 29, 7); under(b, 39, 29, 22);
  return b.build({ id: 'king', name: 'King Tartar', tooth: 'Upper second molar', theme: 'molar', blurb: 'The source of all the plaque. Finish this.', par: 120, spot: 9, mood: 'ember', tune: 'rush' });
}
