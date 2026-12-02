// The texts of the game as the page shows them: RePoE writes them with the links of the game.

/**
 * The words of a text of the game without its links: `[Ref|Words]` gives Words, `[Words]` Words;
 * its line breaks as `\n`, without the spaces around it.
 */
export function gameWords(text: string): string {
	return text
		.replace(/\[([^\]|]*)\|([^\]]*)\]|\[([^\]]*)\]/g, (_, _ref, words, alone) => words ?? alone)
		.replace(/\r\n?/g, '\n')
		.trim();
}
