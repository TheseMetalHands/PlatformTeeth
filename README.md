# PlatformTeeth

Two platform games starring Squirt, a caped blob of toothpaste who cleans every tooth in the mouth.

1. **Squirt! The Baby Teeth** (2D, 20 levels): eight fast incisor runs, four canine climbs and eight molar caves, with a gobstopper chase and five bosses (levels 5, 10, 15, 18 and 20). Teeth unlock one after another. The pause menu has a graphics setting and shows the frame rate.
2. A 3D game in an adult mouth, 32 levels planned.

## Play

Open `play/squirt-baby-teeth.html` in Chrome or Safari. It is one file and needs no server.

| | Keyboard | PS5 controller |
|---|---|---|
| Move | Arrows or A/D | Left stick or d-pad |
| Jump, wall jump | Space | Cross |
| Dash left / right | Q / E | L1 / R1 |
| Dash the way you face | Shift or X | Square or R2 |
| Splat (in the air) | Down | Down |
| Paste shot (once learned) | F or C | Circle or Triangle |
| Pause | Esc | Options |

Each level has three stars: reach the golden brush, polish 70% of the enamel, and find three fairy coins. Polishing 100% earns a gem.

You start with five lives. Losing all three tubes of health costs one. Twelve levels hide an extra life, and every 100 mints earns another. At zero the game is over and you start again from the first tooth.

New moves arrive as you go: double jump after level 3, paste shot after 6, cape glide after 10 and mega splat after 14. From then on every level has places that need each move you have learned. The first 14 levels each hide a gold crown that takes a move you learn later, so come back for them: all 14 turn Squirt's cape gold. The map marks teeth whose crown is now in reach.

Keyboard controls can be changed under Pause, Controls.

Progress is saved in the browser by itself after each level, so carry on in the same browser with the file in the same place. A level left halfway is started again. "New game" on the title screen erases progress.

## Work on it

```
npm install
npm run dev         # http://localhost:5173, rebuilds on refresh
npm run build       # writes play/squirt-baby-teeth.html
npm run typecheck
npm test            # plays every level with a search bot to prove it can be finished and polished to 100% (about ten minutes)
npm test -- king    # the same for one level, by id
```

- `baby-teeth/src/sim.ts` is the game rules, with no drawing or sound.
- `baby-teeth/src/levels/` holds the levels, written with the builder in `level.ts`.
- `baby-teeth/src/gfx/` is the 3D look, built on three.js. Every model and surface is generated in code.
- `baby-teeth/src/render/` is the 2D overlay (menus, hints, meters) and the hero's springs.
- There are no image or sound files.
- `baby-teeth/src/levels/gates.ts` has the obstacles that need a move, and the crown hiding places. `tools/gate-check.ts` proves they can't be passed without it.
- `baby-teeth/tools/solver.ts` is the bot used by `npm test`.

The bundled font is Fredoka (SIL Open Font License). three.js is MIT licensed.
