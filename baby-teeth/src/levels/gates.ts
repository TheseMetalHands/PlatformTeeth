// Obstacles that take one of the moves Squirt learns. Each makes room for itself in a finished level, so they are added
// from right to left (or bottom to top) and the coordinates of everything not yet reached stay as written.
import { LevelBuilder, SOLID, T } from '../level';
import { DOUBLE, GLIDE, SHOOT, WAVE } from '../sim';

const gate = (b: LevelBuilder, x1: number, y1: number, x2: number, y2: number, move: number) => { b.gates.push({ x1: x1 * T, y1: y1 * T, x2: x2 * T, y2: y2 * T, move }); b.extra += move === WAVE ? 9 : 6; };
/** A soda pool `w` wide let into the ground at row y. */
export function pool(b: LevelBuilder, x: number, y: number, w: number, deep = 3) { b.fill(x - 1, y, w + 2, deep + 2); b.clear(x, y, w, 1); b.acid(x, y + 1, w, deep); }

/** Too wide for one jump: 12 tiles needs a double. A bug or a sour shot can be added on top. */
export function wide(b: LevelBuilder, x: number, y: number, w = 11, sour = false) {
  b.insertX(x, w + 2); pool(b, x + 1, y, w); gate(b, x - 0.6, y, x + w + 2.6, y, w > 16 ? GLIDE : DOUBLE); if (sour) b.sour(x + w + 1.5, y, -1, 2.2);
  if (w > 17) b.mints(x + w * 0.38, y - 4.2, 5, w * 0.12, 0.45); else b.arc(x + 2, y - 2.2, w - 2, 2, 5);
}
/** Cotton rolls over soda, the first one too high for a single jump. */
export function rolls(b: LevelBuilder, x: number, y: number, how: 'still' | 'biscuit' | 'moving' = 'still') {
  b.insertX(x, 20); pool(b, x + 1, y, 18); const h = y - 5.5; gate(b, x - 0.6, y, x + 20.6, y, DOUBLE); b.gates.at(-1)!.via = { x: (x + (how === 'biscuit' ? 4 : 4.5)) * T, y: h * T };
  if (how === 'biscuit') { b.crumble(x + 3, h, 2); b.crumble(x + 7, h, 2); b.crumble(x + 11, h - 1, 2); } else { b.mover(x + 3, h, x + 3, h, 3, 4); if (how === 'moving') b.mover(x + 8, h, x + 13, h, 2.4, 3.6); else b.mover(x + 10, h - 0.6, x + 10, h - 0.6, 3, 4); }
  b.mints(x + 4.4, y - 2.4, 3, 0, -1.5); b.mints(x + 8, h - 1.6, 4, 1.4, 0);
}
/** A tooth hangs down over the path, and the gap beneath it is stuffed with gum. `far` puts soda in front, so it has to be shot from across the pool. */
export function gummed(b: LevelBuilder, x: number, y: number, far = 0) {
  const p = far ? far + 1 : 0; b.insertX(x, 8 + p); if (far) pool(b, x + 1, y, far); const u = x + p + 1; b.fill(u, 0, 5, y - 3); b.gum(u + (far ? 0 : 1), y - 3, far ? 4 : 3, 3); gate(b, x - 0.6, y, x + p + 8.6, y, SHOOT); b.mints(u + 5.6, y - 1.4, 2);
}
/** A gum door in a tunnel whose floor is row y and whose roof is `high` rows up. */
export function door(b: LevelBuilder, x: number, y: number, high: number, y1 = y, y2 = y) { b.gum(x, y - high, 2, high); gate(b, x - 1.6, y1, x + 3.6, y2, SHOOT); }
/** The path is blocked by a wall that comes down from row `top`. The way on is under the floor, below a slab of hard tartar. */
export function under(b: LevelBuilder, x: number, y: number, top = 0) {
  b.insertX(x, 14); if (b.h < y + 9) { const h = b.h; b.insertY(h - 1, y + 9 - h); for (let i = 0; i < b.w; i++) if (b.tiles[(h - 2) * b.w + i] === SOLID) b.fill(i, h - 1, 1, y + 9 - h); } b.fill(x, y, 14, 9); b.clear(x + 1, y, 3, 7); b.clear(x + 1, y + 4, 12, 3); b.clear(x + 10, y, 3, 7); b.rock(x + 1, y, 3, 1); b.fill(x + 5, top, 4, y + 4 - top);
  b.ledge(x + 10, y + 4, 3); b.ledge(x + 10, y + 2, 3); b.ledge(x + 10, y, 3); b.mints(x + 5, y + 5.6, 4); gate(b, x - 0.6, y, x + 14.6, y, WAVE);
}
/** Gold crowns. A lump of gum with the crown inside, floating where a shot can reach it. */
export function cocoon(b: LevelBuilder, x: number, y: number) { b.gum(x - 1, y - 1, 3, 3); b.clear(x, y, 1, 1); b.crown(x + 0.5, y + 0.5, SHOOT); }
/** A crown in a pocket under the floor, beneath hard tartar. */
export function vault(b: LevelBuilder, x: number, y: number) { b.fill(x - 1, y, 5, 5); b.clear(x, y, 3, 4); b.rock(x, y, 3, 1); b.crown(x + 1.5, y + 3, WAVE); }
/** A crown on a cotton roll too high for a single jump. */
export function perch(b: LevelBuilder, x: number, y: number) { b.mover(x, y - 5.5, x, y - 5.5, 3, 4); b.crown(x + 1.5, y - 6.4, DOUBLE); }
/** A crown on a plank across a pool behind the start, a glide away and back. */
export function across(b: LevelBuilder, y: number) { b.insertX(3, 23); b.fill(2, y - 14 < 0 ? 0 : y - 14, 1, 14); pool(b, 3, y, 21); b.ledge(3, y - 1, 4); b.crown(4.6, y - 2, GLIDE); }

