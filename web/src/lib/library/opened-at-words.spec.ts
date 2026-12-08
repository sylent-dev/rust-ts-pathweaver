import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openedAtWords } from './opened-at-words.ts';

/** A time of the calendar of the browser, its month counted from 1. */
function at(year: number, month: number, day: number, hours = 12, minutes = 0): number {
	return new Date(year, month - 1, day, hours, minutes).getTime();
}

describe('when a build was opened last', () => {
	const now = at(2026, 12, 8, 18, 30);

	it('is « today » and its time on the day it is now, from midnight', () => {
		expect(openedAtWords(at(2026, 12, 8, 18, 2), now)).toBe('today, 18:02');
		expect(openedAtWords(at(2026, 12, 8, 0, 0), now)).toBe('today, 00:00');
	});

	it('is « yesterday » and its time on the day before, to midnight', () => {
		expect(openedAtWords(at(2026, 12, 7, 21, 30), now)).toBe('yesterday, 21:30');
		expect(openedAtWords(at(2026, 12, 7, 0, 0), now)).toBe('yesterday, 00:00');
		expect(openedAtWords(at(2026, 12, 8, 0, 5), at(2026, 12, 9, 0, 1))).toBe('yesterday, 00:05');
	});

	it('is its day and its month before, within the year it is now', () => {
		expect(openedAtWords(at(2026, 12, 6, 23, 59), now)).toBe('6 Dec');
		expect(openedAtWords(at(2026, 1, 1), now)).toBe('1 Jan');
	});

	it('is its day, its month and its year in another year', () => {
		expect(openedAtWords(at(2025, 11, 12), now)).toBe('12 Nov 2025');
		expect(openedAtWords(at(2025, 12, 31, 22, 0), at(2026, 1, 1, 9, 0))).toBe('yesterday, 22:00');
		expect(openedAtWords(at(2025, 12, 30), at(2026, 1, 1))).toBe('30 Dec 2025');
	});

	it('is « yesterday » on the first day of a month, the day before in the month before', () => {
		expect(openedAtWords(at(2026, 2, 28, 20, 0), at(2026, 3, 1, 8, 0))).toBe('yesterday, 20:00');
	});
});

describe('when a build was opened last, across a change of the clock', () => {
	// Paris, where 29 March 2026 lasts 23 hours: the day before taken as 24 hours earlier would fall
	// on the 28th. Each file of the tests runs in a process of its own (the forks of Vitest).
	let zone: string | undefined;
	beforeAll(() => {
		zone = process.env.TZ;
		process.env.TZ = 'Europe/Paris';
	});
	afterAll(() => {
		if (zone === undefined) {
			delete process.env.TZ;
		} else {
			process.env.TZ = zone;
		}
	});

	it('is « yesterday » on the day after a day of 23 hours', () => {
		expect(openedAtWords(at(2026, 3, 29, 0, 10), at(2026, 3, 30, 0, 30))).toBe('yesterday, 00:10');
	});
});
