// The other seven incisors: fast left-to-right runs, each built around one idea.
import { LevelBuilder } from '../level';
import { across, cocoon, gummed, rolls, under, vault, wide } from './gates';

const open = (w: number, h = 21, y = 12) => { const b = new LevelBuilder(w, h), g = b.path(0, y); b.fill(0, 0, 2, y); b.startAt(5, y); return { b, g }; };
/** A boss arena at the end of a level: a low wall on each side, and the golden brush beyond. */
const arena = (b: LevelBuilder, g: ReturnType<LevelBuilder['path']>, kind: Parameters<LevelBuilder['bossAt']>[0]) => {
  b.checkpoint(g.x - 1.6, g.y); g.step(-2).flat(2).step(2); const x = g.x, y = g.y; g.flat(20); b.bossAt(kind, x, x + 20, y, 3); b.hint(x, y - 9, 20, kind); g.step(-3).flat(2).step(3).flat(9); b.goalAt(g.x - 4, y);
};
/** A floss line with mints hanging under it. */
const line = (b: LevelBuilder, x: number, y: number, dx: number, dy: number, n = 5) => { b.zip(x, y, x + dx, y + dy); for (let i = 0; i < n; i++) { const k = (i + 1) / (n + 1); b.mint(x + dx * k, y + dy * k + 1.1); } };

// Floss Flyer: long chains of floss, hopping from one line to the next.
export function floss() {
  const { b, g } = open(210, 22);
  g.flat(12).up(1).flat(4);                       // x 18, y 11
  b.hint(8, 6, 11, 'chain'); b.mints(8, 11, 4);
  line(b, 17, 7.8, 16, 2.6);
  g.gap(15).step(1).flat(9);                      // x 33..42, y 12
  b.gunk(34.5, 12, 38); b.checkpoint(36, 12); b.brush(39, 12, 2);
  line(b, 40.5, 4.8, 13, 1.4); line(b, 56, 7, 13, 2); b.coin(55, 3.4);
  g.gap(28).step(-1).flat(8);                     // x 70..78, y 11
  b.crust(71, 11, 75); b.mints(72, 9.5, 3);
  line(b, 77, 7.7, 20, 2, 6); b.ledge(84, 14, 3); b.sour(85.5, 14, -1, 2.4); b.bubble(91, 11.8); b.coin(88, 13);
  g.gap(20).step(1).flat(3).up(2).flat(4);        // x 98..109, y 10
  b.checkpoint(106, 10); b.bug(103, 6.4, 107);
  b.rope(114, 2.4, 6, 0.85, 2.8); b.swing();
  g.gap(10).flat(5);                              // x 119..124, y 10
  line(b, 123, 6.7, 14, -2.2); line(b, 139.5, 5.6, 15, 3.4); b.bug(138, 1.6, 138, 0.6); b.heart(138.2, 8.5); b.ledge(136, 11, 3); b.brush(139.6, 11, 2, 900);
  g.gap(32).step(1).flat(9);                      // x 156..165, y 11
  b.checkpoint(158, 11); b.gunk(159, 11, 163);
  g.step(-3).flat(3);                             // x 165..168, y 8
  line(b, 167, 4.7, 10, 0.8, 4); line(b, 179.5, 6.4, 9, 0.8, 3); line(b, 191, 8, 8, 1, 3); b.coin(190, 4.4); b.ledge(187, 13, 3); b.brush(190.6, 13, 2, 1050);
  g.gap(32).step(4).flat(12);                     // x 200..212, y 12
  b.goalAt(207, 12);
  b.checkpoint(201.2, 12); rolls(b, 203, 12); wide(b, 121, 10); wide(b, 107, 10); across(b, 12);
  return b.build({ id: 'floss', name: 'Floss Flyer', tooth: 'Lower central incisor', theme: 'incisor', blurb: 'Swoop from line to line across the gaps.', par: 60, spot: 15, mood: 'mint', tune: 'rush' });
}

