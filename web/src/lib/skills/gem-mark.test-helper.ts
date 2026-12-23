// The mark of a gem a browser test finds in what it drew (GemMark.svelte), in words it compares.

/**
 * The mark of a gem inside `place`, in words: `icon <file>` for the icon of the game, the name of
 * its file without its folder; `hexagon` or `square-on-its-tip` for a shape; `?` for a gem the
 * game data don't know; `none` without a mark.
 */
export function gemMarkIn(place: Element | null | undefined): string {
	const icon = place?.querySelector('img.gem-icon')?.getAttribute('src');
	if (icon !== null && icon !== undefined) {
		return `icon ${icon.split('/').at(-1) ?? ''}`;
	}
	const shape = place?.querySelector('svg.gem-mark')?.getAttribute('data-shape');
	if (shape !== null && shape !== undefined) {
		return shape;
	}
	const isUnknown =
		place?.querySelector('.unknown-mark') !== null && place !== null && place !== undefined;
	return isUnknown ? '?' : 'none';
}
