// The other three canines: tall climbs to the tip.
import { LevelBuilder } from '../level';
import { room, vault } from './gates';
import { DOUBLE, GLIDE, SHOOT, WAVE } from '../sim';

/** A hollow fang that narrows towards the tip, with ground at the bottom. */
function fang(h: number, floor: number) {
  const b = new LevelBuilder(32, h);
  for (let y = 0; y < h; y++) { const n = 2 + Math.floor(Math.max(0, 60 - y) / 12); b.fill(0, y, n, 1); b.fill(32 - n, y, n, 1); }
  b.fill(0, floor, 32, h - floor); b.startAt(6, floor); return b;
}
type Stops = [number, number][];

// Fizz Geyser: fountains of mouthwash throw you up the tooth.
export function geyser() {
  const b = fang(112, 106);
  b.hint(3, 101, 10, 'fountain'); b.mints(8, 105, 3);
  b.fountain(12, 106, 3, 11); b.mints(13.5, 103, 5, 0, -2); b.fill(17, 96, 7, 1); b.gunk(18, 96, 22.6);
  b.ledge(24, 96, 4); b.fountain(25, 96, 3, 11, 3, 0.62); b.mints(26.5, 93, 4, 0, -2.2);
  b.fill(17, 86, 6, 1); b.checkpoint(20, 86); b.hint(15, 81, 9, 'pulse');
  b.ledge(9, 86, 4); b.fountain(9.5, 86, 3, 14, 3.4, 0.7); b.bug(6, 79, 13); b.mints(11, 83, 5, 0, -2.4);
  b.ledge(3, 79, 3); b.coin(4.5, 77.6); b.fill(14, 73, 6, 1); b.crust(14.6, 73, 19);
  b.ledge(22, 73, 3); b.fountain(22, 73, 3, 8, 3, 0.6, 0.3); b.fill(26, 66, 4, 1); b.checkpoint(28, 66); b.mints(23.5, 70, 3, 0, -2);
  b.fountain(19, 65, 3, 7, 2.8, 0.6); b.fountain(12, 60, 3, 8, 2.8, 0.6, 0.55); b.mints(20.5, 61, 2, 0, -2); b.mints(13.5, 57, 2, 0, -2); b.ledge(16, 63, 2);
  b.fill(4, 54, 6, 1); b.checkpoint(6, 54); b.sour(8, 54, 1, 2.6); b.coin(27, 57); b.bubble(24, 60);
  b.ledge(12, 54, 3); b.fountain(12, 54, 3, 15, 3.4, 0.66); b.bug(9, 47, 16); b.bug(16, 43, 9); b.mints(13.5, 51, 5, 0, -2.4);
  b.fill(17, 41, 6, 1); b.gunk(17.6, 41, 22.4); b.checkpoint(21, 41);
  b.ledge(24, 38, 3); b.mover(20.5, 36, 12.5, 31, 3, 4); b.heart(26, 36.6);
  b.fill(6, 29, 5, 1); b.crust(6.6, 29, 10); b.ledge(12, 28, 3); b.fountain(12, 28, 3, 12, 3, 0.62); b.mints(13.5, 25, 4, 0, -2.4); b.coin(8, 20); b.ledge(6, 21, 3);
  b.fill(17, 18, 5, 1); b.checkpoint(20, 18); b.bubble(15, 16.4); b.ledge(16, 13, 3); b.fill(11, 10, 4, 1); b.ledge(15, 10, 3); b.goalAt(13, 10);
  const route: Stops = [[19, 96], [26, 96], [20, 86], [11, 86], [16, 73], [28, 66], [6, 54], [13.5, 54], [20, 41], [25, 38], [8, 29], [13.5, 28], [19, 18]];
  vault(b, 20, 106); room(b, 38, DOUBLE, true); room(b, 14, SHOOT);
  return b.build({ id: 'geyser', name: 'Fizz Geyser', tooth: 'Lower canine', theme: 'canine', blurb: 'Ride the fountains of fizzy mouthwash.', par: 80, spot: 17, mood: 'mint', route });
}

