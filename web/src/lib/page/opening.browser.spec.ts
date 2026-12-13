// The files the page opens, dropped or chosen, in a real browser, the core loaded.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { library, type LastVisitOpenBuild } from '#lib/library/library.ts';
import { libraryRows } from '#lib/library/library-rows.svelte.ts';
import { type LibraryBuild, openIndexedDbStorage } from '#lib/library/library-storage.ts';
import { resetPageState } from './page-state.test-helper.ts';
import { openBuilds } from './open-builds.svelte.ts';
import { Opening } from './opening.svelte.ts';
import { popup } from './popup.svelte.ts';
import { statsPanel } from './stats-panel.svelte.ts';
import { NOT_TEXT_FILE } from './dropped-files.test-helper.ts';

/** A file of this text. */
function fileOf(name: string, text: string): File {
	return new File([text], name, { type: 'application/json' });
}

const buildA = fileOf('a.build', '{ "name": "A" }');
const buildB = fileOf('b.build', '{ "name": "B" }');

afterEach(async () => {
	await resetPageState();
	vi.restoreAllMocks();
});

describe('the files opened', () => {
	it('close the menu open when a build opens, not when every file is refused', async () => {
		const opening = new Opening();
		popup.toggle('builds-menu');

		await opening.open([NOT_TEXT_FILE]);
		const afterRefused = popup.openName;
		await opening.open([buildA]);

		expect([afterRefused, popup.openName]).toEqual(['builds-menu', undefined]);
	});

	it('close the panel of the stats when a build opens, dropped or pasted', async () => {
		const opening = new Opening();
		statsPanel.toggle();
		await opening.open([NOT_TEXT_FILE]);
		const afterRefused = statsPanel.isOpen;
		await opening.open([buildA]);
		const afterDropped = statsPanel.isOpen;
		statsPanel.toggle();
		await opening.openText('{ "name": "B" }');
		expect([afterRefused, afterDropped, statsPanel.isOpen]).toEqual([true, false, false]);
	});

	it('keep each file refused with its reason, the others opened', async () => {
		const opening = new Opening();

		await opening.open([NOT_TEXT_FILE, buildA]);

		expect(openBuilds.current?.name).toBe('A');
		expect(opening.refused).toEqual([
			{ kind: 'refused', fileName: 'passive-tree.png', refusal: { reason: 'notText' } }
		]);
	});

	it('forget the files refused once their notice is closed', async () => {
		const opening = new Opening();
		await opening.open([NOT_TEXT_FILE]);

		opening.dismissRefused();

		expect([opening.refused, opening.refusedOnFirstVisit]).toEqual([[], []]);
	});

	it('say the files refused all refused only when none of them opened, no build open', async () => {
		const opening = new Opening();
		const notJson = fileOf('notes.txt', 'Act 1');

		await opening.open([NOT_TEXT_FILE, notJson]);
		const onFirstVisit = opening.refusedOnFirstVisit;
		await opening.open([NOT_TEXT_FILE, buildA]);
		const withABuild = opening.refusedOnFirstVisit;
		await opening.open([notJson]);

		expect([onFirstVisit, withABuild, opening.refusedOnFirstVisit, opening.refused]).toEqual([
			[
				{ kind: 'refused', fileName: 'passive-tree.png', refusal: { reason: 'notText' } },
				{
					kind: 'refused',
					fileName: 'notes.txt',
					refusal: { reason: 'notJson', line: 1, excerpt: 'Act 1' }
				}
			],
			[],
			[],
			[
				{
					kind: 'refused',
					fileName: 'notes.txt',
					refusal: { reason: 'notJson', line: 1, excerpt: 'Act 1' }
				}
			]
		]);
	});

	it('forget the files refused before a build pasted, and keep them before a text refused', async () => {
		const opening = new Opening();
		await opening.open([NOT_TEXT_FILE]);

		expect(await opening.openText('{ "name": "Not')).toEqual({
			reason: 'notJson',
			line: 1,
			excerpt: '{ "name": "Not'
		});
		expect(opening.refusedOnFirstVisit).toHaveLength(1);

		expect(await opening.openText('{ "name": "Pasted" }')).toBeUndefined();
		expect(openBuilds.current?.name).toBe('Pasted');
		expect(opening.refused).toEqual([]);
		expect(opening.refusedOnFirstVisit).toEqual([]);
	});

	it('forget the files refused before them', async () => {
		const opening = new Opening();
		await opening.open([NOT_TEXT_FILE]);

		await opening.open([buildA]);

		expect(opening.refused).toEqual([]);
		expect(opening.refusedOnFirstVisit).toEqual([]);
	});

	it('open after the files given before them, however long those take to read', async () => {
		const opening = new Opening();
		const slow = fileOf('slow.build', '{ "name": "Slow" }');
		const bytes = await slow.arrayBuffer();
		let readSlow: (bytes: ArrayBuffer) => void = () => {};
		vi.spyOn(slow, 'arrayBuffer').mockReturnValue(
			new Promise((resolve) => {
				readSlow = resolve;
			})
		);

		const first = opening.open([slow, NOT_TEXT_FILE]);
		const second = opening.open([buildB]);
		await new Promise((resolve) => setTimeout(resolve, 50));
		readSlow(bytes);
		await Promise.all([first, second]);

		expect(openBuilds.all.map((build) => build.name)).toEqual(['Slow', 'B']);
		expect(openBuilds.current?.name).toBe('B');
		expect(opening.refused).toEqual([]);
	});

	it('write why to the console when the files can’t be read, and open the next ones', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const opening = new Opening();
		const broken = fileOf('broken.build', '{ "name": "Broken" }');
		Object.defineProperty(broken, 'size', {
			get: () => {
				throw new Error('No size');
			}
		});

		await opening.open([broken]);
		await opening.open([buildA]);

		expect(error).toHaveBeenCalledWith('opening: the files could not be opened', expect.any(Error));
		expect(openBuilds.current?.name).toBe('A');
	});

	it('open the next files after a failure while the files before opened', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const opening = new Opening();
		vi.spyOn(openBuilds, 'open').mockImplementationOnce(() => {
			throw new Error('A bug elsewhere');
		});

		await opening.open([buildA]);
		await opening.open([buildB]);

		expect(openBuilds.current?.name).toBe('B');
	});
});

