import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Gem } from '#lib/game-data/format.ts';
import { artFileName, artSource, withoutMissingArt, writeArtFiles } from './game-art.ts';
import { gemIcons } from './gem-icons.ts';
import { Downloads, repoeFile } from './sources.ts';

it('reads the art of a path of the game as the WebP RePoE serves beside it', () => {
	expect(artSource('Art/2DArt/SkillIcons/4k/SorceressSpark.dds')).toBe(
		'Art/2DArt/SkillIcons/4k/SorceressSpark.webp'
	);
});

it('names the art after its path under its folder, or after its whole path elsewhere', () => {
	expect([
		artFileName('Art/2DItems/Armours/Helmets/Basetypes/HelmetStr01.dds', '2DItems/'),
		artFileName('Art/2DArt/BuffIcons/4k/consecrated.dds', '2DItems/')
	]).toEqual([
		'armours-helmets-basetypes-helmetstr01.webp',
		'art-2dart-bufficons-4k-consecrated.webp'
	]);
});

it('names the art in letters, digits and hyphens only, its extension in any case', () => {
	expect(artFileName('Art/2DArt/SkillIcons/4k/Walker of the Wilds (II).DDS', 'SkillIcons/')).toBe(
		'4k-walker-of-the-wilds-ii.webp'
	);
});

describe('ArtFiles', () => {
	it('keeps one file for an art several entries share, sorted by name', () => {
		const sources = gemIcons();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Arc.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		expect(sources.entries()).toEqual([
			['4k-arc.webp', 'Art/2DArt/SkillIcons/4k/Arc.webp'],
			['4k-spark.webp', 'Art/2DArt/SkillIcons/4k/Spark.webp']
		]);
	});

	it('stops on two paths that would give the same name, rather than swap their art', () => {
		const sources = gemIcons();
		sources.add('Art/2DArt/SkillIcons/4k/Ice-Nova.dds');
		expect(() => sources.add('Art/2DArt/SkillIcons/4k/Ice Nova.dds')).toThrow(
			'the art Art/2DArt/SkillIcons/4k/Ice-Nova.webp and Art/2DArt/SkillIcons/4k/Ice Nova.webp would both be named 4k-ice-nova.webp'
		);
	});
});

describe('writeArtFiles', () => {
	const folders: string[] = [];
	afterEach(async () => {
		vi.unstubAllGlobals();
		await Promise.all(folders.map((folder) => rm(folder, { recursive: true, force: true })));
	});

	async function temporaryFolder(): Promise<string> {
		const folder = await mkdtemp(path.join(os.tmpdir(), 'pathweaver-game-art-'));
		folders.push(folder);
		return folder;
	}

	it('copies every file, more of them than the downloads at once', async () => {
		const cache = await temporaryFolder();
		const target = await temporaryFolder();
		const sources = gemIcons();
		const names = Array.from({ length: 20 }, (_, index) => `Skill${String(index)}`);
		for (const name of names) {
			sources.add(`Art/2DArt/SkillIcons/4k/${name}.dds`);
			await writeFile(
				path.join(cache, repoeFile(`Art/2DArt/SkillIcons/4k/${name}.webp`).name),
				name
			);
		}

		expect(await writeArtFiles(new Downloads(cache), sources, target)).toEqual(new Set());
		expect((await readdir(target)).sort()).toEqual(
			names.map((name) => `4k-${name.toLowerCase()}.webp`).sort()
		);
	});

	it('copies the files RePoE serves into an emptied folder, and names those it does not', async () => {
		const cache = await temporaryFolder();
		const target = await temporaryFolder();
		await writeFile(path.join(target, 'stale.webp'), 'an icon of the previous run');
		const served = repoeFile('Art/2DArt/SkillIcons/4k/Spark.webp');
		await writeFile(path.join(cache, served.name), 'the icon of Spark');
		const fetched = vi.fn(() => Promise.resolve(new Response(null, { status: 404 })));
		vi.stubGlobal('fetch', fetched);

		const sources = gemIcons();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Missing.dds');
		const missing = await writeArtFiles(new Downloads(cache), sources, target);

		expect(missing).toEqual(new Set(['4k-missing.webp']));
		expect(await readdir(target)).toEqual(['4k-spark.webp']);
		expect(await readFile(path.join(target, '4k-spark.webp'), 'utf8')).toBe('the icon of Spark');
		expect(fetched).toHaveBeenCalledOnce();
	});

	it('stops on a failure of RePoE other than a file it does not serve, the folder left as it was', async () => {
		vi.stubGlobal('fetch', () =>
			Promise.resolve(new Response(null, { status: 503, statusText: 'Service Unavailable' }))
		);
		const target = await temporaryFolder();
		await writeFile(path.join(target, '4k-spark.webp'), 'the icon of the previous run');
		const sources = gemIcons();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');

		await expect(
			writeArtFiles(new Downloads(await temporaryFolder()), sources, target)
		).rejects.toThrow(': 503 Service Unavailable');
		expect(await readdir(target)).toEqual(['4k-spark.webp']);
	});
});

it('takes off the entries the art RePoE does not serve, and only those', () => {
	const gem: Gem = { name: 'Spark', kind: 'skill', attributes: ['intelligence'], tags: [] };
	expect(
		withoutMissingArt(
			{ a: { ...gem, icon: '4k-spark.webp' }, b: { ...gem, icon: '4k-missing.webp' }, c: gem },
			'icon',
			new Set(['4k-missing.webp'])
		)
	).toEqual({ a: { ...gem, icon: '4k-spark.webp' }, b: gem, c: gem });
});
