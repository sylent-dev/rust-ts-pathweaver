// The texts of the passives of the game data, from the tree export of Grinding Gear Games
// (docs/game-data.md): the name and the stats of each node a build can name, and of each passive a
// class or an ascendancy has in place of another, as `data.json` writes them, with the markup of
// the game.

import type { PassiveText, PassiveTexts } from '#lib/game-data/format.ts';
import { arrayAt, objectAt, stringAt } from './json-shape.ts';
import { readClasses } from './tree-classes.ts';
import { type PassiveNode, readPassiveNodes } from './tree-nodes.ts';

/** The name and the stats of a node, or of an entry of `skillOverrides`, written alike. */
function textOf({ entry, place }: PassiveNode): PassiveText {
	return {
		name: stringAt(entry.name, `${place}.name`),
		stats: arrayAt(entry.stats, `${place}.stats`).map((line, index) =>
			stringAt(line, `${place}.stats[${index}]`)
		)
	};
}

/**
 * The texts of the passives of the tree export by their id: those of the passive tree
 * (`convertPassiveTree`), and those the classes and the ascendancies have in place of others,
 * which several may share.
 */
export function convertPassiveTexts(treeExport: unknown): PassiveTexts {
	const tree = objectAt(treeExport, 'tree');
	const nodes = objectAt(tree.nodes, 'tree.nodes');
	const { passiveNodes } = readPassiveNodes(nodes);
	const { classes } = readClasses(tree, { nodes, passiveNodes });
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
