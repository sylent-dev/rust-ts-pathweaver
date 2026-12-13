// The colours of the tokens of the style, for the browser tests that compare a colour drawn with
// them.

/** A token missing from the style throws: what a style falls back to would pass for it. */
function checkThereIs(token: string): void {
	if (getComputedStyle(document.documentElement).getPropertyValue(token).trim() === '') {
		throw new Error(`no token ${token} in the style`);
	}
}

/**
 * The colour of this token of the style (`--accent`), as the browser computes it. A token missing
 * from the style throws: the colour it falls back to, inherited, is the colour of the element
 * compared too, which would pass for it.
 */
export function tokenColour(token: string): string {
	checkThereIs(token);
	const probe = document.createElement('div');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}

/**
 * The colour of this background (`var(--hover-tile)`), as the browser computes it. A token it
 * names missing from the style throws: the background would be transparent, as is an element
 * without one.
 */
export function backgroundOf(background: string): string {
	for (const [, token = ''] of background.matchAll(/var\((--[\w-]+)\)/g)) {
		checkThereIs(token);
	}
	const probe = document.createElement('div');
	probe.style.background = background;
	document.body.append(probe);
	const colour = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return colour;
}

/** The colour and the background of an element, as the browser computes them. */
export function looksOf(element: Element): string[] {
	const style = getComputedStyle(element);
	return [style.color, style.backgroundColor];
}
