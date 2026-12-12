// The classes of the tree export of Grinding Gear Games (docs/game-data.md): `data.json` lists
// them with their ascendancies and, for some classes and one ascendancy, the passives they have in
// place of others (`overridePairs`: the key of a node, then the key of an entry of
// `skillOverrides`, another passive at the place of the first); the node of a start lists the
// classes it starts.

import { isDeepStrictEqual } from 'node:util';
import { type NamedAscendancy, namedAscendanciesAt } from './ascendancies.ts';
import {
	arrayAt,
	type JsonObject,
	numberAt,
	objectAt,
	optionalStringAt,
	ShapeError,
	stringAt
} from './json-shape.ts';
import { type ExportEntry, type ExportNodes, nodeKeyAt, type PassiveNode } from './tree-nodes.ts';

/**
 * The ids of the entries of `skillOverrides` that no class, no ascendancy and no passive names
 * (0.5.5 and 1.0.0): the attribute a player chooses on an attribute passive, which a build file
 * has no field for, and what the Pathfinder has in its place. Another entry nothing names stops
 * the script: a new way of the export to say who has it, which the tree would miss.
 */
const UNPAIRED_OVERRIDE_IDS: ReadonlySet<string> = new Set([
	'generic_attribute_strength',
	'generic_attribute_dexterity',
	'generic_attribute_intelligence_',
	'pathfinder_alternate_generic_attribute_damage',
	'pathfinder_alternate_generic_attribute_defences',
	'pathfinder_alternate_generic_attribute_cost_efficiency'
]);

/**
 * Whether the id of an entry of `skillOverrides` is that of a passive a class without an
 * ascendancy has in place of another, which the export writes without its pair: the 32 of the
 * Marauder at 1.0.0 (`marauder_class_start1_` to `marauder_class_start32`). Its pairs will come
 * with its ascendancies and name these entries, as those of the other classes: until then, the
 * class is that of no build. The same id of a class with an ascendancy stops the script.
 */
function isOverrideOfAClassWithoutAscendancy(
	id: string,
	classNamesWithoutAscendancy: readonly string[]
): boolean {
	return classNamesWithoutAscendancy.some((name) =>
		id.startsWith(`${name.toLowerCase()}_class_start`)
	);
}

/** The fields of a node an entry of `skillOverrides` that writes it again writes the same. */
const FIELDS_OF_A_NODE_WRITTEN_AGAIN = ['name', 'stats', 'icon'] as const;

/**
 * Whether an entry of `skillOverrides` writes again the node of its key, as the export of 1.0.0
 * does for the three options of the choice of the Master at Arms (« Traditions of Combat »): the
 * same passive, its node read with the others. The same id with another text stops the script:
 * the node would keep the text the entry changes.
 */
function isOverrideOfItsNode(
	overrideKey: string,
	{ id, entry, place }: ExportEntry,
	nodes: JsonObject
): boolean {
	if (!Object.hasOwn(nodes, overrideKey)) {
		return false;
	}
	const nodePlace = `tree.nodes.${overrideKey}`;
	const node = objectAt(nodes[overrideKey], nodePlace);
	if (optionalStringAt(node.id, `${nodePlace}.id`) !== id) {
		return false;
	}
	for (const field of FIELDS_OF_A_NODE_WRITTEN_AGAIN) {
		if (!isDeepStrictEqual(entry[field], node[field])) {
			throw new ShapeError(`${place}.${field}`, `the ${field} of ${nodePlace}, of its id`);
		}
	}
	return true;
}

/** A passive a class or an ascendancy has in place of another. */
export interface Replacement {
	/** The node replaced, which a build file names. */
	replaced: PassiveNode;
	/** An entry of `skillOverrides`, written as a node: its id, its name, its stats, its flags. */
	replacement: ExportEntry;
}

/** An ascendancy a build can have, one with a name. */
export interface ExportAscendancy {
	id: string;
	/**
	 * The id of the ascendancy whose passives it has, for one without a node of its own (the
	 * Abyssal Lich, `Witch3b`, has those of the Lich, thirteen of them replaced); `undefined` for
	 * an ascendancy with its own.
	 */
	passivesOf: string | undefined;
	replacements: Replacement[];
}

/** A class a build can be of, one with an ascendancy that has a name. */
export interface ExportClass {
	name: string;
	/** The id of the passive it starts from. */
	startId: string;
	/** Its ascendancies with a name, in the order of the export. */
	ascendancies: ExportAscendancy[];
	replacements: Replacement[];
}

/** The classes of the export, and the count of the pairs of `overridePairs` left out. */
export interface ClassesOfTheExport {
	classes: ExportClass[];
	/** The pairs that name a node the export doesn't have (two of the Druid at 0.5.5). */
	replacementOfNoNodeCount: number;
}

