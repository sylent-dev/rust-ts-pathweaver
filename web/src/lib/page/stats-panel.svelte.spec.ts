import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { StatsPanel } from './stats-panel.svelte.ts';

describe('the panel of the stats of the passives', () => {
	it('is closed at first', () => {
		expect(new StatsPanel().isOpen).toBe(false);
	});

	it('is opened, then closed, by Stats', () => {
		const panel = new StatsPanel();
		panel.toggle();
		expect(panel.isOpen).toBe(true);
		panel.toggle();
		expect(panel.isOpen).toBe(false);
	});

	it('is closed by its cross or Esc, which change nothing when it is closed', () => {
		const panel = new StatsPanel();
		panel.toggle();
		panel.close();
		expect(panel.isOpen).toBe(false);
		panel.close();
		expect(panel.isOpen).toBe(false);
	});

	// What a component reads in its markup is read here in an effect: the state must tell it.
	it('tells whoever reads it when it opens or closes', () => {
		const panel = new StatsPanel();
		const seen: boolean[] = [];
		$effect.root(() => {
			$effect(() => {
				seen.push(panel.isOpen);
			});
		});
		flushSync();
		panel.toggle();
		flushSync();
		panel.close();
		flushSync();
		expect(seen).toEqual([false, true, false]);
	});
});
