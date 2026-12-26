import { LevelBuilder } from '../level';
import { vault } from './gates';

// Molar: explore the chewing surface, drop into three cavities and fill each one.
// Filling all three opens the crown in the middle.
export function molar() {
  const b = new LevelBuilder(124, 62);
  const g = b.path(0, 17);
  b.fill(0, 0, 2, 17); b.fill(122, 0, 2, 62);

  // Chewing surface: four cusps with a deep groove in the centre.
  g.flat(14).up(2).flat(5).down(2).flat(9);          // x 36, y 17
  g.up(3).flat(5).down(3).flat(10);                  // x 63, y 17   crown groove 53..63
  g.up(3).flat(5).down(3).flat(9);                   // x 89, y 17
  g.up(2).flat(5).down(2).flat(17);                  // past the edge
  b.startAt(55, 17); b.goalAt(60, 17); b.life(57, 10.8);
  b.hint(52, 11, 10, 'cavities');
  b.gunk(29, 17, 34); b.bug(20, 12, 24); b.mints(18, 14, 5); b.mints(43, 13, 4);
  b.gunk(81, 17, 87); b.bug(95, 12, 99); b.mints(70, 13, 4); b.mints(94, 14, 4);
  b.sour(108, 17, -1);

  // --- West cavity: tartar plugs that only a splat will clear.
  b.clear(5, 17, 6, 4); b.tartar(5, 17, 6, 1);
  b.hint(3, 12, 10, 'tartar');
  b.clear(4, 21, 24, 7);
  b.ledge(4, 26, 3); b.ledge(7, 24, 3); b.ledge(4, 21, 3); b.gunk(10, 28, 18);
  b.fill(20, 25, 3, 3); b.spikes(23, 27, 3);
  b.fill(26, 25, 2, 3);
  b.mints(11, 27, 5); b.mints(23.5, 23.6, 2);
  b.clear(28, 21, 8, 5); b.clear(30, 26, 5, 3); b.tartar(30, 26, 5, 1);
  b.clear(16, 29, 20, 8); b.crust(19, 37, 27);
  b.clear(4, 31, 12, 12); b.fill(12, 37, 4, 6); b.fill(8, 40, 4, 3);
  b.core(6, 43); b.checkpoint(33, 37);
  b.mints(9, 39, 3); b.coin(5, 33); b.ledge(4, 34, 3);
  // Way back up.
  b.clear(2, 40, 2, 3); b.ledge(32, 28, 3);
  b.brush(9, 40, 2, 1500); b.ledge(16, 32, 4); b.ledge(22, 34, 4); b.ledge(28, 31, 4);

  // --- East cavity: a chimney and sour pops.
  b.clear(113, 17, 5, 6); b.clear(106, 23, 14, 7);
  b.ledge(110, 27, 3); b.ledge(113, 24, 2); b.ledge(116, 20, 2); b.gunk(108, 30, 117); b.checkpoint(118, 30);
  b.clear(98, 26, 8, 4); b.sour(99.2, 30, 1, 2);
  b.clear(94, 26, 4, 22); b.spikes(94, 47, 1);
  b.ledge(94, 34, 2); b.ledge(96, 39, 2); b.ledge(94, 43, 2);
  b.mints(96, 32, 6, 0, 2);
  b.clear(95, 42, 24, 6); b.fill(102, 46, 2, 2); b.gunk(105, 48, 111); b.sour(116.6, 48, -1, 2);
  b.core(113.5, 48); b.mints(105, 46.6, 5);
  b.clear(114, 34, 5, 9); b.coin(117, 35.5); b.ledge(114, 39, 2); b.ledge(117, 36.5, 2);
  b.clear(114, 30, 3, 4); b.ledge(114, 30, 3); b.ledge(116, 34, 3); b.ledge(114, 42, 2);

  // --- Deep cavity: a soda pool under the centre.
  b.clear(78, 17, 3, 9); 
  b.clear(66, 26, 22, 6); b.ledge(75, 29, 3); b.ledge(81, 29, 3); b.crust(80, 32, 86); b.checkpoint(78, 32);
  b.clear(62, 30, 6, 6); b.clear(40, 33, 26, 12);
  b.acid(44, 43, 18, 2); b.fill(62, 36, 6, 9);
  b.fill(40, 38, 4, 7);
  b.mover(57, 37, 51, 37, 3, 4.2); b.rope(48.5, 32.9, 5, 0.8, 2.7);
  b.mints(52, 35.4, 6); b.heart(63.5, 35);
  b.clear(38, 31, 5, 7); b.core(41, 38);
  b.bug(45, 35.4, 47);
  b.coin(53, 41.2); b.bubble(53, 40.8); b.bubble(56, 40.2);
  vault(b, 102, 17);
  return b.build({ id: 'molar', name: 'Cavity Caverns', tooth: 'First molar', theme: 'molar', blurb: 'Explore the caves and fill three cavities.', par: 210, spot: 18 });
}