/**
 * The id of the passive each class starts from, by the index of the class in `tree.classes`: the
 * node of a start lists its classes by that index (`classStartIndex`), two for each start. A
 * class two nodes start stops the script.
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
			if (startIds.has(classIndex)) {
				throw new ShapeError(
					indexPlace,
					`a class no other node starts, as ${startIds.get(classIndex)}`
				);
			}
			startIds.set(classIndex, id);
		});
	}
	return startIds;
}

/** What reading the replacements needs of the export. */
interface ReplacementSources {
	exportNodes: ExportNodes;
	/** `tree.skillOverrides`, the passives that replace others, by a key of their own. */
	overrides: JsonObject;
	/** The ids of the nodes a build can name, which the id of a replacement must not be. */
	passiveIds: ReadonlySet<string>;
}

/** What the pairs of `overridePairs` read so far, of every class and ascendancy, add up to. */
interface ReplacementNotes {
	/** The keys of the entries of `skillOverrides` a pair names. */
	namedOverrideKeys: Set<string>;
	/** The key of the entry of each id of a replacement. */
	overrideKeyById: Map<string, string>;
	/** The pairs that name a node the export doesn't have, left out. */
	replacementOfNoNodeCount: number;
}

/**
 * The passive that replaces another, from the entry of `skillOverrides` of a key. Its id is that
 * of no node and of no other entry: the texts of the passives are found by id, those that replace
 * with them.
 */
function replacementAt(
	overrideKey: string,
	pairPlace: string,
	{ overrides, passiveIds }: ReplacementSources,
	{ overrideKeyById }: ReplacementNotes
): ExportEntry {
	if (!Object.hasOwn(overrides, overrideKey)) {
		throw new ShapeError(pairPlace, 'the key of an entry of tree.skillOverrides');
	}
	const place = `tree.skillOverrides.${overrideKey}`;
	const entry = objectAt(overrides[overrideKey], place);
	const id = stringAt(entry.id, `${place}.id`);
	if (passiveIds.has(id)) {
		throw new ShapeError(`${place}.id`, 'an id no node has');
	}
	const keyOfTheSameId = overrideKeyById.get(id);
	if (keyOfTheSameId !== undefined && keyOfTheSameId !== overrideKey) {
		throw new ShapeError(
			`${place}.id`,
			`an id of its own, not that of tree.skillOverrides.${keyOfTheSameId}`
		);
	}
	overrideKeyById.set(id, overrideKey);
	return { id, entry, place };
}

/**
 * The passives a class or an ascendancy has in place of others (`overridePairs`, an object, or
 * an empty array or nothing for one without any). A pair that names a node the export doesn't
 * have is left out, counted; one on a node no build can name stops the script.
 */
function replacementsAt(
	overridePairs: unknown,
	place: string,
	sources: ReplacementSources,
	notes: ReplacementNotes
): Replacement[] {
	if (overridePairs === undefined || overridePairs === null) {
		return [];
	}
	if (Array.isArray(overridePairs)) {
		if (overridePairs.length > 0) {
			throw new ShapeError(place, 'an object, or an empty array');
		}
		return [];
	}
	const { nodes, passiveNodes } = sources.exportNodes;
	const replacements: Replacement[] = [];
	for (const [nodeKey, overrideKeyEntry] of Object.entries(objectAt(overridePairs, place))) {
		const pairPlace = `${place}.${nodeKey}`;
		const overrideKey = nodeKeyAt(overrideKeyEntry, pairPlace);
		notes.namedOverrideKeys.add(overrideKey);
		if (!Object.hasOwn(nodes, nodeKey)) {
			notes.replacementOfNoNodeCount += 1;
			continue;
		}
		const replaced = passiveNodes.get(nodeKey);
		if (replaced === undefined) {
			throw new ShapeError(pairPlace, 'the key of a node a build can name');
		}
		replacements.push({
			replaced,
			replacement: replacementAt(overrideKey, pairPlace, sources, notes)
		});
	}
	return replacements;
}

/**
 * The id of the ascendancy whose passives another has: that of the passives it replaces, for an
 * ascendancy without a node of its own; `undefined` for one with its own, which replaces none of
 * another. An ascendancy with neither, or between two others, stops the script: the tree would
 * draw nothing for its builds.
 */
function ascendancyIdOfItsPassives(
	ascendancy: NamedAscendancy,
	replacements: readonly Replacement[],
	ascendancyIdsWithNodes: ReadonlySet<string>
): string | undefined {
	const otherAscendancyIds = new Set(
		replacements.flatMap(({ replaced }) => {
			const replacedAscendancyId = optionalStringAt(
				replaced.entry.ascendancyId,
				`${replaced.place}.ascendancyId`
			);
			return replacedAscendancyId === undefined || replacedAscendancyId === ascendancy.id
				? []
				: [replacedAscendancyId];
		})
	);
	if (ascendancyIdsWithNodes.has(ascendancy.id)) {
		if (otherAscendancyIds.size > 0) {
			throw new ShapeError(
				`${ascendancy.place}.overridePairs`,
				'passives of its own ascendancy, which has nodes, or of none'
			);
		}
		return undefined;
	}
	const [otherAscendancyId, ...moreAscendancyIds] = otherAscendancyIds;
	if (otherAscendancyId === undefined || moreAscendancyIds.length > 0) {
		throw new ShapeError(
			`the ascendancy ${ascendancy.id}`,
			'nodes of its own, or passives in place of those of one other ascendancy'
		);
	}
	return otherAscendancyId;
}

