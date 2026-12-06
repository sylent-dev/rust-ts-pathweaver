// The switch of the weapon set shown on the passive tree: the set shown strong and the other at
// 35 %, the two swapping their strength in a line, slowing to the end.

import { describe, expect, it } from 'vitest';
import {
	SET_SWITCH_MILLISECONDS,
	type SetStrengths,
	type SetSwitch,
	strengthsAlong,
	strengthsShowing
} from './tree-set-switch.ts';

/** A switch of 180 milliseconds from a moment of 1,000, from set I shown unless given another start. */
const switchTo = (to: SetStrengths, from: SetStrengths = strengthsShowing(1)): SetSwitch => ({
	from,
	to,
	startMilliseconds: 1000,
	durationMilliseconds: SET_SWITCH_MILLISECONDS
});

describe('the switch of the weapon set shown on the passive tree', () => {
	it('shows the set chosen strong and the other at 35 %', () => {
		expect([strengthsShowing(1), strengthsShowing(2)]).toEqual([
			{ firstSet: 1, secondSet: 0.35 },
			{ firstSet: 0.35, secondSet: 1 }
		]);
	});

	it('swaps the strengths of the two sets in 180 ms, from the first exactly to the last', () => {
		const setSwitch = switchTo(strengthsShowing(2));

		expect([900, 1000, 1180, 1500].map((now) => strengthsAlong(setSwitch, now))).toEqual([
			strengthsShowing(1),
			strengthsShowing(1),
			strengthsShowing(2),
			strengthsShowing(2)
		]);
	});

	it('moves each strength in a line, slowing to the end', () => {
		const setSwitch = switchTo(strengthsShowing(2));

		// Half-way in time, seven eighths of the way: 1 − (1 − ½)³, from 1 to 0.35 and back.
		const halfWay = strengthsAlong(setSwitch, 1090);

		expect(halfWay.firstSet).toBeCloseTo(1 - 0.65 * (7 / 8), 12);
		expect(halfWay.secondSet).toBeCloseTo(0.35 + 0.65 * (7 / 8), 12);
	});

	it('goes back from the strengths a switch had reached when the set is switched again', () => {
		const halfWay = strengthsAlong(switchTo(strengthsShowing(2)), 1090);
		const back = switchTo(strengthsShowing(1), halfWay);

		expect(strengthsAlong(back, 1000)).toEqual(halfWay);
		expect(strengthsAlong(back, 1180)).toEqual(strengthsShowing(1));
	});

	it('shows the set at once for a switch of no time, when the system asks for less motion', () => {
		const atOnce = { ...switchTo(strengthsShowing(2)), durationMilliseconds: 0 };

		expect(strengthsAlong(atOnce, 1000)).toEqual(strengthsShowing(2));
	});
});