/** A closed room across a tower, entered by a hatch beside one wall and left by a gap beside the other. What stands between depends on the move. */
export function room(b: LevelBuilder, at: number, move: number, flip = false) {
  b.insertY(at, 12); const l = (() => { let x = 0; while (b.tiles[at * b.w + x]) x++; return x; })(), r = b.w - l, F = at + 7, X = (x: number, w = 1) => (flip ? b.w - x - w : x);
  const fill = (x: number, y: number, w: number, h: number) => b.fill(X(x, w), y, w, h), clear = (x: number, y: number, w: number, h: number) => b.clear(X(x, w), y, w, h);
  fill(l, at, r - l - 4, 1); fill(l, F, r - l, 5); clear(l, F, 3, 5); b.ledge(X(l, 3), F, 3); b.ledge(X(l, 3), F + 3, 3); b.ledge(X(r - 3, 3), F - 3, 3); b.ledge(X(r - 3, 3), at, 3);
  const a = l + 5, z = r - 4, soda = (x: number, w: number) => { b.clear(X(x, w), F, w, 1); b.acid(X(x, w), F + 1, w, 3); };
  if (move === GLIDE) soda(a, z - a); else if (move === DOUBLE) soda(a, 11);
  else if (move === SHOOT) b.gum(X(a + 5, 2), at + 1, 2, 6);
  else { fill(a + 6, at + 1, 4, 7); clear(a + 1, F, 3, 4); clear(a + 1, F + 1, 14, 3); clear(a + 12, F, 3, 4); b.rock(X(a + 1, 3), F, 3, 1); b.ledge(X(a + 12, 3), F, 3); b.ledge(X(a + 12, 3), F + 2, 3); }
  const s = flip ? b.w - (l + 3.8) : l + 3.8, e = flip ? b.w - (r - 1.8) : r - 1.8; b.gates.push({ x1: s * T, y1: F * T, x2: e * T, y2: F * T, move }); b.checkpoint(s, F); b.stops.push([s, F], [e, F]); b.extra += 9;
  if (move === GLIDE) b.mints(flip ? b.w - a - 14 : a + 6, F - 3, 4, 2.4, 0.2); else if (move === DOUBLE) b.mints(flip ? b.w - a - 9 : a + 3, F - 2.4, 4, 2, 0);
  return { F, l, r };
}
