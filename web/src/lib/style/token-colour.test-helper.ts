// The colour of a token of the style, for the browser tests that compare a colour drawn with it.

/** The colour of this token of the style (`--accent`), as the browser computes it. */
export function tokenColour(token: string): string {
	const probe = document.createElement('div');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
}
