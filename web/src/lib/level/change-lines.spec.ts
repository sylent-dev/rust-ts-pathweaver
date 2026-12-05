import { describe, expect, it } from 'vitest';
import type { LevelChange, MarkupText } from '#lib/core.ts';
import { TREE_WITHOUT_A_PASSIVE } from '#lib/game-data/game-data.test-helper.ts';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { changeLines, gemNameIn } from './change-lines.ts';

/** The names of the gems the game data know, the others by their id. */
const NAMES: Record<string, string> = { spark: 'Spark', pierce: 'Pierce' };
const gemName = (id: string): string => NAMES[id] ?? id;

/** The line of one change, without where it leads. */
function lineOf(change: LevelChange): object {
	const [line] = changeLines([change], gemName);
	return { ...line, leadsTo: undefined };
}

describe('a line of the window of « N changes »', () => {
	it('says a skill that comes with its supports, a skill that goes, by its name or its id', () => {
		expect(
			lineOf({
				kind: 'skillAdded',
				id: 'spark',
				supportCount: 5,
				authorNotes: { notes: [], more: 0 }
			})
		).toMatchObject({
			sign: 'added',
			category: 'skill',
			name: 'Spark',
			detail: 'with 5 supports'
		});
		expect(
			lineOf({
				kind: 'skillAdded',
				id: 'spark',
				supportCount: 1,
				authorNotes: { notes: [], more: 0 }
			})
		).toMatchObject({
			detail: 'with 1 support'
		});
		expect(
			lineOf({
				kind: 'skillAdded',
				id: 'spark',
				supportCount: 0,
				authorNotes: { notes: [], more: 0 }
			})
		).toMatchObject({
			detail: undefined
		});
		expect(lineOf({ kind: 'skillRemoved', id: 'Unknown/Gem' })).toMatchObject({
			sign: 'gone',
			name: 'Unknown/Gem',
			detail: undefined
		});
	});

	it('says the skill a support comes onto or leaves', () => {
		expect(
			lineOf({
				kind: 'supportAdded',
				id: 'pierce',
				skill: 'spark',
				authorNotes: { notes: [], more: 0 }
			})
		).toMatchObject({
			sign: 'added',
			category: 'support',
			name: 'Pierce',
			detail: 'on Spark'
		});
		expect(lineOf({ kind: 'supportRemoved', id: 'pierce', skill: 'spark' })).toMatchObject({
			sign: 'gone',
			detail: 'off Spark'
		});
	});

	it('names the gem of a skill or a support by its ids, a support with the skill of its row', () => {
		const gems = changeLines(
			[
				{ kind: 'skillAdded', id: 'spark', supportCount: 0, authorNotes: { notes: [], more: 0 } },
				{ kind: 'skillRemoved', id: 'comet' },
				{ kind: 'supportAdded', id: 'pierce', skill: 'spark', authorNotes: { notes: [], more: 0 } },
				{ kind: 'supportRemoved', id: 'fork', skill: 'comet' },
				{ kind: 'skillNoteChanged', id: 'spark', authorNotes: { notes: [], more: 0 } },
				{
					kind: 'supportNoteChanged',
					id: 'pierce',
					skill: 'spark',
					authorNotes: { notes: [], more: 0 }
				}
			],
			gemName
		).map((line) => line.gem);
		expect(gems).toEqual([
			{ id: 'spark', skillId: 'spark' },
			{ id: 'comet', skillId: 'comet' },
			{ id: 'pierce', skillId: 'spark' },
			{ id: 'fork', skillId: 'comet' },
			undefined,
			undefined
		]);
	});

	it('counts the passives taken, with their weapon set, and those given back', () => {
		const taken = (weaponSet: 'shared' | 'first' | 'second', passiveCount: number): object =>
			lineOf({ kind: 'passivesTaken', weaponSet, passiveCount });
		expect(taken('shared', 12)).toEqual({
			sign: 'added',
			category: 'passive',
			name: '12 passives',
			detail: undefined,
			leadsTo: undefined
		});
		expect(taken('first', 1)).toMatchObject({ name: '1 passive', nameEnd: 'of set I' });
		expect(taken('second', 3)).toMatchObject({ nameEnd: 'of set II' });
		expect(lineOf({ kind: 'passivesGivenBack', passiveCount: 34 })).toMatchObject({
			sign: 'gone',
			name: '34 passives',
			detail: 'given back'
		});
	});

	it('says a hint by its item and its slot, and the item it replaces', () => {
		const ring = { slot: 'Ring1', item: { kind: 'unique', name: 'Blackflame' } } as const;
		expect(lineOf({ kind: 'hintAdded', hint: ring })).toMatchObject({
			sign: 'added',
			category: 'gear',
			name: 'Blackflame',
			isUnique: true,
			detail: 'Ring'
		});
		expect(
			lineOf({
				kind: 'hintReplaced',
				hint: { slot: 'BodyArmour1', item: { kind: 'named', name: 'Sacramental Robe' } },
				before: { kind: 'named', name: 'Wyrmscale Coat' }
			})
		).toMatchObject({
			sign: 'replaced',
			name: 'Sacramental Robe',
			isUnique: false,
			detail: 'Body · for Wyrmscale Coat'
		});
		expect(
			lineOf({
				kind: 'hintReplaced',
				hint: { slot: 'Weapon1', item: { kind: 'unnamed' } },
				before: { kind: 'unnamed' }
			})
		).toMatchObject({ name: 'a hint', detail: 'Weapon · for a hint' });
		expect(
			lineOf({ kind: 'hintRemoved', hint: { slot: 'Slot9', item: { kind: 'unnamed' } } })
		).toMatchObject({ sign: 'gone', name: 'a hint', detail: 'Slot9' });
	});

	it('carries the notes of the author on a gem that comes or is set again, the count of the others, a support with its skill as their place', () => {
		const first = plainText('Main skill');
		const second = plainText('Swap it at 40');
		const shown = (notes: MarkupText[], more = 0) => ({ notes, more });
		const notes = changeLines(
			[
				{
					kind: 'skillAdded',
					id: 'spark',
					supportCount: 0,
					authorNotes: shown([first, second], 7)
				},
				{ kind: 'supportAdded', id: 'pierce', skill: 'spark', authorNotes: shown([first]) },
				{ kind: 'skillNoteChanged', id: 'spark', authorNotes: shown([second]) },
				{
					kind: 'supportNoteChanged',
					id: 'pierce',
					skill: 'spark',
					authorNotes: shown([second])
				},
				{ kind: 'skillAdded', id: 'comet', supportCount: 0, authorNotes: { notes: [], more: 0 } },
				{ kind: 'skillRemoved', id: 'comet' }
			],
			gemName
		).map((line) => line.authorNotes);
		expect(notes).toEqual([
			{ place: undefined, notes: [first, second], more: 7 },
			{ place: 'Spark', notes: [first], more: 0 },
			{ place: undefined, notes: [second], more: 0 },
			{ place: 'Spark', notes: [second], more: 0 },
			undefined,
			undefined
		]);
	});

	it('says a note taken off a gem as a note set again, without notes for the card of its mark', () => {
		const none = { notes: [], more: 0 };
		expect(lineOf({ kind: 'skillNoteChanged', id: 'spark', authorNotes: none })).toEqual({
			sign: 'note',
			category: 'note',
			name: 'Spark',
			detail: 'new note',
			leadsTo: undefined
		});
	});

	it('says a note set again on a skill, on a support of a skill and on a hint', () => {
		expect(
			lineOf({ kind: 'skillNoteChanged', id: 'spark', authorNotes: { notes: [], more: 0 } })
		).toMatchObject({
			sign: 'note',
			category: 'note',
			name: 'Spark',
			detail: 'new note'
		});
		expect(
			lineOf({
				kind: 'supportNoteChanged',
				id: 'pierce',
				skill: 'spark',
				authorNotes: { notes: [], more: 0 }
			})
		).toMatchObject({
			name: 'Pierce',
			detail: 'on Spark · new note'
		});
		expect(
			lineOf({ kind: 'hintTextChanged', hint: { slot: 'Belt1', item: { kind: 'unnamed' } } })
		).toEqual({
			sign: 'note',
			category: 'note',
			name: 'a hint',
			detail: 'Belt · new text',
			leadsTo: undefined
		});
	});

	it('leads a gem and its note to Skills, a hint and its text to Inventory and its box, passives to the tree', () => {
		const hint = { slot: 'Belt1', item: { kind: 'unnamed' } } as const;
		const changes: LevelChange[] = [
			{ kind: 'skillAdded', id: 'spark', supportCount: 0, authorNotes: { notes: [], more: 0 } },
			{ kind: 'supportRemoved', id: 'pierce', skill: 'spark' },
			{
				kind: 'supportNoteChanged',
				id: 'pierce',
				skill: 'spark',
				authorNotes: { notes: [], more: 0 }
			},
			{ kind: 'passivesGivenBack', passiveCount: 2 },
			{ kind: 'hintAdded', hint },
			{ kind: 'hintTextChanged', hint }
		];
		expect(changeLines(changes, gemName).map((line) => line.leadsTo)).toEqual([
			{ tab: 'skills' },
			{ tab: 'skills' },
			{ tab: 'skills' },
			{ tab: 'tree' },
			{ tab: 'inventory', hint },
			{ tab: 'inventory', hint }
		]);
	});
});

describe('the names of the gems of the lines', () => {
	it("are those of the game data, the end of the id of a gem they don't know or while they load", () => {
		const loaded = gemNameIn({
			kind: 'loaded',
			gameData: {
				version: '0.5.5',
				charms: { bases: [], uniques: [] },
				passiveTree: TREE_WITHOUT_A_PASSIVE,
				gem: (id) =>
					id === 'Metadata/Items/Gems/SkillGemSpark'
						? { name: 'Spark', kind: 'skill', attributes: [], tags: [] }
						: undefined,
				ascendancy: () => undefined,
				portrait: () => undefined,
				gemIcon: () => undefined,
				item: () => undefined,
				itemImage: () => undefined
			}
		});
		expect([
			loaded('Metadata/Items/Gems/SkillGemSpark'),
			loaded('Metadata/Items/Gems/SupportGemUnknown'),
			gemNameIn({ kind: 'loading' })('Metadata/Items/Gems/SkillGemSpark')
		]).toEqual(['Spark', 'SupportGemUnknown', 'SkillGemSpark']);
	});
});