// Swing Spire: floss loops all the way up, with a breeze between them.
export function swing() {
  const b = fang(118, 112);
  b.hint(3, 107, 9, 'swing'); b.fill(9, 110, 4, 2);
  b.rope(17, 100.5, 6, 0.9, 2.7); b.swing(); b.fill(23, 104, 6, 1); b.gunk(23.6, 104, 28);
  b.rope(17, 94, 6, 0.9, 2.7, 0.5); b.swing(); b.fill(4, 98, 7, 1); b.checkpoint(6, 98); b.bug(9, 94, 14);
  b.ledge(3, 95, 2); b.fill(13, 85, 2, 11); b.fill(9, 82, 2, 12); b.clear(9, 92, 2, 2); b.mints(12, 95, 5, 0, -2);   // sticky chimney
  b.ledge(11, 96, 2); b.fill(15, 85, 5, 1); b.coin(6, 84); b.ledge(5, 86, 3); b.ledge(3, 90, 3); b.checkpoint(18, 85);
  b.wind(13, 66, 17, 18, 260, 4, 0.5); b.rope(24, 74, 6, 0.9, 2.8); b.swing(); b.fill(26, 78, 4, 1); b.sour(28.6, 78, -1, 2.6);
  b.rope(19, 68.5, 5.6, 0.95, 2.6, 0.3); b.swing(); b.fill(8, 72, 5, 1); b.checkpoint(10, 72); b.crust(8.6, 72, 12);
  b.ledge(3, 69, 3); b.bubble(8, 67); b.bubble(12, 65); b.mints(8, 65, 2, 4, -2);
  b.rope(18.5, 56, 6, 0.95, 2.7); b.swing(); b.bug(23, 58, 27); b.fill(23, 59, 5, 1); b.checkpoint(25, 59); b.heart(27, 58);
  b.rope(16, 49, 6, 1, 2.6, 0.5); b.ledge(20, 56, 3); b.swing(); b.fill(5, 52, 4, 1); b.gunk(5.6, 52, 8.4); b.coin(4.6, 46); b.ledge(4, 48, 2);
  b.wind(4, 32, 24, 18, -240, 4.4, 0.45); b.ledge(9, 49, 3); b.crumble(13, 46.5, 2); b.crumble(17, 44, 2); b.crumble(21, 41.5, 2); b.mints(14, 45.4, 3, 4, -2.5);
  b.fill(23, 39, 4, 1); b.checkpoint(25, 39); b.rope(17, 30, 5.6, 1, 2.6); b.swing(); b.fill(6, 33, 5, 1); b.crust(6.6, 33, 10);
  b.brush(6, 33, 2, 1200); b.ledge(9, 27, 3); b.bug(12, 24, 18); b.rope(17, 19, 5.4, 1, 2.5); b.swing(); b.fill(21, 22, 4, 1); b.checkpoint(23, 22);
  b.coin(24.4, 15.6); b.bubble(23.4, 18); b.ledge(17, 19.5, 2); b.ledge(17, 19, 3); b.bubble(14.6, 16.6); b.ledge(16, 13, 3); b.fill(11, 10, 4, 1); b.ledge(15, 10, 3); b.goalAt(13, 10);
  const route: Stops = [[11, 110], [26, 104], [7, 98], [12, 96], [17, 85], [28, 78], [10, 72], [25, 59], [21, 56], [7, 52], [10, 49], [25, 39], [8, 33], [10, 27], [23, 22], [18, 19]];
  vault(b, 24, 112); room(b, 64, GLIDE); room(b, 28, SHOOT); room(b, 14, DOUBLE, true);
  return b.build({ id: 'swing', name: 'Swing Spire', tooth: 'Upper canine', theme: 'canine', blurb: 'A tower of floss loops and a sideways breeze.', par: 100, spot: 2, mood: 'peach', route });
}

// The Sugar Queen: a short climb to her sweet shop at the top.
export function queen() {
  const b = fang(78, 72);
  b.hint(3, 67, 10, 'queenclimb'); b.fill(12, 70, 4, 2); b.toffee(17, 72, 6); b.gunk(24, 72, 29);
  b.fill(19, 67, 5, 1); b.bug(13, 65, 18); b.mints(20, 66, 4); b.fill(9, 64, 6, 1); b.toffee(9, 64, 6); b.mints(10, 62.6, 4);
  b.bubble(6, 63.6); b.ledge(3, 60, 3); b.coin(27, 62); b.ledge(26, 63.4, 3); b.ledge(26, 64, 3); b.crumble(8, 57.5, 2); b.crumble(12, 55, 2); b.mints(9, 56.4, 2, 4, -2.5);
  b.fill(16, 53, 7, 1); b.checkpoint(18, 53); b.crust(18, 53, 22.4); b.ledge(24, 53, 3); b.fountain(24, 53, 3, 9, 3, 0.65); b.mints(25.5, 50, 3, 0, -2.4); b.heart(27, 45);
  b.fill(17, 44, 5, 1); b.bug(9, 41, 15); b.sour(18, 44, -1, 2.4); b.bubble(14.6, 42.6); b.bubble(11, 40.6); b.mints(14.6, 40.6, 2, -3.6, -2);
  b.fill(5, 37, 4, 1); b.checkpoint(7, 37); b.coin(5.4, 31); b.bubble(9.6, 34); b.brush(5, 37, 1, 900);
  b.rope(15, 27, 5.6, 0.95, 2.6); b.swing(); b.fill(20, 31, 5, 1); b.gunk(20.6, 31, 24.4); b.ledge(16, 28.6, 2); b.ledge(16, 28, 3); b.ledge(20, 25, 3);
  // Her shop floor, with a way in through the sticks on the right
  b.fill(4, 22, 24, 2); b.clear(20, 22, 4, 2); b.ledge(20, 22, 4); b.checkpoint(24.6, 22); b.hint(5, 12, 22, 'queen');
  for (let y = 11; y < 22; y++) b.clear(6, y, 20, 1); b.coin(8, 15.6); b.mints(9, 20.6, 3); b.mints(13, 20.6, 3);
  b.fill(5, 18, 2, 4); b.bossAt('queen', 7.4, 25.6, 22, 3); b.goalAt(6.2, 18);
  const route: Stops = [[14, 70], [21, 67], [12, 64], [18, 53], [19, 44], [7, 37], [22, 31], [17, 28], [21, 25], [24, 22]];
  room(b, 61, GLIDE); room(b, 56, DOUBLE); room(b, 42, SHOOT, true); room(b, 34, WAVE);
  return b.build({ id: 'queen', name: 'The Sugar Queen', tooth: 'Upper canine', theme: 'canine', blurb: 'She rules the sweet shop at the top of the fang.', par: 110, spot: 7, mood: 'candy', route });
}
