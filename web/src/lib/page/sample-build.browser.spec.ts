// The sample build of Pathweaver (`static/sample.build`, specs.md, Opening builds), read by the core in a
// real browser with the game data of the page: it opens without a warning, so that an update of the game
// data (`update-game-data`) says when it needs mending; and it keeps the cases the steps to come draw.

import { describe, expect, it } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { warningsPanelContent } from '#lib/warnings/warning-lines.ts';
import sample from '../../../static/sample.build?raw';
import { readText } from './read-files.ts';

describe('the sample build', () => {
	it('opens without a warning, every gem and its ascendancy in the game data', async () => {
		const [read, gameData] = await Promise.all([readText(sample), loadGameData()]);
		if (read.kind !== 'build') {
			throw new Error('the sample is not a build');
		}
		const content = warningsPanelContent(read.build, { kind: 'loaded', gameData });

		expect(content.partsWithWarnings).toEqual([]);
		expect(content.warningCount).toBe(0);
		read.build.kept.free();
	});

	it('holds the cases the steps to come draw: a respec, both weapon sets, every slot, a triggered skill', () => {
		const build = JSON.parse(sample) as SampleBuild;
		const passives = build.passives.filter((passive) => typeof passive !== 'string');
		const slots = new Set(build.inventory_slots.map((slot) => slot.inventory_id));

		expect(passives.filter(({ level_interval }) => level_interval?.[1] === 59)).toHaveLength(10);
		expect(
			passives.filter(({ level_interval }) => level_interval?.[0] === 60).length
		).toBeGreaterThan(10);
		expect(new Set(passives.map(({ weapon_set }) => weapon_set))).toEqual(
			new Set([undefined, 1, 2])
		);
		expect([...slots].sort()).toEqual(EVERY_SLOT);
		expect(build.inventory_slots.some((slot) => slot.unique_name !== undefined)).toBe(true);
		expect(
			build.skills.some(
				(skill) =>
					typeof skill !== 'string' &&
					skill.id.endsWith('SkillGemMirageArcher') &&
					skill.support_skills?.some(({ id }) => id.endsWith('SkillGemIceShot'))
			)
		).toBe(true);
	});
});

/** The slots of the inventory the sample fills: those of the game, both weapon sets. */
const EVERY_SLOT = [
	'Amulet1',
	'Belt1',
	'BodyArmour1',
	'Boots1',
	'Charm1',
	'Flask1',
	'Gloves1',
	'Helm1',
	'Offhand1',
	'Offhand2',
	'Ring1',
	'Ring2',
	'Weapon1',
	'Weapon2'
];

/** The fields of the sample this test reads, as the format writes them. */
interface SampleBuild {
	passives: (string | { id: string; level_interval?: [number, number]; weapon_set?: number })[];
	skills: (string | { id: string; support_skills?: { id: string }[] })[];
	inventory_slots: { inventory_id: string; unique_name?: string }[];
}
