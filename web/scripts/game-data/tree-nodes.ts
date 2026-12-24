// The nodes of the tree export of Grinding Gear Games (docs/game-data.md): `data.json` lists them
// by a key of their own, a number, which its edges, its conditions and the passives of its classes
// name; a build file names a passive by its id (`projectiles15`).

import type { PassiveKind } from '#lib/game-data/format.ts';
import {
	arrayAt,
	type JsonObject,
	objectAt,
	optionalBooleanAt,
	optionalStringAt,
	ShapeError,
	stringAt
} from './json-shape.ts';

/**
 * An entry of the export written as a node, a node or an entry of `skillOverrides`: its id, its
 * entry and the place of that entry.
 */
export interface ExportEntry {
	id: string;
	entry: JsonObject;
	place: string;
}

/** A node of the export a build can name, with its key in `tree.nodes`, which its edges name. */
export interface PassiveNode extends ExportEntry {
	key: string;
}

/** The nodes of the export the tree leaves out, counted for the report of the script. */
export interface NodesLeftOut {
	/** The masteries, the art at the centre of a group, never taken nor linked to a passive taken. */
	masteryCount: number;
	/** The rewards of the quests of the campaign ({@link QUEST_REWARD_ID_START}). */
	questRewardCount: number;
	/** The nodes no build can name: the root, and the places of the ascendancies to come. */
	withoutIdCount: number;
}

/**
 * How the id of a reward of a quest of the campaign begins (« Gembloom Skull », +30 to Spirit): the
 * export writes 19 of them as nodes since 1.0.1, without a link nor an icon, on a ring around the
 * centre of the tree, just beyond the starts of the classes (about 1,620 units from it). A character
 * gets them by its quests, never by a point.
 */
const QUEST_REWARD_ID_START = 'QuestFlagReward';

/** The key of a node as an edge or a condition writes it, a number or `root`, as a string. */
export function nodeKeyAt(value: unknown, place: string): string {
	if (typeof value === 'number') {
		return String(value);
	}
	return stringAt(value, place);
}

/** The nodes of the export: all of them by their key, and those a build can name. */
export interface ExportNodes {
	nodes: JsonObject;
	passiveNodes: ReadonlyMap<string, PassiveNode>;
	/** The key of the passive of variants each effect belongs to, by the key of the effect. */
	variantKeyByEffectKey: ReadonlyMap<string, string>;
}

/**
 * The key of the passive of variants each effect belongs to, by the key of the effect, an entry
 * of `skillOverrides` (`variantEffects` of the node, an id and its stats each: 47 effects for 15
 * passives at 1.0.0, which the tree reads as plain passives with their own text,
 * docs/backlog.md, The variants of a passive). An effect two passives name stops the script, and
 * so does one at the key of a node: a condition on that node would be read as one on the passive.
 */
export function variantKeyByEffectKeyOf(nodes: JsonObject): Map<string, string> {
	const variantKeyByEffectKey = new Map<string, string>();
	for (const [nodeKey, nodeEntry] of Object.entries(nodes)) {
		const node = objectAt(nodeEntry, `tree.nodes.${nodeKey}`);
		if (node.variantEffects === undefined) {
			continue;
		}
		const place = `tree.nodes.${nodeKey}.variantEffects`;
		arrayAt(node.variantEffects, place).forEach((effectEntry, index) => {
			const effectPlace = `${place}[${index}]`;
			const effectKey = nodeKeyAt(
				objectAt(effectEntry, effectPlace).effect,
				`${effectPlace}.effect`
			);
			if (Object.hasOwn(nodes, effectKey)) {
				throw new ShapeError(`${effectPlace}.effect`, `the key of no node, not ${effectKey}`);
			}
			if (variantKeyByEffectKey.has(effectKey)) {
				throw new ShapeError(
					`${effectPlace}.effect`,
					`an effect of no other passive, not ${effectKey}`
				);
			}
			variantKeyByEffectKey.set(effectKey, nodeKey);
		});
	}
	return variantKeyByEffectKey;
}

/**
 * The nodes of the export a build can name, by their key, and the count of the others. A node
 * without an id has no name either: one with a name would be a passive of the game no build file
 * could take, which stops the script.
 */
export function readPassiveNodes(nodes: JsonObject): {
	passiveNodes: Map<string, PassiveNode>;
	nodesLeftOut: NodesLeftOut;
} {
	const passiveNodes = new Map<string, PassiveNode>();
	const nodesLeftOut: NodesLeftOut = { masteryCount: 0, questRewardCount: 0, withoutIdCount: 0 };
	const nodeKeyById = new Map<string, string>();
	for (const [nodeKey, nodeEntry] of Object.entries(nodes)) {
		const place = `tree.nodes.${nodeKey}`;
		const entry = objectAt(nodeEntry, place);
		const id = optionalStringAt(entry.id, `${place}.id`);
		if (id === undefined) {
			if ((optionalStringAt(entry.name, `${place}.name`) ?? '') !== '') {
				throw new ShapeError(`${place}.id`, 'an id, for a node with a name');
			}
			nodesLeftOut.withoutIdCount += 1;
		} else if (optionalBooleanAt(entry.isMastery, `${place}.isMastery`)) {
			nodesLeftOut.masteryCount += 1;
		} else if (id.startsWith(QUEST_REWARD_ID_START)) {
			nodesLeftOut.questRewardCount += 1;
		} else if (nodeKeyById.has(id)) {
			throw new ShapeError(
				`${place}.id`,
				`an id of its own, not that of node ${nodeKeyById.get(id)}`
			);
		} else {
			nodeKeyById.set(id, nodeKey);
			passiveNodes.set(nodeKey, { key: nodeKey, id, entry, place });
		}
	}
	return { passiveNodes, nodesLeftOut };
}

/**
 * The kind a flag of a node gives its passive, the first that holds: a keystone or a jewel socket
 * may be flagged a notable too.
 */
const KIND_BY_FLAG: readonly (readonly [string, PassiveKind])[] = [
	['isAscendancyStart', 'ascendancyStart'],
	['isKeystone', 'keystone'],
	['isJewelSocket', 'jewelSocket'],
	['isNotable', 'notable'],
	['isGenericAttribute', 'attribute']
];

/** What the passive of a node is, from its flags; a small passive when it has none. */
export function kindOf({ entry, place }: ExportEntry): PassiveKind {
	if (entry.classStartIndex !== undefined) {
		return 'classStart';
	}
	const flagAndKind = KIND_BY_FLAG.find(([flag]) =>
		optionalBooleanAt(entry[flag], `${place}.${flag}`)
	);
	return flagAndKind === undefined ? 'small' : flagAndKind[1];
}
