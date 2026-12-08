// The sample build of Pathweaver (specs.md, Opening builds) in a real browser: the file the website serves,
// read by the core with the game data of the page, opens without a warning, so that an update of the game
// data (`update-poe2-data`) says when it needs mending, and keeps every part of the format the steps to come
// draw; openSampleBuild opens it in its place among the files given, and nothing when it can't load.

import { asset } from '$app/paths';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { openBuilds } from '#lib/page/open-builds.svelte.ts';
import { opening } from '#lib/page/opening.svelte.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import { readText } from '#lib/page/read-files.ts';
import { warningsPanelContent } from '#lib/warnings/warning-lines.ts';
import { openSampleBuild, SAMPLE_FILE_NAME } from './sample-build.ts';

/** The sample as the website serves it, read as the page reads it. */
let sample: string;
beforeAll(async () => {
	sample = await (await fetch(asset(SAMPLE_FILE_NAME))).text();
});

afterEach(async () => {
	vi.restoreAllMocks();
	await resetPageState();
});

describe('the sample file', () => {
	it('opens without a warning, every gem and its ascendancy in the game data', async () => {
		const [read, gameData] = await Promise.all([readText(sample), loadGameData()]);
		if (read.kind !== 'build') {
			throw new Error('the sample is not a build');
		}
		const content = warningsPanelContent(read.build, { kind: 'loaded', gameData });
		read.build.kept.free();

		expect([content.partsWithWarnings, content.warningCount]).toEqual([[], 0]);
	});

	it('holds every part of the format: stages from 1 to 100 and a respec, notes on each part, a guide', () => {
		const build = JSON.parse(sample) as SampleBuild;
		const passives = build.passives.filter((passive) => typeof passive !== 'string');
		const passiveStarts = new Set(passives.map(({ level_interval }) => level_interval?.[0]));
		const passiveEnds = new Set(passives.map(({ level_interval }) => level_interval?.[1]));
		// The first stage is that of the skills and of the gear: a character has no passive point at
		// level 1, which the core checks on the sample (crates/passive-tree/src/sample_build.rs).
		const skillStarts = new Set(
			build.skills.map((skill) =>
				typeof skill === 'string' ? undefined : skill.level_interval?.[0]
			)
		);
		const gearStarts = new Set(
			build.inventory_slots.map(({ level_interval }) => level_interval?.[0])
		);

		expect([
			skillStarts.has(1) && gearStarts.has(1),
			passiveEnds.has(100),
			passiveEnds.has(RESPEC_LEVEL - 1) && passiveStarts.has(RESPEC_LEVEL),
			[build.passives, build.skills, build.inventory_slots].every((part) =>
				part.some((entry) => typeof entry !== 'string' && entry.additional_text !== undefined)
			),
			build.description !== undefined && build.link !== undefined
		]).toEqual([true, true, true, true, true]);
	});

	it('changes at the levels the guides of docs/tests quote', async () => {
		const read = await readText(sample);
		if (read.kind !== 'build') {
			throw new Error('the sample is not a build');
		}
		const { markers, changeCounts } = read.build.levels;
		read.build.kept.free();

		// « ← four times (the level band says 70) », « → three times (the level band says 85) »
		// (docs/tests/inventory.md, test 6).
		expect(markers).toEqual([
			3, 8, 10, 12, 18, 24, 30, 32, 36, 40, 45, 50, 55, 60, 65, 70, 72, 80, 85
		]);
		// « 4 changes » at 72 (docs/tests/inventory.md, test 7).
		expect(changeCounts.find(({ level }) => level === 72)).toEqual({ level: 72, changeCount: 4 });
	});

	it('fills every slot of both weapon sets, with uniques and with bases, and passives of each set', () => {
		const build = JSON.parse(sample) as SampleBuild;
		const slots = new Set(build.inventory_slots.map((slot) => slot.inventory_id));
		const weaponSets = new Set(
			build.passives.flatMap((passive) => (typeof passive === 'string' ? [] : [passive.weapon_set]))
		);

		expect([
			[...slots].sort(),
			build.inventory_slots.some((slot) => slot.unique_name !== undefined),
			build.inventory_slots.some((slot) => slot.unique_name === undefined),
			weaponSets
		]).toEqual([EVERY_SLOT, true, true, new Set([undefined, 1, 2])]);
	});

	it('has a skill triggered by a spirit gem, listed among its supports', async () => {
		const build = JSON.parse(sample) as SampleBuild;
		const gameData = await loadGameData();

		expect(
			build.skills.some(
				(skill) =>
					typeof skill !== 'string' &&
					gameData.gem(skill.id)?.kind === 'spirit' &&
					skill.support_skills?.some(({ id }) => gameData.gem(id)?.kind === 'skill')
			)
		).toBe(true);
	});
});

describe('openSampleBuild', () => {
	it('opens the sample before a file dropped while it loads, which is shown last', async () => {
		let serve: (response: Response) => void = () => {};
		vi.spyOn(window, 'fetch').mockReturnValue(
			new Promise<Response>((resolve) => {
				serve = resolve;
			})
		);

		const sampleOpened = openSampleBuild();
		const dropped = opening.open([new File(['{ "name": "Dropped" }'], 'dropped.build')]);
		serve(new Response(sample));
		await Promise.all([sampleOpened, dropped]);

		expect(openBuilds.all.map(({ name }) => name)).toEqual([
			'Sample · Ice Shot Deadeye',
			'Dropped'
		]);
		expect(openBuilds.current?.name).toBe('Dropped');
	});

	it('writes a sample that fails to load to the console, and opens nothing', async () => {
		vi.spyOn(window, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

		await openSampleBuild();

		expect([openBuilds.all.length, opening.refused, consoleError.mock.calls[0]?.[0]]).toEqual([
			0,
			[],
			'sample build: the file could not load'
		]);
	});
});

/** The level the sample respecs at: passives stop just before it, others start at it. */
const RESPEC_LEVEL = 60;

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

/** A note of the author, on any entry. */
interface Noted {
	additional_text?: string;
}

/** The fields of the sample these tests read, as the format writes them. */
interface SampleBuild {
	description?: string;
	link?: string;
	passives: (
		string | (Noted & { id: string; level_interval?: [number, number]; weapon_set?: number })
	)[];
	skills: (
		| string
		| (Noted & { id: string; level_interval?: [number, number]; support_skills?: { id: string }[] })
	)[];
	inventory_slots: (Noted & {
		inventory_id: string;
		unique_name?: string;
		level_interval?: [number, number];
	})[];
}
