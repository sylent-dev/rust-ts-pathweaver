import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { playwright } from '@vitest/browser-playwright';

// The path the website is served from: empty (unset) at the root of its domain,
// `https://pathweaver.sylent.tools/`, where .github/workflows/deploy.yml builds it; set only to
// serve it under a path of another host. Never hard-coded, so that the address can change
// without changing the code.
// SvelteKit refuses a value that doesn't start with `/` or ends with it.
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;

/** The motion a page asks for: less (`reduce`), or that of the system. */
export type Motion = 'reduce' | 'no-preference';

/**
 * Asks the page of the browser tests for less motion, as the system of a user does, or gives it
 * back the motion of the system (`commands.setMotion` of `vitest/browser`, typed in
 * src/browser-commands.d.ts).
 */
const setMotion: BrowserCommand<[motion: Motion]> = async ({ page }, motion) => {
	await page.emulateMedia({ reducedMotion: motion });
};

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			paths: { base }
		})
	],
	test: {
		expect: { requireAssertions: true },
		// Each test starts with the real functions, whatever the spies of the one before.
		restoreMocks: true,
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					// The core loaded in Node, which the game data read the passive tree through.
					setupFiles: ['src/node-tests-setup.ts'],
					include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.{svelte,browser}.{test,spec}.{js,ts}']
				}
			},
			{
				// The tests named `*.svelte.spec.ts`: the state of the interface, its `$state` the
				// proxies of a browser, without a page. Their files are compiled as for a browser
				// (see vitest-node-client.ts), and Svelte itself is the one of a browser.
				extends: './vite.config.ts',
				resolve: { conditions: ['browser'] },
				test: {
					name: 'client',
					environment: './vitest-node-client.ts',
					// The core loaded in Node, which the game data of the tests read their tree through.
					setupFiles: ['src/node-tests-setup.ts'],
					include: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			},
			{
				// The tests named `*.browser.spec.ts`: what needs a page, run in a real Chromium
				// without a window (docs/technical-choices.md, Tests of the interface): the events
				// of a browser, the files dropped, the core loaded, the layout.
				extends: './vite.config.ts',
				test: {
					name: 'browser',
					include: ['src/**/*.browser.{test,spec}.{js,ts}'],
					// The motion given back before each test, whatever the file.
					setupFiles: ['src/browser-tests-setup.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						commands: { setMotion }
					}
				}
			}
		]
	}
});
