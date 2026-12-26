import type { Level } from '../level';
import { CAPE, DASH2, DOUBLE, SHOOT, WAVE } from '../sim';
import { harden } from './harden';
import { crud, drill, gob } from './bosses';
import { canine } from './canine';
import { corkscrew, ferris, updraft } from './canines';
import { incisor } from './incisor';
import { chomp, espresso, express, gobstoppers, ice, liquorice, windy } from './incisors';
import { molar } from './molar';
import { breezy, caves, corners, factory, golden, midnight, rootCanal } from './molars';
import { premolar } from './premolar';
import { bigWheel, bubbles, canyon, hammers, icing, mill, turbines } from './premolars';
import { roast } from './roast';

/** What the map needs to know before a level is built. Building one takes a moment, so it waits until it is chosen. */
export interface Entry { id: string; name: string; tooth: string; blurb: string; /** Place on the map: 16 upper teeth then 16 lower, left to right. */ spot: number; /** The move that opens the way to its golden crown, as a bit. */ crown?: number; make: () => Level; }

/** In playing order. Every level is made a little quicker than the one before. */
export const LEVELS: Entry[] = ([
  { id: 'incisor', name: 'The Long Edge', tooth: 'Central incisor', blurb: 'A flat-out run along the biting edge.', spot: 23, crown: DOUBLE, make: incisor },
  { id: 'gobstoppers', name: 'Gobstopper Alley', tooth: 'Central incisor', blurb: 'Someone keeps rolling sweets down the hill.', spot: 24, crown: CAPE, make: gobstoppers },
  { id: 'premolar', name: 'Two Peaks', tooth: 'First premolar', blurb: 'Cross the coffee river and ride the floss between peaks.', spot: 20, crown: SHOOT, make: premolar },
  { id: 'molar', name: 'Cavity Country', tooth: 'First molar', blurb: 'Explore the crown and fill three deep cavities.', spot: 29, crown: WAVE, make: molar },
  { id: 'ice', name: 'Slip and Slide', tooth: 'Lateral incisor', blurb: 'Fresh mint ice. Mind the corners!', spot: 22, crown: CAPE, make: ice },
  { id: 'canine', name: 'Fang Tower', tooth: 'Canine', blurb: 'Climb the great fang before the coffee rises.', spot: 26, crown: SHOOT, make: canine },
  { id: 'bigwheel', name: 'The Big Wheel', tooth: 'First premolar', blurb: 'A fairground wheel spins between two peaks.', spot: 27, crown: CAPE, make: bigWheel },
  { id: 'roast', name: 'The Big Roast', tooth: 'Wisdom tooth', blurb: 'Boss fight! A giant coffee bean guards the wisdom tooth.', spot: 31, crown: WAVE, make: roast },
  { id: 'windy', name: 'Windy Gap', tooth: 'Lateral incisor', blurb: 'A gale whistles between the front teeth. Open your cape!', spot: 25, crown: SHOOT, make: windy },
  { id: 'corners', name: 'Four Corners', tooth: 'First molar', blurb: 'Four cusps, four ways up, four cavities to fill.', spot: 18, crown: WAVE, make: corners },
  { id: 'icing', name: 'Icing on Top', tooth: 'Second premolar', blurb: 'Two peaks, iced all over. Skate up one and down the other.', spot: 19, crown: DASH2, make: icing },
  { id: 'corkscrew', name: 'The Corkscrew', tooth: 'Canine', blurb: 'One long ramp, and something big is rolling down it.', spot: 21, crown: SHOOT, make: corkscrew },
  { id: 'liquorice', name: 'The Liquorice Line', tooth: 'Lateral incisor', blurb: 'Hop the sweeping bars, and keep your feet up.', spot: 9, crown: WAVE, make: liquorice },
  { id: 'canyon', name: 'Coffee Canyon', tooth: 'Second premolar', blurb: 'Down the gorge by stone and wheel, then up before it fills.', spot: 28, crown: DASH2, make: canyon },
  { id: 'caves', name: 'Coffee Caves', tooth: 'Second molar', blurb: 'Three flooded caves run under this crown. Fill them all.', spot: 30, crown: WAVE, make: caves },
  { id: 'gob', name: 'Gob Smacked', tooth: 'Wisdom tooth', blurb: 'Boss fight! King Gob never stops bouncing. Until he does.', spot: 16, crown: DASH2, make: gob },
  { id: 'express', name: 'Floss Express', tooth: 'Central incisor', blurb: 'All aboard! The whole ridge is strung with floss.', spot: 8, crown: DASH2, make: express },
  { id: 'bubbles', name: 'Bubble Bath', tooth: 'Upper first premolar', blurb: 'A coffee crater full of bubbles. Do not look down!', spot: 4, crown: DASH2, make: bubbles },
  { id: 'breezy', name: 'Breezy Basin', tooth: 'Upper second molar', blurb: 'Warm air pours out of a deep bowl. Float to every cavity.', spot: 14, make: breezy },
  { id: 'updraft', name: 'Hot Air Heights', tooth: 'Upper canine', blurb: 'Warm breath blows up round this fang. Spread your cape and rise.', spot: 5, crown: DASH2, make: updraft },
  { id: 'chomp', name: 'Chomp Street', tooth: 'Central incisor', blurb: 'The other jaw is hungry. Watch what is above you.', spot: 7, make: chomp },
  { id: 'turbines', name: 'Twin Turbines', tooth: 'Upper first premolar', blurb: 'Two whirling tops and a rising wind between them.', spot: 11, crown: DASH2, make: turbines },
  { id: 'rootcanal', name: 'Root Canal', tooth: 'Second molar', blurb: 'All the way down one root. Then race the coffee up the other.', spot: 17, make: rootCanal },
  { id: 'crud', name: 'Count Crud', tooth: 'Upper wisdom tooth', blurb: 'Boss fight! He never leaves his tomb. Stop him breathing.', spot: 0, make: crud },
  { id: 'espresso', name: 'Espresso Express', tooth: 'Lateral incisor', blurb: 'Coffee up to here, and rising. Run for the top!', spot: 6, make: espresso },
  { id: 'hammers', name: 'Hammer Time', tooth: 'Upper second premolar', blurb: 'Chomp, chomp, chomp. Pick your moment.', spot: 12, make: hammers },
  { id: 'factory', name: 'The Filling Factory', tooth: 'Upper first molar', blurb: 'Presses, ice and a chimney. Clock in and fill four cavities.', spot: 2, make: factory },
  { id: 'ferris', name: 'Ferris Fang', tooth: 'Upper canine', blurb: 'Ride the big wheels up, before the coffee does.', spot: 10, make: ferris },
  { id: 'mill', name: 'The Sugar Mill', tooth: 'Upper second premolar', blurb: 'Wheels, rollers and hammers, all running at once.', spot: 3, make: mill },
  { id: 'midnight', name: 'Midnight Snack', tooth: 'Upper second molar', blurb: 'Lights out, and the whole crown is crawling. Fill four cavities.', spot: 1, make: midnight },
  { id: 'golden', name: 'The Golden Crown', tooth: 'Upper first molar', blurb: 'A castle of solid gold. Fill the four towers to open the keep.', spot: 13, make: golden },
  { id: 'drill', name: 'Dr. Drill', tooth: 'Upper wisdom tooth', blurb: 'The last fight! The dentist has gone home. His drill has not.', spot: 15, make: drill },
] satisfies Entry[] as Entry[]).map((l, i, all) => ({ ...l, make: () => harden(l.make(), i / (all.length - 1)) }));
