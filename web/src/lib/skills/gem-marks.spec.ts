import { describe, expect, it } from 'vitest';
import type { GemAttributes, GemKind } from '#lib/game-data/format.ts';
import { gemColours, gemShape, hasRoundIcon } from './gem-marks.ts';

const gem = (kind: GemKind, attributes: GemAttributes = []) => ({ kind, attributes });

describe('the mark of a gem', () => {
	it('is a hexagon for a skill and a spirit gem, a square on its tip for a support', () => {
		const kinds: GemKind[] = ['skill', 'spirit', 'support', 'lineage'];
		expect(kinds.map((kind) => gemShape(gem(kind)))).toEqual([
			'hexagon',
			'hexagon',
			'square-on-its-tip',
			'square-on-its-tip'
		]);
	});

	it('is in the colour of the attribute of a skill or a support, the cool grey without one', () => {
		expect(gemColours(gem('skill', ['strength']))).toEqual(['str']);
		expect(gemColours(gem('support', ['dexterity']))).toEqual(['dex']);
		expect(gemColours(gem('skill', ['intelligence']))).toEqual(['int']);
		expect(gemColours(gem('support'))).toEqual(['none']);
	});

	it('is in two halves for a gem shared between two attributes, in the order of the game data', () => {
		expect(gemColours(gem('skill', ['strength', 'intelligence']))).toEqual(['str', 'int']);
		expect(gemColours(gem('support', ['dexterity', 'intelligence']))).toEqual(['dex', 'int']);
	});

	it('is in the teal of a spirit gem and the warm grey of a lineage support, whatever their attributes', () => {
		expect(gemColours(gem('spirit', ['strength', 'dexterity']))).toEqual(['spirit']);
		expect(gemColours(gem('spirit', ['intelligence']))).toEqual(['spirit']);
		expect(gemColours(gem('lineage', ['dexterity']))).toEqual(['lineage']);
	});

	it('has the disc of the icon of a support and a lineage support, the square of a skill and a spirit gem', () => {
		const kinds: GemKind[] = ['skill', 'spirit', 'support', 'lineage'];
		expect(kinds.map(hasRoundIcon)).toEqual([false, false, true, true]);
	});
});
