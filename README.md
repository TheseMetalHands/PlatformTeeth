# PlatformTeeth

Two platform games starring Squirt, a caped blob of toothpaste who cleans every tooth in the mouth.

1. **Squirt! The Baby Teeth** (2D, 20 levels): eight fast incisor runs, four canine climbs and eight molar caves, with a gobstopper chase and two bosses. Every tooth is open from the start.
2. A 3D game in an adult mouth, 32 levels planned.

## Play

Open `play/squirt-baby-teeth.html` in Chrome or Safari. It is one file and needs no server.

| | Keyboard | PS5 controller |
|---|---|---|
| Move | Arrows or A/D | Left stick or d-pad |
| Jump, wall jump | Space | Cross |
| Dash | Shift or X | Square or R2 |
| Splat (in the air) | Down | Down |
| Pause | Esc | Options |

Each level has three stars: reach the golden brush, polish 70% of the enamel, and find three fairy coins. Polishing 100% earns a gem.

## Work on it

```
npm install
npm run dev         # http://localhost:5173, rebuilds on refresh
npm run build       # writes play/squirt-baby-teeth.html
npm run typecheck
npm test            # plays every level with a search bot to prove it can be finished and polished to 100% (about five minutes)
npm test -- king    # the same for one level, by id
```

- `baby-teeth/src/sim.ts` is the game rules, with no drawing or sound.
- `baby-teeth/src/levels/` holds the levels, written with the builder in `level.ts`.
- `baby-teeth/src/gfx/` is the 3D look, built on three.js. Every model and surface is generated in code.
- `baby-teeth/src/render/` is the 2D overlay (menus, hints, meters) and the hero's springs.
- There are no image or sound files.
- `baby-teeth/tools/solver.ts` is the bot used by `npm test`.

The bundled font is Fredoka (SIL Open Font License). three.js is MIT licensed.
