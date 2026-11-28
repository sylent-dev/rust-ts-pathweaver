import { FluentParser } from '@fluent/syntax';
import { describe, expect, it, vi } from 'vitest';
import english from '../../locales/en.ftl?raw';
import { createBundle, formatMessage, t, tAround } from './i18n.ts';

describe('locales/en.ftl', () => {
	// The parser of the bundle skips a message it can't read without a word: the full parser
	// keeps it as `Junk`, with what went wrong.
	it('has no syntax error', () => {
		const junk = new FluentParser()
			.parse(english)
			.body.filter((entry) => entry.type === 'Junk')
			.map((entry) => ({
				content: entry.content,
				errors: entry.annotations.map((a) => a.message)
			}));
		expect(junk).toEqual([]);
	});

	it('defines each message once', () => {
		expect(createBundle('en', english).errors).toEqual([]);
	});
});

describe('formatMessage', () => {
	const { bundle } = createBundle('en', 'greeting = Hello, { $name }!\n');

	it('fills the values of a message', () => {
		expect(formatMessage(bundle, 'greeting', { name: 'Ada' })).toBe('Hello, Ada!');
	});

	it('shows the name of a missing message and warns', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(formatMessage(bundle, 'farewell')).toBe('farewell');
		expect(warn).toHaveBeenCalledOnce();
	});

	it('shows the name of a missing value and warns', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(formatMessage(bundle, 'greeting')).toBe('Hello, {$name}!');
		expect(warn).toHaveBeenCalledOnce();
	});
});

describe('t', () => {
	it('formats the messages of the interface in English', () => {
		expect(t('build-by', { author: 'Lolcohol' })).toBe('by Lolcohol');
	});
});

describe('tAround', () => {
	it('parts a message into its text before and after its value', () => {
		expect(tAround('build-by', 'author')).toEqual({ before: 'by ', after: '' });
	});

	it('formats the other values of the message around the one drawn apart', () => {
		expect(tAround('warnings-on-skill-at', 'skill', { first: 1, last: 40 })).toEqual({
			before: 'on ',
			after: ' at 1–40'
		});
	});

	it("gives the whole message before a value it doesn't write, and warns", () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(tAround('build-by', 'name')).toEqual({ before: 'by {$author}', after: '' });
		expect(warn).toHaveBeenCalledOnce();
	});
});
