// The fluid of the graph paper in a real browser (specs.md, Window layout): its canvas comes and
// goes with the wish of the system for less motion, which can change during the visit.

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';
import GridFluid from './GridFluid.svelte';

let shown: ReturnType<typeof mount> | undefined;

afterEach(async () => {
	await commands.setMotion('no-preference');
	if (shown !== undefined) {
		void unmount(shown);
		shown = undefined;
	}
	vi.restoreAllMocks();
});

describe('the fluid', () => {
	it('takes its canvas away when the system asks for less motion during the visit', async () => {
		await commands.setMotion('no-preference');
		const host = document.createElement('div');
		host.style.cssText = 'position: relative; width: 480px; height: 480px; --tile: 48px';
		document.body.append(host);
		shown = mount(GridFluid, { target: host });
		flushSync();
		expect(host.querySelector('canvas')).not.toBeNull();

		// The system turns the wish on, as it would during the visit.
		await commands.setMotion('reduce');

		await vi.waitFor(() => {
			flushSync();
			expect(host.querySelector('canvas')).toBeNull();
		});
		host.remove();
	});

	it('says once in the console when its ink is not written #rrggbb, rather than vanish unsaid', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const host = document.createElement('div');
		host.style.cssText =
			'position: relative; width: 480px; height: 480px; --tile: 48px; --accent: rgb(96 165 250)';
		document.body.append(host);
		shown = mount(GridFluid, { target: host });
		flushSync();

		await expect
			.poll(() => warn.mock.calls[0])
			.toEqual([
				'grid-fluid: --accent is not written #rrggbb, the fluid is not drawn',
				'rgb(96 165 250)'
			]);
		host.style.width = '600px';
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(warn).toHaveBeenCalledTimes(1);
		host.remove();
	});
});
