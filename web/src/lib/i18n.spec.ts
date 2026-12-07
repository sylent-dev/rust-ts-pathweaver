import { FluentParser } from '@fluent/syntax';
import { describe, expect, it, vi } from 'vitest';
import english from '../../locales/en.ftl?raw';
import { createBundle, formatMessage, t, tAround } from './i18n.ts';
import type { ChangeCategory } from './level/change-lines.ts';
import { BUILD_TABS } from './page/build-tab.svelte.ts';
import type { WarningPart, WarningReasonKind } from './warnings/warning-lines.ts';
import { UPDATES } from './whats-next/updates.ts';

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

/** The code of the interface, each file as its text, without its tests nor the glue of the core. */
const CODE = Object.values(
	import.meta.glob<string>(
		[
			'/src/**/*.{ts,svelte}',
			'!/src/**/*.spec.ts',
			'!/src/**/*.test-helper.ts',
			'!/src/lib/wasm/**'
		],
		{ query: '?raw', import: 'default', eager: true }
	)
).join('\n');

/** The ids of the messages of locales/en.ftl, in their order. */
const MESSAGE_IDS = new FluentParser()
	.parse(english)
	.body.flatMap((entry) => (entry.type === 'Message' ? [entry.id.name] : []));

/**
 * The ids the code builds rather than writes whole, sorted, each value it puts
 * in them as `*`: the tab named by `tab-${tab}`, an update by `${update.messages}-name`.
 */
const ID_TEMPLATES = [
	'*-line',
	'*-name',
	'changes-*',
	'tab-*',
	'warnings-consequence-*',
	'warnings-part-*',
	'warnings-reason-*'
];

describe('the messages the code reads', () => {
	// A typo in an id only shows on the page, as the id itself; a message no code reads any more
	// shows nowhere.
	// The ids written in the first argument of a call of `t` or `tAround`, whole or in a choice
	// (`t(isPasting ? 'paste-back' : 'paste-json')`), and those a constant names as its `messageId`
	// (the words of a warning around a name). Out of its reach, the ids of a list a component keeps
	// (the steps of the level band, the counts of the Colophon, the notes of the plan): their
	// component shows each one.
	it('are all in locales/en.ftl', () => {
		const firstArguments = [...CODE.matchAll(/\b(?:t|tAround)\(([^,()]*)/g)].map(
			([, argument]) => argument ?? ''
		);
		const idsWritten = [
			...firstArguments.flatMap((argument) =>
				[...argument.matchAll(/'([^']+)'/g)].map(([, id]) => id ?? '')
			),
			...[...CODE.matchAll(/\bmessageId: '([^']+)'/g)].map(([, id]) => id ?? '')
		];
		// Written only as the `messageId` of a constant on several lines: fails if the constants
		// are no longer read.
		expect(idsWritten).toEqual(expect.arrayContaining(['warnings-ignored-unique-on']));
		expect(idsWritten.filter((id) => !MESSAGE_IDS.includes(id))).toEqual([]);
	});

	it('are all in locales/en.ftl for each value of their templates', () => {
		// Every key a `Record` of these types must have: a value added to one of them fails to
		// compile until it is here.
		const changeCategories: Record<ChangeCategory, true> = {
			skill: true,
			support: true,
			passive: true,
			gear: true,
			note: true
		};
		const warningParts: Record<WarningPart, true> = {
			ascendancy: true,
			passives: true,
			gems: true,
			uniques: true,
			slots: true,
			levels: true,
			changes: true,
			ignored: true
		};
		const warningReasons: Record<WarningReasonKind, true> = {
			unreadable: true,
			'outside-its-skill': true,
			'crowded-level': true,
			'id-too-long': true,
			'other-ascendancy': true
		};
		const idsBuilt = [
			...BUILD_TABS.map((tab) => `tab-${tab}`),
			...Object.keys(changeCategories).map((category) => `changes-${category}`),
			...Object.keys(warningParts).map((part) => `warnings-part-${part}`),
			...Object.keys(warningReasons).flatMap((reason) => [
				`warnings-reason-${reason}`,
				`warnings-consequence-${reason}`
			]),
			...UPDATES.flatMap((update) => [
				`${update.messages}-name`,
				`${update.messages}-line`,
				...update.items
			])
		];
		expect(idsBuilt.filter((id) => !MESSAGE_IDS.includes(id))).toEqual([]);
	});

	it('build their ids from these templates only', () => {
		const templates = [...CODE.matchAll(/\b(?:t|tAround)\(\s*`([^`]*)`/g)].map(([, template]) =>
			(template ?? '').replaceAll(/\$\{[^}]*\}/g, '*')
		);
		expect([...new Set(templates)].sort()).toEqual(ID_TEMPLATES);
	});

	// A message is read when the code quotes its id (in a call, or in the data that a call reads:
	// the ids of the Colophon, the steps of the level), when another message places it
	// (`{ app-name }`), or when a template gives it from a value the code quotes
	// (`tab-*` and the tab `'about'`).
	it('are every message of locales/en.ftl', () => {
		const quoted = new Set(
			[...CODE.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)].map(([, single, double]) => single ?? double)
		);
		const placed = new Set(
			[...english.matchAll(/\{\s*([a-z][a-z0-9-]*)\s*\}/g)].map(([, id]) => id)
		);
		const isGivenByATemplate = (id: string): boolean =>
			ID_TEMPLATES.some((template) => {
				const [start = '', end = ''] = template.split('*');
				return (
					id.startsWith(start) &&
					id.endsWith(end) &&
					quoted.has(id.slice(start.length, id.length - end.length))
				);
			});
		expect(
			MESSAGE_IDS.filter((id) => !quoted.has(id) && !placed.has(id) && !isGivenByATemplate(id))
		).toEqual([]);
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
