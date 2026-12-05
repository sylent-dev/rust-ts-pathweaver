import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { convertPassiveTexts } from './passive-texts.ts';

/**
 * A `data.json` of a start, a passive, a mastery and a place without an id, the nodes of the
 * Ranger and of the Huntress, who have the passives of `overridePairs` in place of others.
 */
function treeExport(
	overridePairs: { Ranger?: Record<string, number>; Huntress?: Record<string, number> } = {}
) {
	return {
		classes: [
			{
				name: 'Ranger',
				ascendancies: [{ id: 'Ranger1', name: 'Deadeye' }],
				overridePairs: overridePairs.Ranger
			},
			{
				name: 'Huntress',
				ascendancies: [{ id: 'Huntress1', name: 'Amazon' }],
				overridePairs: overridePairs.Huntress
			}
		],
		nodes: {
			root: {},
			1: { id: 'ranger596', name: 'RANGER', stats: [], classStartIndex: [0, 1] },
			2: {
				id: 'projectiles15',
				name: 'Projectile Damage',
				stats: ['10% increased [Projectile] Damage', '5% increased [Attack] Speed']
			},
			3: { id: 'mastery_bow1', name: 'Bow Mastery', stats: [], isMastery: true },
			4: { id: null, name: '', stats: [] }
		},
		skillOverrides: {
			71: { id: 'attack_damage1', name: 'Attack Damage', stats: ['8% increased [Attack] Damage'] },
			72: { id: 'attack_damage1', name: 'Attack Damage', stats: ['9% increased [Attack] Damage'] },
			73: { id: 'unused1', name: 'Strength', stats: ['+5 to [Strength]'] }
		}
	};
}

describe('convertPassiveTexts', () => {
	it('names each node a build can name with its stats, their markup kept', () => {
		expect(convertPassiveTexts(treeExport())).toEqual({
			ranger596: { name: 'RANGER', stats: [] },
			projectiles15: {
				name: 'Projectile Damage',
				stats: ['10% increased [Projectile] Damage', '5% increased [Attack] Speed']
			}
		});
	});

	it('names the passives the classes have in place of others, one that two classes share once', () => {
		const texts = convertPassiveTexts(treeExport({ Ranger: { 2: 71 }, Huntress: { 2: 71 } }));
		expect(Object.keys(texts)).toEqual(['ranger596', 'projectiles15', 'attack_damage1']);
		expect(texts.attack_damage1).toEqual({
			name: 'Attack Damage',
			stats: ['8% increased [Attack] Damage']
		});
	});

	it('stops at two passives in place of others with one id', () => {
		expect(() =>
			convertPassiveTexts(treeExport({ Ranger: { 2: 71 }, Huntress: { 2: 72 } }))
		).toThrow(
			new ShapeError(
				'tree.skillOverrides.72.id',
				'an id of its own, not that of tree.skillOverrides.71'
			)
		);
	});

	it('stops at a passive without its stats', () => {
		const tree = treeExport();
		expect(() =>
			convertPassiveTexts({
				...tree,
				nodes: { ...tree.nodes, 5: { id: 'projectiles16', name: 'Projectile Damage' } }
			})
		).toThrow(new ShapeError('tree.nodes.5.stats', 'an array'));
	});
});