// Toffee Trouble: sticky patches that slow you down until you splat them off.
export function toffee() {
  const { b, g } = open(222);
  g.flat(12); b.hint(9, 7, 12, 'toffee');
  g.toffee(6).flat(3); b.mints(13, 10.6, 5);      // x 21
  g.step(-3).flat(7); b.gunk(22.5, 9, 27);        // x 28, y 9 : too high from the toffee
  g.gap(4).step(1).flat(3).toffee(5).flat(1);     // x 41, y 10
  b.arc(28, 8, 4, 1.6); b.bug(36, 7, 39);
  g.gap(5).flat(6); b.mints(41.5, 8.6, 4); b.checkpoint(48, 10);   // x 52
  g.up(1).toffee(7).flat(2);                      // x 63, y 9
  b.crust(55, 9, 60); b.coin(58, 4.4); b.bubble(55, 6.6);
  b.crumble(64, 9, 2); b.crumble(67, 9, 2); b.crumble(70, 8, 2); b.mints(64.5, 7.8, 5, 1.7, -0.1);
  g.gap(10).flat(4).toffee(4).step(-4).flat(6);   // x 73..81 y 9, then y 5 to x 87
  b.hint(75, 2.5, 8, 'toffeewall'); b.checkpoint(74.6, 9); b.mints(82, 4, 4);
  g.gap(3).step(5).flat(2).toffee(7).flat(2);     // x 90..101, y 10
  b.sour(100, 10, -1, 2.4); b.gunk(93, 10, 97);
  b.rope(106, 1.8, 6, 0.85, 2.8); b.swing();
  g.gap(10).flat(4).down(1).toffee(6).up(1).flat(2);   // x 111..127, y 10
  b.bug(117, 6.8, 122); b.heart(120, 9.4); b.coin(124, 5.6); b.checkpoint(113, 10);
  b.mover(128, 10, 134, 7, 3, 4.2); b.mints(129, 7.6, 5, 1.6, -0.5);
  g.gap(11).step(-3).toffee(5).flat(2);           // x 138..145, y 7
  g.gap(6).step(2).flat(3); b.mints(145.8, 6, 5);        // x 151..154, y 9
  g.toffee(7).step(-2).toffee(5).step(-2).flat(5);    // x 171, y 5
  b.gunk(155, 9, 160); b.gunk(162, 7, 165); b.checkpoint(168, 5); b.coin(163.5, 3.2);
  g.gap(6).step(6).flat(2).toffee(4).flat(4);
  b.crust(178, 11, 184); b.life(24, 2.9); arena(b, g, 'bull');
  cocoon(b, 48, 5); wide(b, 169, 5); wide(b, 152, 9); rolls(b, 114, 10);
  return b.build({ id: 'toffee', name: 'Toffee Trouble', tooth: 'Lower central incisor', theme: 'incisor', blurb: 'Sticky toffee, and a very cross bull at the end of it.', par: 105, spot: 13, mood: 'candy' });
}

