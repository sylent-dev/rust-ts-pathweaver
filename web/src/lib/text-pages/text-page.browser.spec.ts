// A page of text in a real browser: files dropped on it go to the home page, which shows them; a
// text dragged and dropped stays on it.

import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import { mountForTest, unmountEveryComponent } from '#lib/mounted-components.test-helper.ts';
import { resetPageState } from '#lib/page/page-state.test-helper.ts';
import TextPage from './TextPage.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));

const children = createRawSnippet(() => ({ render: () => '<h1>The text</h1>' }));

beforeEach(() => {
	mountForTest(TextPage, { target: document.body, props: { children } });
	flushSync();
});

afterEach(async () => {
	unmountEveryComponent();
	await resetPageState();
	vi.mocked(goto).mockClear();
});

/** A drop on the page of what `data` carries. */
function drop(data: DataTransfer): void {
	document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: data }));
}

describe('a page of text', () => {
	it('goes to the home page with the files dropped on it, which shows them', () => {
		const data = new DataTransfer();
		data.items.add(new File(['{}'], 'Ember.build'));

		drop(data);

		expect(vi.mocked(goto).mock.calls).toEqual([['/']]);
	});

	it('stays as it is when a text is dropped on it', () => {
		const data = new DataTransfer();
		data.setData('text/plain', 'a text');

		drop(data);

		expect(vi.mocked(goto)).not.toHaveBeenCalled();
	});
});
