# Squirt! The Big Teeth

The 3D sequel, set in a grown-up's mouth. All 32 teeth are playable, and the four wisdom teeth are boss fights. Open `play/squirt-big-teeth.html` in Chrome or Safari.

| | Keyboard and mouse | PS5 controller |
|---|---|---|
| Move | Arrows or WASD | Left stick |
| Look | Mouse (click once first), or Q and E | Right stick |
| Jump, wall jump; again in the air to glide | Space | Cross |
| Dash | Shift, X or left click | Square or R2 |
| Splat (in the air) | C or right click | Circle or L2 |
| Paste shot (once learned) | F or V | Triangle |
| Centre the view | R | R3 |
| Pause | Esc | Options |

Teeth open one at a time. Squirt starts with five lives; losing all three tubes of health costs one, and running out starts the game again from the first tooth. Extra lives are hidden in many levels, and every 100 mints earns one. New moves come after levels 4 (double jump), 8 (paste shot), 16 (mega splat) and 24 (double dash). Every level can be finished and polished to 100% without them. Progress is saved in the browser.

## Work on it

`npm run big:dev`, `big:build`, `big:typecheck` and `big:test` match the scripts of the first game.

- `src/field.ts` describes each tooth as a signed distance field. `src/mesh.ts` turns it into a mesh and places the plaque.
- `src/sim.ts` is the game rules, with no drawing or sound. `src/levels/` holds the levels.
- `src/camera.ts` is the follow camera; each level says how to frame each region.
- `src/gfx/` is the look. `materials.ts`, `engine.ts`, `mouth.ts` and `models.ts` began as copies from `baby-teeth/`.
- `tools/explore.ts` is the bot behind `big:test`. It explores every spot it can reach and fails a level if the goal, a coin or any plaque is out of reach, or if there is somewhere you can get stuck. `tools/view.ts` checks that the camera stays out of the tooth, and `tools/fight.ts` plays the four bosses. Run one alone with `node adult-teeth/tools/run-check.mjs --view` (or `--fight`, `--check`), and add level names to narrow it.
