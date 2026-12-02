// The ids of the builds of the corpus, `inputs/builds/` (local only, never committed), and the
// items their hints name, read through the core, looked up in the game data of the page: the test
// to run again, and to look at, at each new version of the game data (the `update-game-data`
// skill). Skipped where the corpus isn't, as in the CI.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadGameData } from './game-data.ts';
import {
	cellsOfEveryLevel,
	hintedItemsOf,
	loadCoreInNode,
	nameOf
} from './hinted-items.test-helper.ts';

const corpus = fileURLToPath(new URL('../../../../inputs/builds', import.meta.url));

/** The id of an entry of a build: a string, or the `id` of an object. */
function idOf(entry: unknown): string | undefined {
	if (typeof entry === 'string') {
		return entry;
	}
	if (typeof entry === 'object' && entry !== null && 'id' in entry) {
		return typeof entry.id === 'string' ? entry.id : undefined;
	}
	return undefined;
}

/** The ids of the gems of a build, its skills and their supports. */
function gemIds(build: { skills?: unknown }): string[] {
	const skills = Array.isArray(build.skills) ? build.skills : [];
	return skills.flatMap((skill: unknown) => {
		const supports =
			typeof skill === 'object' && skill !== null && 'support_skills' in skill
				? skill.support_skills
				: [];
		return [skill, ...(Array.isArray(supports) ? supports : [])].flatMap(
			(entry) => idOf(entry) ?? []
		);
	});
}

/**
 * The 21 references of the corpus the game data don't have (docs/build-files-in-the-wild.md,
 * measured on 2026-11-16): a file written by hand and two test files, with the wrong folder
 * (`Gem/` for `Gems/`, or the other way) or a gem that doesn't exist; in the order of the files.
 */
const MISSES = [
	'companion-fixture-deadeye.build: Metadata/Items/Gems/SkillGemIceShot',
	'companion-fixture-deadeye.build: Metadata/Items/Gems/SkillGemDoesNotExistFixture',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemBrink',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gem/SkillGemRollingSlam',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemBrink',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gem/SkillGemBoneshatter',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SkillGemShieldWall',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemMagnifiedEffectThree',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemImpale',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemHeft',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemRagingCry',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemTireless',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemMagnifiedEffectThree',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SkillGemFortifyingCry',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemRagingCry',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemHeft',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemMagnifiedEffectThree',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SkillGemWarBanner',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SupportGemMagnifiedEffectThree',
	'ferox-shield-wall-leveling.build: Metadata/Items/Gems/SkillGemScavengedPlating',
	'pobr-writer-fixture.build: Metadata/Items/Gem/SupportGemFastForward'
];

/** The names of the files of the builds of the corpus, sorted. */
function corpusFileNames(): string[] {
	return readdirSync(corpus)
		.filter((name) => name.endsWith('.build'))
		.sort();
}

/**
 * The names of the items the hints of the corpus name that the game data don't know, the free
 * texts of their authors, with how many hints name each (docs/game-data.md).
 */
const UNKNOWN_ITEMS = {
	'(nothing)': 1,
	'Any Amulet': 2,
	'Any Belt': 2,
	'Any Ring': 4,
	'Any Two Handed Mace': 2,
	'Any evasion body armour': 1,
	Armour: 8,
	'Author stages: 1-5 opening': 2,
	'Author stages: 1-5 opening; 6-13 Essence Drain': 3,
	'Author stages: 1-5 opening; 6-13 Essence Drain; 14-19 Ember Fusillade': 1,
	'Author stages: 14-19 Ember Fusillade': 3,
	'Author stages: 6-13 Essence Drain; 14-19 Ember Fusillade': 2,
	'Choose a bow': 1,
	'Drop Talisman and lock Bow + Quiver on both slots': 2,
	'Flask upgrade lvl 10, 16, 23, 30, 40, 50, 60': 2,
	'Get a low level Changeling or Nettle Talisman for pounce.': 1,
	'Get lvl 5 Shortbow at Red Vale - Trans + Aug': 1,
	'Look for lvl 33 Dualstring or Cultist Bow - Craft 2 sockets + 6 mod': 1,
	'Look for lvl 46 Artillery Bow - Craft 2 sockets + 6 mod': 1,
	'Movement speed tiers:': 1,
	Quiver: 1,
	// A test file of a tool that writes its line breaks as « \n » (specs.md, Inventory).
	'Ring (Iron Ring)\\nStat Priority\\n1. +# to maximum Life\\n2. Cold Resistance\\n3. Attack Speed': 1,
	'T1 | 80 | 55-60%': 1
};

/**
 * The builds of the corpus, by file name. Read by the tests themselves: the body of a `describe`
 * runs even when it is skipped, and the corpus isn't there in the CI.
 */
function corpusBuilds(): { name: string; build: { ascendancy?: unknown; skills?: unknown } }[] {
	return corpusFileNames().map((name) => ({
		name,
		// Some tools write a byte order mark before the JSON.
		build: JSON.parse(readFileSync(path.join(corpus, name), 'utf8').replace(/^\uFEFF/, '')) as {
			ascendancy?: unknown;
			skills?: unknown;
		}
	}));
}

