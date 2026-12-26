// When each move is learned: after the level at this place in the order.
import { DOUBLE, GLIDE, SHOOT, WAVE } from './sim';
export const LEARNED: [after: number, bit: number][] = [[2, DOUBLE], [5, SHOOT], [9, GLIDE], [13, WAVE]];
/** The moves a player has when they first reach the level at place `n`. */
export const movesAt = (n: number) => LEARNED.reduce((m, [after, bit]) => (n > after ? m | bit : m), 0);