// Gobstopper Run: a giant sweet rolls after you and doesn't stop.
export function gobstopper() {
  const { b, g } = open(232);
  g.flat(12).up(1).flat(6); b.mints(9, 11, 6); b.hint(10, 6, 14, 'chase');  // x 20, y 11
  g.flat(6).gap(3).flat(6); b.arc(25.7, 10, 4, 1.7);              // x 35
  b.gunk(30, 11, 34);
  g.down(1).flat(4).step(-2).flat(4); b.mints(36, 10.6, 5);   // x 45, y 10
  g.gap(4).flat(5).up(1).flat(3); b.arc(44.5, 9, 5, 1.7);        // x 59, y 9
  b.bug(52, 7.4, 56); b.crust(50, 10, 53);
  g.gap(6).step(1).flat(7); b.mints(59.5, 7.6, 5); b.checkpoint(67, 10);   // x 72, y 10
  b.crumble(73, 10, 2); b.crumble(76, 9, 2); b.crumble(79, 8, 2); b.mints(73.6, 8.6, 5, 1.6, -0.4); b.coin(77, 4.6);
  g.gap(10).step(-2).flat(5).down(2).flat(4);               // x 95, y 10
  b.gunk(91.5, 10, 94.5); b.sour(107, 9, -1, 2.2);
  line(b, 95.5, 6.8, 9, 1, 4); g.gap(8).step(-1).flat(7);       // x 103..110, y 9
  b.brush(107.5, 9, 2, 1050); g.step(-4).flat(6); b.mints(108.4, 6.5, 3, 0, -1.3);    // y 5 to x 116
  g.down(3).flat(5); b.checkpoint(124, 8); b.mints(117, 5, 5, 1.2, 0.5);        // x 127, y 8
  g.gap(4).step(1).flat(4).gap(4).step(1).flat(4).gap(5).step(-1).flat(4);     // x 152, y 9
  b.arc(126.6, 7, 4.8, 1.6); b.arc(134.6, 8, 4.8, 1.6); b.arc(142.6, 8.6, 5.8, 1.7); b.bug(145.5, 7, 145.5, 0.7); b.coin(137.6, 5.2);
  b.rope(157.5, 1.2, 6, 0.85, 2.6); b.swing();
  g.gap(10).flat(4).up(1).flat(4); b.checkpoint(164.5, 9); b.gunk(168, 8, 171.5);   // x 162..172, y 8
  g.gap(7).step(1).flat(5).up(2).flat(3); b.mints(172.6, 6.8, 6);  // x 191, y 7
  g.gap(3).step(2).flat(8);                       // x 194..202, y 9
  b.gobstopper(20, -4, 199, 238);
  g.gap(5).step(1).flat(5).step(-3).flat(4); b.crust(208, 10, 211); b.arc(201.6, 8, 5.6, 1.7); b.heart(214, 6);     // x 216, y 7
  g.step(3).flat(16); b.coin(210, 5); b.life(205, 3.8); b.goalAt(226, 10);
  b.checkpoint(217.2, 10); gummed(b, 222, 10, 6); wide(b, 218, 10); gummed(b, 16, 11); across(b, 12);
  return b.build({ id: 'gobstopper', name: 'Gobstopper Run', tooth: 'Lower lateral incisor', theme: 'incisor', blurb: 'It is huge, it is rolling, and it is right behind you.', par: 60, spot: 16, mood: 'ember', tune: 'rush' });
}

// Ice Lolly Slide: slippery frost and big downhill launches.
export function frost() {
  const { b, g } = open(244, 30, 9);
  g.flat(8); b.hint(5, 4, 14, 'frost'); let x = g.x;
  g.flat(6).down(2).flat(6); b.ice(x, 9, g.x - x); b.mints(10, 8, 12, 1, 0.17);    // x 24, y 11
  g.up(1).flat(4); b.gunk(26.4, 10, 29.5);                      // x 30, y 10
  g.gap(4).step(1); x = g.x; g.flat(2).down(4).flat(3); b.ice(x, g.y - 4, g.x - x); b.arc(29.6, 9, 4.8, 1.6);   // x 34..47, y 15
  b.mints(37, 10.6, 8, 1, 0.5);
  g.gap(8).step(1).flat(7); b.arc(46.5, 13.6, 9, 2.6, 7); b.checkpoint(57, 16); // x 55..62, y 16
  g.step(-3).flat(2).step(-3).flat(6); b.bug(65, 8, 69); b.coin(63, 9.4);     // x 70, y 10
  x = g.x; g.down(2).up(2).down(2).up(2); b.ice(x, 10, g.x - x); b.mints(71, 9.6, 4, 1, 0.5); b.mints(79, 9.6, 4, 1, 0.5); // x 86, y 10
  b.bug(72.6, 10.2, 75.4, 0.4); b.bug(80.6, 10.2, 83.4, 0.4); g.flat(3);
  b.crumble(90, 10, 2); b.crumble(93, 11, 2); b.crumble(96, 12, 2); b.mints(90.6, 9, 5, 1.6, 0.4);
  g.gap(10).step(3).flat(7); b.checkpoint(101, 13); b.sour(105, 13, -1, 2.2);       // x 99..106, y 13
  b.brush(103, 13, 2, 1350); g.step(-7).flat(5); b.mints(103.9, 9, 4, 0, -1.4);         // y 6 to x 111
  x = g.x; g.flat(2).down(6).flat(5); b.ice(x, 6, 2); b.ice(x + 2, 7, 4); b.ice(x + 6, 9, 4); b.ice(x + 10, 11, 9); b.mints(113, 5.6, 11, 1, 0.5);    // x 130, y 12
  g.gap(9).step(2).flat(6); b.arc(129, 10.6, 10, 2.6, 7); b.coin(134, 6.6); b.bubble(131.5, 9.6);          // x 139..145, y 14
  b.checkpoint(141, 14); b.gunk(142, 14, 144.6);
  x = g.x; g.step(-2).flat(7).gap(3).flat(6).gap(4).step(-1).flat(6); for (const i of [x, x + 10]) b.ice(i, 12, 7); b.ice(x + 20, 11, 6);  // x 171, y 11
  b.bug(150, 9.8, 155); b.bug(160, 9, 165); b.mints(147, 10.6, 4); b.mints(157, 10.6, 3); b.mints(167, 9.6, 3); b.heart(163, 7.4);
  b.rope(176.5, 3, 6, 0.85, 2.8); b.swing();
  g.gap(11).flat(4); b.checkpoint(184, 11); x = g.x; g.down(5).flat(3); b.ice(x, 11, 4); b.ice(x + 4, 13, 4); b.ice(x + 8, 15, 5); b.mints(187, 11, 9, 1, 0.5); // x 199, y 16
  g.gap(8).step(-1).flat(4); b.arc(198, 14.4, 10, 2.6, 7); b.coin(203, 18.6); b.ledge(202, 20, 3); b.bubble(205.6, 18.4); b.life(58, 9.8); b.ice(219, 15, 8); arena(b, g, 'chill');
  wide(b, 183, 11, 11, true); gummed(b, 140, 14, 6); rolls(b, 102, 13, 'biscuit'); across(b, 9);
  return b.build({ id: 'frost', name: 'Ice Lolly Slide', tooth: 'Upper lateral incisor', theme: 'incisor', blurb: 'Slippery frost, enormous jumps and a lolly with a grudge.', par: 90, spot: 3, mood: 'frost' });
}

