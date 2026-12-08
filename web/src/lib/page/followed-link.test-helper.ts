// A link of the page clicked in a browser test, its own action done, without the page of the tests
// leaving for its address, which no router of the website catches there.

import type { Locator } from 'vitest/browser';

/** Clicks a link as a user follows it: what the page does on its click runs, the page stays. */
export async function followInPlace(link: Locator): Promise<void> {
	const stay = (event: MouseEvent): void => {
		event.preventDefault();
	};
	document.addEventListener('click', stay);
	try {
		await link.click();
	} finally {
		document.removeEventListener('click', stay);
	}
}
