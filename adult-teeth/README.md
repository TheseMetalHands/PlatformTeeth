# Squirt! The Big Teeth

The 3D sequel, set in a grown-up's mouth. All 32 teeth are playable, and the four wisdom teeth are boss fights. Open `play/squirt-big-teeth.html` in Chrome or Safari.

| | Keyboard and mouse | PS5 controller |
|---|---|---|
| Move | Arrows or WASD | Left stick |
| Look | Mouse (click once first), or Q and E | Right stick |
| Jump, wall jump; again in the air once learned, then hold to glide | Space | Cross |
| Spin attack | F, H or left click | R1 |
| Dash | Shift, X or J | Square or R2 |
| Splat (in the air) | C, L or right click | Circle, L1 or L2 |
| Paste shot (once learned) | V or G | Triangle |
| Centre the view | R | R3 |
| Pause | Esc | Options |

The keys can be changed under Controls in the pause menu, which also has the graphics quality and a frame rate readout.

Teeth open one at a time. Squirt starts with five lives; losing all three tubes of health costs one, and running out starts the game again from the first tooth. Extra lives are hidden in many levels, and every 100 mints earns one. New moves come after levels 4 (double jump), 8 (cape glide), 12 (paste shot), 16 (mega splat) and 24 (double dash), and every later level needs the newest one. Twenty earlier levels hide a golden crown that needs a move learned later; everything else in a level can be had on the first visit. Progress is saved in the browser.

## Work on it

`npm run big:dev`, `big:build`, `big:typecheck` and `big:test` match the scripts of the first game.

- `src/field.ts` describes each tooth as a signed distance field. `src/mesh.ts` turns it into a mesh and places the plaque.
- `src/sim.ts` is the game rules, with no drawing or sound. `src/levels/` holds the levels.
- `src/levels/kit.ts` has the building blocks, including gaps and ledges sized for each move. `src/levels/harden.ts` toughens the later levels.
- `src/keys.ts` holds the key bindings.
- `src/camera.ts` is the follow camera; each level says how to frame each region.
- `src/gfx/` is the look. `materials.ts`, `engine.ts`, `mouth.ts` and `models.ts` began as copies from `baby-teeth/`.
- `tools/explore.ts` is the bot behind `big:test`. It explores every spot it can reach and fails a level if the goal, a coin or any plaque is out of reach, if there is somewhere you can get stuck, if the level can be finished without the newest move, or if its crown can be had too early or not at all. `tools/view.ts` checks that the camera stays out of the tooth, `tools/clip.ts` that nothing sits half inside the tooth, and `tools/fight.ts` plays the four bosses. Run one alone with `node adult-teeth/tools/run-check.mjs --view` (or `--clip`, `--fight`, `--check`), and add level names to narrow it.