// The Big Yawn: breath blows both ways. Wait for it, or ride it.
export function yawn() {
  const { b, g } = open(200, 22);
  g.flat(10).up(1).flat(4); b.hint(8, 6, 12, 'yawn'); b.mints(8, 11, 5);           // x 16, y 11
  b.wind(15, 2, 13, 14, 330, 3.6, 0.55); g.gap(9).flat(7); b.mints(16.6, 9.6, 8);        // x 25..32 : a yawn helps
  b.gunk(27, 11, 31); g.step(-2).flat(3);                      // x 35, y 9
  b.hint(33, 4, 9, 'headwind'); b.wind(34, 0, 13, 16, -300, 4, 0.5); g.gap(6).flat(3).gap(5).flat(5); b.checkpoint(51, 9);     // x 41..44, 49..54
  b.mints(35.6, 7.6, 5); b.mints(44.5, 7.6, 4); b.coin(42.5, 4.6);
  g.up(1).flat(5); b.crust(56.4, 8, 60.4);                         // x 61, y 8
  b.wind(60, 0, 24, 16, 300, 4.4, 0.6, 0.2); b.crumble(65, 9, 2); b.crumble(73, 10, 2); b.mints(62, 7, 4); b.mints(68, 7.8, 4); b.mints(76, 8.6, 4);
  g.gap(20).step(3).flat(8); b.checkpoint(83, 11); b.sour(88, 11, -1, 2.4);            // x 81..89, y 11
  // Shelter behind walls while it blows
  b.wind(89, 0, 27, 20, -420, 4, 0.5); b.hint(88, 5, 8, 'shelter');
  g.step(-2).flat(1).step(2).flat(7).step(-2).flat(1).step(2).flat(7).step(-2).flat(1).step(2).flat(4);  // x 110, y 11
  b.gunk(91, 11, 96); b.bug(99, 7.6, 104); b.mints(91, 10, 5); b.mints(99, 10, 5); b.coin(97.5, 5.4); b.bubble(95, 7.4);
  g.gap(5).flat(6); b.checkpoint(117, 11); b.mints(110.6, 9.4, 4);           // x 115..121
  // Upward gusts between floss
  b.fountain(123, 13, 3, 9, 3.2, 0.7); b.mints(124.5, 11, 4, 0, -2); line(b, 127, 4.6, 14, 2.6); b.bug(142, 4.4, 142, 1);
  g.gap(22).step(-1).flat(7); b.gunk(144.6, 10, 149); b.heart(148, 9);                // x 143..150, y 10
  b.wind(149, 0, 25, 18, 360, 4, 0.55, 0.4); b.mover(153, 10, 158, 8, 3, 4.6); b.mover(166, 7, 161, 10, 3, 4.6); b.mints(153, 7.6, 6, 2.4, -0.2);
  g.gap(22).flat(6); b.checkpoint(174, 10); b.coin(163, 4);               // x 172..178, y 10
  b.wind(178, 0, 9, 18, -340, 3.6, 0.5); g.gap(6).step(1).flat(16); b.arc(177, 9, 7, 2, 6); b.bug(188, 8.6, 191); b.life(86, 4.8); b.goalAt(195, 11);
  b.checkpoint(186.6, 11); vault(b, 7, 12); gummed(b, 192, 11, 7); wide(b, 175, 10, 18, true); rolls(b, 118, 11, 'moving');
  return b.build({ id: 'yawn', name: 'The Big Yawn', tooth: 'Upper central incisor', theme: 'incisor', blurb: 'Time your jumps with every sleepy breath.', par: 75, spot: 4, mood: 'violet' });
}