describe('the builds opened', () => {
	/** The build of the library of the build shown, once the library has stored it. */
	async function storedOfShown(): Promise<LibraryBuild | undefined> {
		await library.written();
		const contentKey = openBuilds.current?.contentKey ?? '';
		return (await openIndexedDbStorage()).readBuild(contentKey);
	}

	it('join the library, their files as they were opened, at that time', async () => {
		vi.spyOn(Date, 'now').mockReturnValue(5_000);
		const opening = new Opening();
		const text = '{\n\t"name": "A",\n\t"x_tool": 1\n}';

		await opening.open([NOT_TEXT_FILE, fileOf('a.build', text)]);

		expect(await storedOfShown()).toEqual({
			contentKey: openBuilds.current?.contentKey,
			bytes: new TextEncoder().encode(text),
			fileName: 'A.build',
			openedAtMs: 5_000
		});
	});

	it('get their rows in the library, a millisecond apart, the last opened first', async () => {
		vi.spyOn(Date, 'now').mockReturnValue(5_000);
		const opening = new Opening();

		await opening.open([buildA, NOT_TEXT_FILE, buildB]);

		expect(libraryRows.rows.map((row) => [row.name, row.openedAtMs])).toEqual([
			['B', 5_001],
			['A', 5_000]
		]);
	});

	it('pasted join the library too', async () => {
		vi.spyOn(Date, 'now').mockReturnValue(5_000);
		const opening = new Opening();

		await opening.openText('{"name":"Pasted"}');

		expect(await storedOfShown()).toEqual({
			contentKey: openBuilds.current?.contentKey,
			bytes: new TextEncoder().encode('{"name":"Pasted"}'),
			fileName: 'Pasted.build',
			openedAtMs: 5_000
		});
	});

	it('already open are kept opened again, their time changed, their file the one first kept', async () => {
		const now = vi.spyOn(Date, 'now').mockReturnValue(5_000);
		const opening = new Opening();
		await opening.open([buildA]);
		now.mockReturnValue(9_000);

		await opening.open([fileOf('again.build', '{"name":"A"}'), buildB]);
		openBuilds.show(openBuilds.all[0]?.contentKey ?? '');

		expect(await storedOfShown()).toEqual({
			contentKey: openBuilds.current?.contentKey,
			bytes: new TextEncoder().encode('{ "name": "A" }'),
			fileName: 'A.build',
			openedAtMs: 9_000
		});
	});
});

