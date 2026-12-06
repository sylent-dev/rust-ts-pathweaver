// Loaded before each file of the tests of Node (vite.config.ts, the projects `server` and
// `client`).
//
// The core, loaded from the bytes of its module: the tests of Node have no page to fetch it, and
// the game data read the passive tree through it (`loadGameData`, `keptTreeInTests`), whose
// `loadCore` then finds it loaded.

//
// Its path from the folder of this file: the files of the project `client` are compiled as for a
// browser, where `new URL(…, import.meta.url)` reads the address of a page that Node hasn't.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initSync } from '#lib/wasm/pathweaver.js';

initSync({ module: readFileSync(join(import.meta.dirname, 'lib/wasm/pathweaver_bg.wasm')) });
