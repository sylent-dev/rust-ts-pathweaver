// The colour of a token of the style, for the browser tests that compare a colour drawn with it.

/**
 * The colour of this token of the style (`--accent`), as the browser computes it. A token missing
 * from the style throws: the colour it falls back to, inherited, is the colour of the element
 * compared too, which would pass for it.
 */
export function tokenColour(token: string): string {
	if (getComputedStyle(document.documentElement).getPropertyValue(token).trim() === '') {
		throw new Error(`no token ${token} in the style`);
	}
	const probe = document.createElement('div');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}
