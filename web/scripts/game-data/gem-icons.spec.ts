import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Gem } from '#lib/game-data/format.ts';
import {
	GemIconSources,
	gemIconFile,
	gemIconSource,
	withoutMissingIcons,
	writeGemIcons
} from './gem-icons.ts';
import { Downloads, repoeFile } from './sources.ts';

describe('gemIconFile', () => {
	it('names an icon after its path under SkillIcons, a skill apart from a support', () => {
		expect([
			gemIconFile('Art/2DArt/SkillIcons/4k/SorceressSpark.dds'),
			gemIconFile('Art/2DArt/SkillIcons/Support/4k/AcrimonySupport.dds')
		]).toEqual(['4k-sorceressspark.webp', 'support-4k-acrimonysupport.webp']);
	});

	it('names an icon elsewhere after its whole path, in letters, digits and hyphens only', () => {
		expect(gemIconFile('Art/2DArt/BuffIcons/4k/consecrated.dds')).toBe(
			'art-2dart-bufficons-4k-consecrated.webp'
		);
		expect(gemIconFile('Art/2DArt/SkillIcons/4k/Walker of the Wilds (II).DDS')).toBe(
			'4k-walker-of-the-wilds-ii.webp'
		);
	});
});

it('reads the icon of a path of the game as the WebP RePoE serves beside it', () => {
	expect(gemIconSource('Art/2DArt/SkillIcons/4k/SorceressSpark.dds')).toBe(
		'Art/2DArt/SkillIcons/4k/SorceressSpark.webp'
	);
});

describe('GemIconSources', () => {
	it('keeps one file for an icon several gems share, sorted by name', () => {
		const sources = new GemIconSources();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Arc.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		expect(sources.entries()).toEqual([
			['4k-arc.webp', 'Art/2DArt/SkillIcons/4k/Arc.webp'],
			['4k-spark.webp', 'Art/2DArt/SkillIcons/4k/Spark.webp']
		]);
	});

	it('stops on two paths that would give the same name, rather than swap their icons', () => {
		const sources = new GemIconSources();
		sources.add('Art/2DArt/SkillIcons/4k/Ice-Nova.dds');
		expect(() => sources.add('Art/2DArt/SkillIcons/4k/Ice Nova.dds')).toThrow(
			'the icons Art/2DArt/SkillIcons/4k/Ice-Nova.webp and Art/2DArt/SkillIcons/4k/Ice Nova.webp would both be named 4k-ice-nova.webp'
		);
	});
});

describe('writeGemIcons', () => {
	const folders: string[] = [];
	afterEach(async () => {
		vi.unstubAllGlobals();
		await Promise.all(folders.map((folder) => rm(folder, { recursive: true, force: true })));
	});

	async function temporaryFolder(): Promise<string> {
		const folder = await mkdtemp(path.join(os.tmpdir(), 'pathweaver-gem-icons-'));
		folders.push(folder);
		return folder;
	}

	it('copies the icons RePoE serves into an emptied folder, and names those it does not', async () => {
		const cache = await temporaryFolder();
		const target = await temporaryFolder();
		await writeFile(path.join(target, 'stale.webp'), 'an icon of the previous run');
		const served = repoeFile('Art/2DArt/SkillIcons/4k/Spark.webp');
		await writeFile(path.join(cache, served.name), 'the icon of Spark');
		const fetched = vi.fn(() => Promise.resolve(new Response(null, { status: 404 })));
		vi.stubGlobal('fetch', fetched);

		const sources = new GemIconSources();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		sources.add('Art/2DArt/SkillIcons/4k/Missing.dds');
		const missing = await writeGemIcons(new Downloads(cache), sources, target);

		expect(missing).toEqual(new Set(['4k-missing.webp']));
		expect(await readdir(target)).toEqual(['4k-spark.webp']);
		expect(await readFile(path.join(target, '4k-spark.webp'), 'utf8')).toBe('the icon of Spark');
		expect(fetched).toHaveBeenCalledOnce();
	});

	it('stops on a failure of RePoE other than a file it does not serve', async () => {
		vi.stubGlobal('fetch', () =>
			Promise.resolve(new Response(null, { status: 503, statusText: 'Service Unavailable' }))
		);
		const sources = new GemIconSources();
		sources.add('Art/2DArt/SkillIcons/4k/Spark.dds');
		await expect(
			writeGemIcons(new Downloads(await temporaryFolder()), sources, await temporaryFolder())
		).rejects.toThrow(': 503 Service Unavailable');
	});
});

it('takes off the gems the icons RePoE does not serve, and only those', () => {
	const gem: Gem = { name: 'Spark', kind: 'skill', attributes: ['intelligence'], tags: [] };
	expect(
		withoutMissingIcons(
			{ a: { ...gem, icon: '4k-spark.webp' }, b: { ...gem, icon: '4k-missing.webp' }, c: gem },
			new Set(['4k-missing.webp'])
		)
	).toEqual({ a: { ...gem, icon: '4k-spark.webp' }, b: gem, c: gem });
});