describe('the open builds of the last visit', () => {
	/** An open build stored, from the text of its file. */
	function stored(name: string, text: string, level: number, isShown = false): LastVisitOpenBuild {
		const file = {
			contentKey: name,
			bytes: new TextEncoder().encode(text),
			fileName: `${name}.build`,
			openedAtMs: 1_000
		};
		return { file, level, isShown };
	}

	it('open again in their order, each at its level, the one shown last shown again', async () => {
		const opening = new Opening();

		const isReopened = await opening.reopen(
			Promise.resolve([
				stored('A', '{ "name": "A" }', 12, true),
				stored('B', '{ "name": "B" }', 30)
			])
		);

		expect(openBuilds.all.map((build) => [build.name, openBuilds.levelOf(build)])).toEqual([
			['A', 12],
			['B', 30]
		]);
		expect([isReopened, openBuilds.current?.name]).toEqual([true, 'A']);
	});

	it('are none to open again when none were stored', async () => {
		const opening = new Opening();

		expect([await opening.reopen(Promise.resolve([])), openBuilds.all]).toEqual([true, []]);
	});

	it('aren’t opened again when the library couldn’t be read', async () => {
		const opening = new Opening();

		expect([await opening.reopen(Promise.resolve(undefined)), openBuilds.all]).toEqual([false, []]);
	});

	it('say they aren’t opened again on a failure, written to the console', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const failure = new Error('no tab');
		vi.spyOn(openBuilds, 'reopenAll').mockImplementation(() => {
			throw failure;
		});
		const opening = new Opening();

		expect(await opening.reopen(Promise.resolve([stored('A', '{ "name": "A" }', 12, true)]))).toBe(
			false
		);
		expect(error).toHaveBeenCalledExactlyOnceWith(
			'opening: the stored open builds could not be opened again',
			failure
		);
	});

	it('open again with none shown when none was, the library then', async () => {
		const opening = new Opening();

		await opening.reopen(
			Promise.resolve([stored('A', '{ "name": "A" }', 12), stored('B', '{ "name": "B" }', 30)])
		);

		expect([openBuilds.all.map((build) => build.name), openBuilds.current]).toEqual([
			['A', 'B'],
			undefined
		]);
	});

	it('get their rows in the library, at the time each was opened, without reading it', async () => {
		const opening = new Opening();

		await opening.reopen(
			Promise.resolve([
				stored('A', '{ "name": "A" }', 12, true),
				stored('B', '{ "name": "B" }', 30)
			])
		);

		expect(libraryRows.rows.map((row) => [row.name, row.openedAtMs]).sort()).toEqual([
			['A', 1_000],
			['B', 1_000]
		]);
		expect([libraryRows.holdsBuilds, libraryRows.count]).toEqual([true, undefined]);
	});

	it('that can no longer be read, all of them, are the first visit’s to say when the library lists none', async () => {
		const opening = new Opening();

		await opening.reopen(Promise.resolve([stored('Old', '{ "name": 7 }', 12, true)]));

		expect(opening.refusedOnFirstVisit.map((refused) => refused.fileName)).toEqual(['Old.build']);
	});

	it('aren’t opened again: the library keeps their time', async () => {
		const opening = new Opening();

		await opening.reopen(Promise.resolve([stored('A', '{ "name": "A" }', 12, true)]));
		await library.written();

		expect(
			await (await openIndexedDbStorage()).readBuild(openBuilds.current?.contentKey ?? '')
		).toBeUndefined();
	});

	it('that can no longer be read stay closed, said by the notice of the files refused', async () => {
		const opening = new Opening();

		await opening.reopen(
			Promise.resolve([
				stored('Old', '{ "name": 7 }', 12, true),
				stored('B', '{ "name": "B" }', 30)
			])
		);

		expect([openBuilds.all.map((build) => build.name), openBuilds.current]).toEqual([
			['B'],
			undefined
		]);
		expect(opening.refusedOnFirstVisit).toEqual([]);
		expect(opening.refused).toEqual([
			{
				kind: 'refused',
				fileName: 'Old.build',
				refusal: { reason: 'wrongValue', field: 'name' }
			}
		]);
	});

	it('open before the files dropped while they are read', async () => {
		const opening = new Opening();
		let giveStored: (stored: LastVisitOpenBuild[]) => void = () => {};
		const reopened = opening.reopen(
			new Promise((resolve) => {
				giveStored = resolve;
			})
		);
		const dropped = opening.open([buildB]);
		giveStored([stored('A', '{ "name": "A" }', 12, true)]);
		await Promise.all([reopened, dropped]);

		expect(openBuilds.all.map((build) => build.name)).toEqual(['A', 'B']);
		expect(openBuilds.current?.name).toBe('B');
	});
});