// Wobbly Tooth: hardly anything under your feet keeps still.
export function wobbly() {
  const { b, g } = open(221, 24, 13);
  g.flat(12); b.hint(6, 8, 10, 'wobbly'); b.mints(7, 12, 5);                   // x 12
  b.mover(13, 13, 13, 9, 3, 3.6); b.mover(18, 9, 18, 13, 3, 3.6); b.mover(23, 13, 23, 9, 3, 3.6); b.mints(14.5, 8, 3, 5, 0);
  g.gap(15).step(-2).flat(7); b.gunk(28.4, 11, 33); b.checkpoint(29, 11);        // x 27..34, y 11
  b.crumble(35.5, 10, 2); b.crumble(39, 9, 2); b.crumble(42.5, 8, 2); b.crumble(46, 9, 2); b.crumble(49.5, 10, 2); b.mints(36.4, 8.8, 5, 3.5, 0); b.bug(43.5, 5.6, 47); b.coin(43.5, 3.4);
  g.gap(19).flat(5); b.crust(54.4, 11, 57);                   // x 53..58
  b.mover(59, 11, 66, 11, 3, 4.4); b.mover(76, 8, 69, 8, 3, 4.4); b.sour(81, 8, -1, 2.3); b.mints(60, 9.6, 5, 1.8, -0.2); b.mints(70, 6.6, 5);
  g.gap(21).step(-3).flat(7); b.checkpoint(83, 8);               // x 79..86, y 8
  b.rope(91, 0.6, 6, 0.9, 2.7); b.swing(3); b.rope(100, 1.2, 6, 0.9, 2.7, 0.5); b.swing(3); b.coin(95.5, 4.6);
  g.gap(19).step(2).flat(6); b.gunk(106, 10, 110);          // x 105..111, y 10
  b.bubble(113.5, 10); b.bubble(117.5, 9); b.bubble(121.5, 8); b.mints(113.5, 7.6, 3, 4, -1); b.bug(119.5, 5.4, 119.5, 1);
  g.gap(14).step(-2).flat(5); b.checkpoint(127, 8); b.heart(129, 7);           // x 125..130, y 8
  b.mover(131, 8, 131, 14, 3, 4); b.ledge(136, 14, 3); b.mover(141, 14, 141, 8, 3, 4); b.mints(137.5, 12.6, 1); b.coin(137.5, 17.6); b.bubble(135, 18.6); b.bubble(139.6, 17); b.mints(132.5, 9, 3, 0, 2);
  g.gap(16).flat(5); b.crust(147.4, 8, 150); b.checkpoint(147, 8);           // x 146..151, y 8
  b.crumble(152.5, 8, 2); b.mover(156, 9, 161, 6, 3, 4); b.crumble(165.5, 7, 2); b.mover(169, 8, 174, 10, 3, 4, 0.5); b.crumble(178.5, 10, 2); b.mints(153, 6.6, 9, 3, 0.3); b.bug(164, 3.8, 168);
  g.gap(31).step(3).flat(5); b.life(31, 4.8); arena(b, g, 'gobbler');
  under(b, 184, 11); gummed(b, 128, 8, 6); wide(b, 84, 8, 18, true); rolls(b, 9, 13);
  return b.build({ id: 'wobbly', name: 'Wobbly Tooth', tooth: 'Upper central incisor', theme: 'incisor', blurb: 'Nothing keeps still, and something at the end is hungry.', par: 110, spot: 5 });
}

