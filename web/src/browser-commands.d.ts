// The commands of the browser tests written in vite.config.ts, as `commands` of `vitest/browser`
// reads them.

import 'vitest/browser';

declare module 'vitest/browser' {
	interface BrowserCommands {
		/** Asks the page for less motion (`reduce`), or gives it back the motion of the system. */
		setMotion: (motion: 'reduce' | 'no-preference') => Promise<void>;
	}
}
