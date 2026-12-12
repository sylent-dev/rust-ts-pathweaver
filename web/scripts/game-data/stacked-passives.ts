// The passives of an ascendancy the export places over each other. The ascendancies are all drawn
// at the centre of the tree, so the passives of two of them share places; two passives of one
// ascendancy never did, until the Master at Arms of 1.0.0, whose builds would see them stacked.

import type { TreePassive } from '#lib/game-data/format.ts';
import { ShapeError } from './json-shape.ts';

/**
 * The distance under which two passives are drawn over each other: twice the radius of a notable
 * drawn, 40 units. Measured at 0.5.5 and 1.0.0 (2026-12-12): two passives of one ascendancy are
 * otherwise 117 units apart at the least.
 */
const STACKED_DISTANCE = 80;

/**
 * The passives of the Master at Arms (`Duelist1`) at 1.0.0 stacked by four at four places, within
 * a unit: at each, one passive behind each of the three effects of « Lessons in War », one per
 * warband, and the one shown until a warband is chosen (docs/backlog.md, The variants of a
 * passive).
 */
export const STACKED_PASSIVE_IDS: ReadonlySet<string> = new Set([
	'AscendancyDuelist1BlankNotable1',
	'AscendancyDuelist1BlankNotable2_',
	'AscendancyDuelist1BlankNotable3',
	'AscendancyDuelist1BlankNotable4_',
	'AscendancyDuelist1Style2Choice1Notable1',
	'AscendancyDuelist1Style2Choice1Notable2',
	'AscendancyDuelist1Style2Choice1Notable3',
	'AscendancyDuelist1Style2Choice1Notable4_',
	'AscendancyDuelist1Style2Choice2Notable1_',
	'AscendancyDuelist1Style2Choice2Notable2',
	'AscendancyDuelist1Style2Choice2Notable3',
	'AscendancyDuelist1Style2Choice2Notable4',
	'AscendancyDuelist1Style2Choice3Notable1_',
	'AscendancyDuelist1Style2Choice3Notable2',
	'AscendancyDuelist1Style2Choice3Notable3',
	'AscendancyDuelist1Style2Choice3Notable4'
]);

/**
 * Stops the script at two passives of one ascendancy drawn over each other, but two of the list
 * given: a new case of passives that exclude each other, whose drawing is to be decided.
 */
export function checkNoPassivesStacked(
	passives: Readonly<Record<string, TreePassive>>,
	stackedIds: ReadonlySet<string>
): void {
	const passivesByAscendancy = new Map<string, [string, TreePassive][]>();
	for (const [id, passive] of Object.entries(passives)) {
		if (passive.ascendancy !== undefined) {
			const ascendancyPassives = passivesByAscendancy.get(passive.ascendancy) ?? [];
			ascendancyPassives.push([id, passive]);
			passivesByAscendancy.set(passive.ascendancy, ascendancyPassives);
		}
	}
	for (const [ascendancy, ascendancyPassives] of passivesByAscendancy) {
		ascendancyPassives.forEach(([id, passive], index) => {
			for (const [otherId, otherPassive] of ascendancyPassives.slice(index + 1)) {
				const distance = Math.hypot(passive.x - otherPassive.x, passive.y - otherPassive.y);
				if (distance < STACKED_DISTANCE && !(stackedIds.has(id) && stackedIds.has(otherId))) {
					throw new ShapeError(
						`the passives ${id} and ${otherId} of ${ascendancy}`,
						`passives ${STACKED_DISTANCE} units apart at least, not ${distance.toFixed(1)}`
					);
				}
			}
		});
	}
}
