import { describe, expect, it } from 'vitest';
import { plainText } from '#lib/markup/plain-text.test-helper.ts';
import { noteMarkPlace } from './line-notes-card.ts';

describe('the mark of the notes of a line', () => {
	const authorNotes = { place: undefined, notes: [plainText('Main skill')], more: 0 };

	it('is the sign of a note set again, after the name of a gem that comes, none without notes', () => {
		expect([
			noteMarkPlace({ sign: 'note', authorNotes }),
			noteMarkPlace({ sign: 'added', authorNotes }),
			noteMarkPlace({ sign: 'note' }),
			noteMarkPlace({ sign: 'added' })
		]).toEqual(['sign', 'name', undefined, undefined]);
	});
});