// Lights Out: bedtime, and the plaque has come out to play.
export function night() {
  const { b, g } = open(204);
  g.flat(9).down(1).flat(5); b.hint(5, 7, 10, 'night'); b.mints(8, 10.8, 6); b.gunk(12, 13, 15);     // x 16, y 13
  g.step(-3).flat(4).step(-3).flat(5); b.bug(20, 4.4, 24); b.mints(17, 8.8, 3); b.mints(21, 5.8, 3);     // x 25, y 7
  g.gap(4).step(2).flat(4).down(1).flat(4); b.crust(35.4, 10, 38.4); b.arc(24.6, 6, 4.8, 1.6);        // x 39, y 10
  b.spikes(39, 11, 5); g.step(2).flat(5).step(-2).flat(6); b.mints(39.5, 8, 5); b.checkpoint(46, 10);   // pit of spikes, x 50, y 10
  b.sour(49, 10, -1, 2.6);
  line(b, 49, 6.8, 15, 3); b.coin(57, 5); b.bubble(53, 6.2);
  g.gap(15).step(2).flat(4).toffee(5).flat(2); b.gunk(69, 12, 74); b.gunk(70, 12, 74.6, 3.1);          // x 65..76, y 12
  g.step(-4).flat(2).step(-3).flat(5); b.brush(74, 12, 2, 1250); b.mints(75, 9, 4, 0, -1.6); b.bug(78, 2.6, 82);   // x 83, y 5
  g.gap(3).step(5).flat(6); b.checkpoint(88, 10);                          // x 86..92, y 10
  b.rope(97, 2, 6, 0.85, 2.8); b.swing(); b.bug(102.5, 6.6, 102.5, 1); b.coin(102.5, 3.6);
  g.gap(11).flat(4).up(1).flat(4); b.sour(110, 9, -1, 2.2);                       // x 103..113, y 9
  b.crumble(114, 9, 2); b.crumble(117.5, 8, 2); b.crumble(121, 9, 2); b.bug(116, 5, 121); b.mints(114.6, 7.8, 5, 1.8, 0);
  g.gap(11).flat(5); b.checkpoint(126, 9);               // x 124..129, y 9
  let x = g.x; g.down(3).flat(4).up(1).flat(4); b.ice(x, 9, 4); b.ice(x + 4, 11, 6); b.crust(136, 12, 138.6); b.bug(140, 8.4, 144); b.mints(130, 8.8, 6, 1, 0.5);   // x 145, y 11
  b.mover(146, 11, 152, 8, 3, 4); b.sour(158, 8, -1, 2); b.mints(147, 8.8, 5, 1.5, -0.4);
  g.gap(11).step(-3).flat(6); b.heart(157, 7);                      // x 156..162, y 8
  b.bubble(164.5, 8.4); b.bubble(168.5, 9.4); b.coin(166.5, 12.6); b.bubble(166.5, 14.4); b.mints(164.5, 6.4, 2, 4, 1);
  g.gap(10).step(2).flat(5); b.checkpoint(174, 10);     // x 172..177, y 10
  g.up(1).flat(4).gap(4).flat(3).gap(4).step(1).flat(14); b.gunk(180, 9, 182.6); b.bug(188, 6.4, 188, 0.8); b.arc(182.6, 8, 4.8, 1.6); b.arc(189.6, 8, 4.8, 1.6); b.life(48, 3.8); b.goalAt(200, 10);
  b.checkpoint(188.3, 9); under(b, 194, 10); wide(b, 175, 10, 18, true); rolls(b, 127, 9, 'moving'); gummed(b, 105, 10, 7); wide(b, 90, 10, 11, true);
  return b.build({ id: 'night', name: 'Lights Out', tooth: 'Upper lateral incisor', theme: 'incisor', blurb: 'A mouth at midnight. Squirt glows, so follow the shine.', par: 75, spot: 6, mood: 'night', tune: 'night', dark: true });
}