/** What tells who has the entries of `skillOverrides`, read with the classes. */
interface OverrideOwners {
	/** The keys of the entries a pair of a class or of an ascendancy names. */
	namedOverrideKeys: ReadonlySet<string>;
	/** The names of the classes without an ascendancy that has a name. */
	classNamesWithoutAscendancy: readonly string[];
}

/**
 * Stops the script at an entry of `skillOverrides` that nothing names: not a pair, not a passive
 * of variants among its effects (`variantKeyByEffectKeyOf`), not its own node written again, not
 * one of {@link UNPAIRED_OVERRIDE_IDS}, and not a passive of a class without an ascendancy.
 */
function checkEachOverrideIsNamed(
	overrides: JsonObject,
	{ namedOverrideKeys, classNamesWithoutAscendancy }: OverrideOwners,
	{ nodes, variantKeyByEffectKey }: ExportNodes
): void {
	for (const [overrideKey, overrideEntry] of Object.entries(overrides)) {
		const place = `tree.skillOverrides.${overrideKey}`;
		const entry = objectAt(overrideEntry, place);
		const id = stringAt(entry.id, `${place}.id`);
		const isNamed =
			namedOverrideKeys.has(overrideKey) ||
			variantKeyByEffectKey.has(overrideKey) ||
			isOverrideOfItsNode(overrideKey, { id, entry, place }, nodes) ||
			UNPAIRED_OVERRIDE_IDS.has(id) ||
			isOverrideOfAClassWithoutAscendancy(id, classNamesWithoutAscendancy);
		if (!isNamed) {
			throw new ShapeError(
				place,
				`a passive a class or an ascendancy of a build has in place of another, ${id}`
			);
		}
	}
}

/**
 * The classes of the export a build can be of, those with an ascendancy that has a name, in the
 * order of the export: a build file names its ascendancy alone, so a class without one (the
 * Marauder and the Templar at 1.0.0) is the class of no build.
 */
export function readClasses(tree: JsonObject, exportNodes: ExportNodes): ClassesOfTheExport {
	const classEntries = arrayAt(tree.classes, 'tree.classes');
	const passiveNodes = [...exportNodes.passiveNodes.values()];
	const startIds = startIdByClassIndex(classEntries.length, exportNodes.passiveNodes);
	const ascendancyIdsWithNodes = new Set(
		passiveNodes.flatMap(({ entry, place }) => {
			const ascendancyId = optionalStringAt(entry.ascendancyId, `${place}.ascendancyId`);
			return ascendancyId === undefined ? [] : [ascendancyId];
		})
	);
	const sources: ReplacementSources = {
		exportNodes,
		overrides: objectAt(tree.skillOverrides ?? {}, 'tree.skillOverrides'),
		passiveIds: new Set(passiveNodes.map((node) => node.id))
	};
	const notes: ReplacementNotes = {
		namedOverrideKeys: new Set(),
		overrideKeyById: new Map(),
		replacementOfNoNodeCount: 0
	};
	const classes: ExportClass[] = [];
	const classNamesWithoutAscendancy: string[] = [];
	classEntries.forEach((classEntry, classIndex) => {
		const place = `tree.classes[${classIndex}]`;
		const characterClass = objectAt(classEntry, place);
		const name = stringAt(characterClass.name, `${place}.name`);
		const namedAscendancies = namedAscendanciesAt(characterClass, place);
		if (namedAscendancies.length === 0) {
			classNamesWithoutAscendancy.push(name);
			return;
		}
		const startId = startIds.get(classIndex);
		if (startId === undefined) {
			throw new ShapeError(`the class ${name}`, 'a node that starts it');
		}
		const ascendancies = namedAscendancies.map((ascendancy): ExportAscendancy => {
			const replacements = replacementsAt(
				ascendancy.entry.overridePairs,
				`${ascendancy.place}.overridePairs`,
				sources,
				notes
			);
			return {
				id: ascendancy.id,
				passivesOf: ascendancyIdOfItsPassives(ascendancy, replacements, ascendancyIdsWithNodes),
				replacements
			};
		});
		classes.push({
			name,
			startId,
			ascendancies,
			replacements: replacementsAt(
				characterClass.overridePairs,
				`${place}.overridePairs`,
				sources,
				notes
			)
		});
	});
	checkEachOverrideIsNamed(
		sources.overrides,
		{ namedOverrideKeys: notes.namedOverrideKeys, classNamesWithoutAscendancy },
		exportNodes
	);
	return { classes, replacementOfNoNodeCount: notes.replacementOfNoNodeCount };
}
