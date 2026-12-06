// The texts of the game as the page shows them: RePoE and the tree export write them with the
// links and the markup of the game. The converter of the game data takes them off the gems and the items
// (scripts/game-data/), the page off the passives, whose texts keep them (docs/game-data.md).

/** A tag of the markup of the game around its words, `<underline>{Words}`, without one inside. */
const MARKUP_TAG = /<[^<>{}]*>\{([^{}]*)\}/g;

/**
 * The words of a text of the game without its links nor its markup: `[Ref|Words]` gives Words,
 * `[Words]` Words, `<underline>{Words}` Words (54 stats of the passives at 0.5.5, « Grants Skill:
 * <underline>{Mirage Deadeye} »), a tag inside another taken off too; its line breaks as `\n`,
 * without the spaces around it.
 */
export function gameWords(text: string): string {
	const words = text.replace(
		/\[([^\]|]*)\|([^\]]*)\]|\[([^\]]*)\]/g,
		(_, _ref, linked, alone) => linked ?? alone
	);
	return withoutMarkupTags(words).replace(/\r\n?/g, '\n').trim();
}

/** A text without the tags of the markup of the game, from the innermost out. */
function withoutMarkupTags(text: string): string {
	const unwrapped = text.replace(MARKUP_TAG, '$1');
	return unwrapped === text ? text : withoutMarkupTags(unwrapped);
}
