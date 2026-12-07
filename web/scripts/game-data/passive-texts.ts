// The texts of the passives of the game data, from the tree export of Grinding Gear Games
// (docs/game-data.md): the name and the stats of each node a build can name, and of each passive a
// class or an ascendancy has in place of another, as `data.json` writes them, with the markup of
// the game.

import type { PassiveText, PassiveTexts } from '#lib/game-data/format.ts';
import { arrayAt, stringAt } from './json-shape.ts';
import type { ExportClass } from './tree-classes.ts';
import type { ExportEntry, PassiveNode } from './tree-nodes.ts';

/** The name and the stats of a node, or of an entry of `skillOverrides`, written alike. */
function textOf({ entry, place }: ExportEntry): PassiveText {
	return {
		name: stringAt(entry.name, `${place}.name`),
		stats: arrayAt(entry.stats, `${place}.stats`).map((line, index) =>
			stringAt(line, `${place}.stats[${index}]`)
		)
	};
}

/**
 * The texts of the passives of the tree export by their id: those of the nodes a build can name,
 * the passives of the passive tree (`convertPassiveTree`), and those the classes and the
 * ascendancies have in place of others, which several may share.
 */
export function convertPassiveTexts(
	passiveNodes: ReadonlyMap<string, PassiveNode>,
	classes: readonly ExportClass[]
): PassiveTexts {
	const texts: PassiveTexts = {};
	for (const node of passiveNodes.values()) {
		texts[node.id] = textOf(node);
	}
	const replacements = classes.flatMap((exportClass) => [
		...exportClass.replacements,
		...exportClass.ascendancies.flatMap((ascendancy) => ascendancy.replacements)
	]);
	for (const { replacement } of replacements) {
		texts[replacement.id] = textOf(replacement);
	}
	return texts;
}
