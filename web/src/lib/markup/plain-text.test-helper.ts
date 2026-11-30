// An author's text without markup, as the core reads it, for the tests.

import type { MarkupStyle, MarkupText } from '#lib/core.ts';

/** The style of a piece written without markup: that of the text around it. */
export const PLAIN_STYLE: MarkupStyle = {
	isBold: false,
	isItalic: false,
	isUnderlined: false,
	size: undefined,
	colour: undefined
};

/** The text of an author written without markup: one piece in the style of the text around it. */
export function plainText(text: string): MarkupText {
	return { pieces: [{ kind: 'text', text, style: PLAIN_STYLE }], isCut: false };
}
