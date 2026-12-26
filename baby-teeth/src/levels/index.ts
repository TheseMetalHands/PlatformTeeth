// All 20 levels in the order we suggest playing them. Every tooth is open from the start.
import type { Level } from '../level';
import { incisor } from './incisor';
import { canine } from './canine';
import { molar } from './molar';
import { floss, frost, gobstopper, night, toffee, wobbly, yawn } from './incisors';
import { geyser, queen, swing } from './canines';
import { bounce, chambers, decay, king, lines, mines, works } from './molars';

const all = [incisor, canine, molar, floss, toffee, bounce, gobstopper, geyser, works, frost, mines, yawn, swing, chambers, wobbly, night, lines, queen, decay, king];
/** Each tooth runs a little hotter than the last: quicker patrols and rolls, faster soda, tougher bosses. */
function heated(L: Level, heat: number): Level {
  const quick = 1 - heat * 0.24; L.heat = heat; for (const e of L.enemies) e.period *= quick; for (const m of L.movers) m.period *= 1 - heat * 0.14;
  if (L.soda) L.soda.speed *= 1 + heat * 0.2; if (L.chase) L.chase.speed *= 1.04; if (L.boss) L.boss.hp = 3 + Math.round(heat * 2 - 0.3); return L;
}
export const levels = all.map((make, n) => () => heated(make(), n / (all.length - 1)));
