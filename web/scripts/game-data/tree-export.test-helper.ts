// What the tests of the readers of the tree export share: a node of `data.json` with every field
// they read, and a `data.json` of the Ranger that each test completes with the parts of its case.

/** The art the nodes of the tests name as their icon. */
export const DAMAGE_ART = 'Art/2DArt/SkillIcons/passives/damage.png';

/**
 * A node of `data.json` a build can name, with every field the readers of the export ask for: at
 * the centre of the tree, named by its id, without a stat and with {@link DAMAGE_ART} as its icon,
 * unless its fields say more.
 */
export function exportNode(id: string, fields: Record<string, unknown> = {}) {
	return { id, name: id, stats: [], icon: DAMAGE_ART, x: 0, y: 0, ...fields };
}

/** The start of the Deadeye, the node that gives the ascendancy of the Ranger a passive. */
export const DEADEYE_START = exportNode('AscendancyRanger1Start', {
	isAscendancyStart: true,
	ascendancyId: 'Ranger1'
});

/** What a test gives a `data.json` of the Ranger, each part empty when it gives nothing. */
export interface PartsOfTheRanger {
	/** Fields of the class of the Ranger, such as its `overridePairs`. */
	classFields?: Record<string, unknown>;
	deadeyeFields?: Record<string, unknown>;
	/** The ascendancies of the Ranger after the Deadeye and the slot without a name. */
	moreAscendancies?: unknown[];
	/** The classes after the Ranger. */
	moreClasses?: unknown[];
	/** Nodes beside the starts of the Ranger (key 1) and of the Deadeye (key 9), or in their place. */
	moreNodes?: Record<string, unknown>;
	edges?: unknown[];
	skillOverrides?: Record<string, unknown>;
}

/**
 * A `data.json` of a class without an ascendancy, then of the Ranger, with the Deadeye and a slot
 * without a name (`Ranger2`): node 1 starts both classes, as each start of the export starts two,
 * node 9 the Deadeye.
 */
export function treeExportOfTheRanger(parts: PartsOfTheRanger = {}) {
	return {
		classes: [
			{ name: 'Marauder', ascendancies: [] },
			{
				name: 'Ranger',
				ascendancies: [
					{ id: 'Ranger1', name: 'Deadeye', ...parts.deadeyeFields },
					{ id: 'Ranger2', name: null },
					...(parts.moreAscendancies ?? [])
				],
				...parts.classFields
			},
			...(parts.moreClasses ?? [])
		],
		nodes: {
			1: exportNode('ranger596', { classStartIndex: [0, 1] }),
			9: DEADEYE_START,
			...parts.moreNodes
		},
		edges: parts.edges ?? [],
		skillOverrides: parts.skillOverrides ?? {}
	};
}