describe.skipIf(!existsSync(corpus))('the corpus', () => {
	it('holds builds to look up', () => {
		expect(corpusBuilds().length).toBeGreaterThan(30);
	});

	it('finds every gem and every ascendancy of the corpus in the game data, but its 21 misses', async () => {
		const data = await loadGameData();
		const unknown = corpusBuilds().flatMap(({ name, build }) => [
			...gemIds(build)
				.filter((id) => data.gem(id) === undefined)
				.map((id) => `${name}: ${id}`),
			...(typeof build.ascendancy === 'string' && data.ascendancy(build.ascendancy) === undefined
				? [`${name}: ${build.ascendancy}`]
				: [])
		]);
		expect(unknown).toEqual(MISSES);
	});

	it('finds the items the hints of the corpus name in the game data, but the free texts', async () => {
		loadCoreInNode();
		const data = await loadGameData();
		let hints = 0;
		let knownUniques = 0;
		let knownBases = 0;
		let uniquesWithTheirTooltip = 0;
		const unknown = new Map<string, number>();
		for (const name of corpusFileNames()) {
			const bytes = readFileSync(path.join(corpus, name));
			for (const item of hintedItemsOf(bytes, data.charms)) {
				hints += 1;
				const found = data.item(item);
				if (found === undefined) {
					unknown.set(nameOf(item), (unknown.get(nameOf(item)) ?? 0) + 1);
				} else if (found.foundIn === 'uniques') {
					knownUniques += 1;
					uniquesWithTheirTooltip += found.unique.tooltip === undefined ? 0 : 1;
				} else {
					knownBases += 1;
				}
			}
		}
		// Measured on 2026-12-02, on the 32 files of 2026-11-16 and the game data of 0.5.5.10:
		// each hint once over its levels (326 entries, the same item set on its slot by two
		// entries once, as the two flasks of a guide of Mobalytics that start with the same
		// line), every unique, with its tooltip from Path of Building, and every base but the
		// free texts of their authors, each by the name the page shows, with how many hints
		// name it.
		expect({ hints, knownUniques, knownBases, uniquesWithTheirTooltip }).toEqual({
			hints: 321,
			knownUniques: 37,
			knownBases: 240,
			uniquesWithTheirTooltip: 37
		});
		expect(Object.fromEntries(unknown)).toEqual(UNKNOWN_ITEMS);
	});

	it('places the charms of Trinket1 among the charms, with the charms of the game data', async () => {
		loadCoreInNode();
		const data = await loadGameData();
		const trinkets = new Set<string>();
		const cellsOfTwoHints = new Set<string>();
		for (const name of corpusFileNames()) {
			const bytes = readFileSync(path.join(corpus, name));
			for (const { cell } of cellsOfEveryLevel(bytes, data.charms)) {
				const { slot, column, row } = cell.cell;
				const hints = [cell.shown, ...cell.others];
				for (const { onSlot } of hints.filter(({ onSlot }) => onSlot.slot === 'Trinket1')) {
					trinkets.add(`${name}: ${nameOf(onSlot.item)} in ${slot} ${column}, ${row}`);
				}
				if (cell.others.length > 0) {
					cellsOfTwoHints.add(
						`${name}: ${slot} ${hints.map(({ onSlot }) => nameOf(onSlot.item)).join(' | ')}`
					);
				}
			}
		}
		// Measured on 2026-12-02 (specs.md, Inventory): the 7 hints of Trinket1, in the two builds
		// of Maxroll (a Thawing Charm written twice), all among the charms, cells 0 to 2; and the
		// cells of two hints at a level, the 3 of the campaign of poe2-tools, none of a charm moved.
		const amazon = 'maxroll-aer0-ice-shot-amazon.build';
		const gemling = 'maxroll-cptn-garbage-flameblast-gemling-mapping.build';
		expect([...trinkets]).toEqual([
			`${amazon}: Thawing Charm in Charm1 0, 0`,
			`${amazon}: Stone Charm in Charm1 1, 0`,
			`${amazon}: Valako's Roar in Charm1 2, 0`,
			`${gemling}: Forsaken Bangle in Charm1 2, 0`,
			`${gemling}: Rite of Passage in Charm1 1, 0`,
			`${gemling}: Stone Charm in Charm1 0, 0`
		]);
		const campaign = 'poe2-tools-fubgun-ice-shot-campaign.build';
		expect([...cellsOfTwoHints]).toEqual([
			`${campaign}: Offhand1 Quiver | (nothing)`,
			`${campaign}: Weapon1 Look for lvl 33 Dualstring or Cultist Bow - Craft 2 sockets + 6 mod | Get lvl 5 Shortbow at Red Vale - Trans + Aug`,
			`${campaign}: Weapon2 Drop Talisman and lock Bow + Quiver on both slots | Get a low level Changeling or Nettle Talisman for pounce.`
		]);
	});
});
