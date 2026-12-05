// Loaded before each file of the tests of Node (vite.config.ts, the project `server`).
//
// The core, loaded from the bytes of its module: the tests of Node have no page to fetch it, and
// the game data read the passive tree through it (`loadGameData`), whose `loadCore` then finds it
// loaded.

import { readFileSync } from 'node:fs';
import { initSync } from '#lib/wasm/pathweaver.js';

initSync({ module: readFileSync(new URL('./lib/wasm/pathweaver_bg.wasm', import.meta.url)) });
