// The file of a build to download, in a real browser, read by the real core.

import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReadBuild } from '#lib/core.ts';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { readText } from '#lib/page/read-files.ts';
import '#lib/style/tokens.css';
import BuildFile from './BuildFile.svelte';

afterEach(() => {
	unmountEveryComponent();
	vi.restoreAllMocks();
});

/**
 * A file whose bytes the core would write otherwise: its fields in an order of their own, one the
 * format doesn't name, an indentation of tabs, a name with a character Windows refuses.
 */
const FILE_TEXT =
	'{\n\t"x_tool": 1,\n\t"link": "https://example.com",\n\t"name": "Ice Shot: Campaign"\n}';

/** The build of a text, read by the core. */
async function buildOf(text: string): Promise<ReadBuild> {
	const read = await readText(text);
	if (read.kind !== 'build') {
		throw new Error('the text is a build');
	}
	return read.build;
}

/** The button of the file of a build. */
async function fileButton(text: string): Promise<HTMLButtonElement> {
	mountForTest(BuildFile, { target: document.body, props: { build: await buildOf(text) } });
	flushSync();
	const button = document.querySelector('button');
	if (button === null) {
		throw new Error('no button');
	}
	return button;
}

/** The text of the file an address of the page gives. */
async function textAt(address: string): Promise<string> {
	return (await fetch(address)).text();
}

describe('the file of a build', () => {
	it('says « Download .build » over the size of its file, its name in its tooltip', async () => {
		const button = await fileButton(FILE_TEXT);
		expect([
			button.querySelector('.words')?.textContent?.replaceAll(/\s+/g, ' ').trim(),
			button.title
		]).toEqual([`Download .build ${FILE_TEXT.length} bytes`, 'Ice Shot Campaign.build']);
	});

	it('downloads on a click the bytes of the file as it was opened, under its name', async () => {
		const clickedLinks: HTMLAnchorElement[] = [];
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement
		) {
			clickedLinks.push(this);
		});
		const button = await fileButton(FILE_TEXT);
		button.click();

		expect(clickedLinks.map((link) => link.download)).toEqual(['Ice Shot Campaign.build']);
		expect(await textAt(clickedLinks[0]?.href ?? '')).toBe(FILE_TEXT);
	});

	it('gives a drag out of the page its file, for the browsers that read it', async () => {
		const button = await fileButton(FILE_TEXT);
		const dataTransfer = new DataTransfer();
		button.dispatchEvent(new DragEvent('dragstart', { dataTransfer }));

		const [type, name, ...addressParts] = dataTransfer.getData('DownloadURL').split(':');
		expect([type, name, button.draggable]).toEqual([
			'application/octet-stream',
			'Ice Shot Campaign.build',
			true
		]);
		expect(await textAt(addressParts.join(':'))).toBe(FILE_TEXT);
	});

	it('downloads a build without a name under the words the page shows for it', async () => {
		const button = await fileButton('{ "name": " " }');
		expect(button.title).toBe('Untitled build.build');
	});
});
