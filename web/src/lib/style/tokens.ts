// The tokens of the style (tokens.css) read in a script, where a style sheet can't use them: a
// colour or a curve given to the Web Animations, which take a value, not a custom property.

/** The value of a token of the style where an element is, such as `--accent`. */
export function tokenAt(element: Element, name: string): string {
	return getComputedStyle(element).getPropertyValue(name).trim();
}
