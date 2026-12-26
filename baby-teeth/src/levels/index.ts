// All 20 levels in the order we suggest playing them. Every tooth is open from the start.
import { LEARNED } from '../moves';
import { DOUBLE, GLIDE, SHOOT, WAVE } from '../sim';
import { T, type Level } from '../level';
import { incisor } from './incisor';
import { canine } from './canine';
import { molar } from './molar';
import { floss, frost, gobstopper, night, toffee, wobbly, yawn } from './incisors';
import { geyser, queen, swing } from './canines';
import { bounce, chambers, decay, king, lines, mines, works } from './molars';

const all = [incisor, canine, molar, floss, toffee, bounce, gobstopper, geyser, works, frost, mines, yawn, swing, chambers, wobbly, night, lines, queen, decay, king];
/** Each tooth runs a little hotter than the last: quicker patrols and rolls, faster soda, tougher bosses, and bugs in pairs from level 12. */
function heated(L: Level, heat: number): Level {
  const quick = 1 - heat * 0.24; L.heat = heat; for (const e of L.enemies) e.period *= quick; for (const m of L.movers) m.period *= 1 - heat * 0.14;
  if (heat > 0.55) for (const e of L.enemies.filter(e => e.kind === 'bug' && Math.abs(e.x2 - e.x) > 3.5 * T)) L.enemies.push({ ...e, phase: (e.phase + 0.5) % 1 });
  if (L.soda) L.soda.speed *= 1 + heat * 0.2; if (L.chase) L.chase.speed *= 1.04; if (L.boss) L.boss.hp = 3 + Math.round(heat * 2 - 0.3); return L;
}
/** The first place that needs a new move says how it is done. */
const FIRST: Record<number, string> = { [DOUBLE]: 'high', [SHOOT]: 'gum', [GLIDE]: 'glide', [WAVE]: 'rock' };
function taught(L: Level, n: number): Level {
  const learned = LEARNED.find(([after]) => after === n - 1)?.[1], text = learned && FIRST[learned];
  if (text) for (const g of L.gates.filter(q => q.move === learned)) L.hints.unshift({ x: g.x1 - 6 * T, y: g.y1 - 6 * T, w: 9 * T, text });
  return L;
}
export const levels = all.map((make, n) => () => taught(heated(make(), n / (all.length - 1)), n));
