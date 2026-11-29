// An author's text without markup, as the core reads it, for the tests.

import type { MarkupText } from '#lib/core.ts';

/** The text of an author written without markup: one piece in the style of the text around it. */
export function plainText(text: string): MarkupText {
	const style = {
		isBold: false,
		isItalic: false,
		isUnderlined: false,
		size: undefined,
		colour: undefined
	};
	return { pieces: [{ kind: 'text', text, style }], isCut: false };
}
