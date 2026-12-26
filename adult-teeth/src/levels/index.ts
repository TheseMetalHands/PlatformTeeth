import type { Level } from '../level';
import { canine } from './canine';
import { incisor } from './incisor';
import { molar } from './molar';
import { premolar } from './premolar';
import { roast } from './roast';

/** What the map needs to know before a level is built. Building one takes a moment, so it waits until it is chosen. */
export interface Entry { id: string; name: string; tooth: string; blurb: string; /** Place on the map: 16 upper teeth then 16 lower, left to right. */ spot: number; make: () => Level; }
export const LEVELS: Entry[] = [
  { id: 'incisor', name: 'The Long Edge', tooth: 'Central incisor', blurb: 'A flat-out run along the biting edge.', spot: 23, make: incisor },
  { id: 'canine', name: 'Fang Tower', tooth: 'Canine', blurb: 'Climb the great fang before the coffee rises.', spot: 26, make: canine },
  { id: 'premolar', name: 'Two Peaks', tooth: 'First premolar', blurb: 'Cross the coffee river and ride the floss between peaks.', spot: 20, make: premolar },
  { id: 'molar', name: 'Cavity Country', tooth: 'First molar', blurb: 'Explore the crown and fill three deep cavities.', spot: 29, make: molar },
  { id: 'roast', name: 'The Big Roast', tooth: 'Wisdom tooth', blurb: 'Boss fight! A giant coffee bean guards the wisdom tooth.', spot: 31, make: roast },
];
