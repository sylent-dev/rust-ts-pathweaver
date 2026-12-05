// The classes of the tree export of Grinding Gear Games (docs/game-data.md): `data.json` lists
// them with their ascendancies and, for some, the passives they have in place of others
// (`overridePairs`: the key of a node, then the key of an entry of `skillOverrides`, another
// passive at the place of the first); the node of a start lists the classes it starts.

import { convertAscendancies } from './ascendancies.ts';
import {
	arrayAt,
	type JsonObject,
	numberAt,
	objectAt,
	ShapeError,
	stringAt
} from './json-shape.ts';
import { type ExportNodes, nodeKeyAt, type PassiveNode } from './tree-nodes.ts';

/** A passive a class has in place of another: the node replaced, and the entry that replaces it. */
export interface ClassReplacement {
	replaced: PassiveNode;
	/** An entry of `skillOverrides`, written as a node: its id, its name, its stats, its flags. */
	replacement: PassiveNode;
}

/** A class a build can be of, one with an ascendancy that has a name. */
export interface ExportClass {
	name: string;
	/** The id of the passive it starts from. */
	startId: string;
	/** The ids of its ascendancies with a name, in the order of the export. */
	ascendancyIds: string[];
	replacements: ClassReplacement[];
}

/** The classes of the export, and the count of the pairs of `overridePairs` left out. */
export interface ReadClasses {
	classes: ExportClass[];
	/** The pairs that name a node the export doesn't have (two of the Druid at 0.5.5). */
	replacementOfNoNodeCount: number;
}

/**
 * The id of the passive each class starts from, by the index of the class in `tree.classes`: the
 * node of a start lists its classes by that index (`classStartIndex`), two for each start.
 */
function startIdByClassIndex(
	classCount: number,
	passiveNodes: ReadonlyMap<string, PassiveNode>
): Map<number, string> {
	const startIds = new Map<number, string>();
	for (const { id, entry, place } of passiveNodes.values()) {
		if (entry.classStartIndex === undefined) {
			continue;
		}
		arrayAt(entry.classStartIndex, `${place}.classStartIndex`).forEach((classIndexEntry, index) => {
			const indexPlace = `${place}.classStartIndex[${index}]`;
			const classIndex = numberAt(classIndexEntry, indexPlace);
			if (!Number.isInteger(classIndex) || classIndex < 0 || classIndex >= classCount) {
				throw new ShapeError(indexPlace, 'the index of a class');
			}
			startIds.set(classIndex, id);
		});
	}
	return startIds;
}

/** What reading the replacements of a class needs of the export. */
interface ReplacementSources {
	exportNodes: ExportNodes;
	/** `tree.skillOverrides`, the passives that replace others, by a key of their own. */
	overrides: JsonObject;
	/** The ids of the nodes a build can name, which the id of a replacement must not be. */
	passiveIds: ReadonlySet<string>;
}

/**
 * The passive that replaces another, from the entry of `skillOverrides` a pair names. Its id is
 * that of no node: the texts of the passives are found by id, those that replace with them.
 */
function replacementAt(
	overrideKeyEntry: unknown,
	pairPlace: string,
	{ overrides, passiveIds }: ReplacementSources
): PassiveNode {
	const overrideKey = nodeKeyAt(overrideKeyEntry, pairPlace);
	if (!Object.hasOwn(overrides, overrideKey)) {
		throw new ShapeError(pairPlace, 'the key of an entry of tree.skillOverrides');
	}
	const place = `tree.skillOverrides.${overrideKey}`;
	const entry = objectAt(overrides[overrideKey], place);
	const id = stringAt(entry.id, `${place}.id`);
	if (passiveIds.has(id)) {
		throw new ShapeError(`${place}.id`, 'an id no node has');
	}
	return { id, entry, place };
}

/**
 * The passives a class has in place of others (`overridePairs`, an object, or an empty array or
 * nothing for a class without one), and the count of its pairs that name a node the export
 * doesn't have, left out. A pair on a node no build can name stops the script.
 */
function replacementsAt(
	overridePairs: unknown,
	place: string,
	sources: ReplacementSources
): { replacements: ClassReplacement[]; replacementOfNoNodeCount: number } {
	const replacements: ClassReplacement[] = [];
	let replacementOfNoNodeCount = 0;
	if (overridePairs === undefined || overridePairs === null) {
		return { replacements, replacementOfNoNodeCount };
	}
	if (Array.isArray(overridePairs)) {
		if (overridePairs.length > 0) {
			throw new ShapeError(place, 'an object, or an empty array');
		}
		return { replacements, replacementOfNoNodeCount };
	}
	const { nodes, passiveNodes } = sources.exportNodes;
	for (const [nodeKey, overrideKeyEntry] of Object.entries(objectAt(overridePairs, place))) {
		const pairPlace = `${place}.${nodeKey}`;
		if (!Object.hasOwn(nodes, nodeKey)) {
			replacementOfNoNodeCount += 1;
			continue;
		}
		const replaced = passiveNodes.get(nodeKey);
		if (replaced === undefined) {
			throw new ShapeError(pairPlace, 'the key of a node a build can name');
		}
		replacements.push({
			replaced,
			replacement: replacementAt(overrideKeyEntry, pairPlace, sources)
		});
	}
	return { replacements, replacementOfNoNodeCount };
}

/**
 * The classes of the export a build can be of, those with an ascendancy that has a name, in the
 * order of the export: a build file names its ascendancy alone, so a class without one (the
 * Marauder, the Duelist, the Shadow and the Templar at 0.5.5) is the class of no build.
 */
export function readClasses(tree: JsonObject, exportNodes: ExportNodes): ReadClasses {
	const classEntries = arrayAt(tree.classes, 'tree.classes');
	const startIds = startIdByClassIndex(classEntries.length, exportNodes.passiveNodes);
	const ascendancyIdsByClassName = Map.groupBy(
		Object.entries(convertAscendancies(tree).ascendancies),
		([, ascendancy]) => ascendancy.characterClass
	);
	const sources: ReplacementSources = {
		exportNodes,
		overrides: objectAt(tree.skillOverrides ?? {}, 'tree.skillOverrides'),
		passiveIds: new Set([...exportNodes.passiveNodes.values()].map((node) => node.id))
	};
	const classes: ExportClass[] = [];
	let replacementOfNoNodeCount = 0;
	classEntries.forEach((classEntry, classIndex) => {
		const place = `tree.classes[${classIndex}]`;
		const characterClass = objectAt(classEntry, place);
		const name = stringAt(characterClass.name, `${place}.name`);
		const ascendancies = ascendancyIdsByClassName.get(name);
		if (ascendancies === undefined) {
			return;
		}
		const startId = startIds.get(classIndex);
		if (startId === undefined) {
			throw new ShapeError(`the class ${name}`, 'a node that starts it');
		}
		const readReplacements = replacementsAt(
			characterClass.overridePairs,
			`${place}.overridePairs`,
			sources
		);
		classes.push({
			name,
			startId,
			ascendancyIds: ascendancies.map(([id]) => id),
			replacements: readReplacements.replacements
		});
		replacementOfNoNodeCount += readReplacements.replacementOfNoNodeCount;
	});
	return { classes, replacementOfNoNodeCount };
}
