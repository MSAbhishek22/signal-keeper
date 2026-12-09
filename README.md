# Signal Keeper

A small 3D light puzzle made for OpenGame Game Jam #1. One beam, a board of mirrors, and crystals waiting in the dark. Rotate the mirrors until the signal passes through every crystal.

## Play
Open `index.html` in a desktop browser (internet needed for the Three.js CDN), or serve the folder statically.

- Click a mirror to rotate it
- Arrow keys select a mirror, Space rotates it
- Drag to look around, scroll to zoom
- R resets, H gives a hint

Six levels, par moves, timer, score, progress saved in the browser. Sound is generated live with WebAudio — no audio files, no copied assets. All code and design are original to this jam entry; design references studied are listed in `DESIGN_NOTES.md`.

## Develop
- `logic.js` — pure game rules (beam tracing, levels, scoring), no rendering
- `game.js` — Three.js scene, input, sound
- Tests: `node --test tests/logic.test.js`
