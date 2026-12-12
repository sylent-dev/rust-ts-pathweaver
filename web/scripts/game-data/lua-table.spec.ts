import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { readLuaTable } from './lua-table.ts';

/** The table a text of Lua returns, read as the tree of Path of Building is. */
function tableOf(text: string): unknown {
	return readLuaTable(text, 'tree.lua');
}

/** The error the reading of a text of Lua stops with, by its kind and its message. */
function errorOf(text: string): { kind: string; message: string } | undefined {
	try {
		tableOf(text);
	} catch (error) {
		return error instanceof ShapeError
			? { kind: 'ShapeError', message: error.message }
			: { kind: 'other', message: String(error) };
	}
	return undefined;
}

describe('readLuaTable', () => {
	it('reads the table the text returns, its keys named or between brackets, as an object', () => {
		expect(
			tableOf(`return {
	constants={
		orbitRadii={
			[1]=0,
			[2]=82
		}
	},
	nodes={
		[4]={
			name="Shock Chance",
			isNotable=true
		},
		["root"]={
			isFree=false
		}
	}
}`)
		).toEqual({
			constants: { orbitRadii: [0, 82] },
			nodes: { 4: { name: 'Shock Chance', isNotable: true }, root: { isFree: false } }
		});
	});

	it('reads a table whose keys are the whole numbers from 1 as an array in their order, and an empty one as an empty array', () => {
		expect(tableOf('return { list={ [2]="b", [1]="a", [3]="c" }, none={} }')).toEqual({
			list: ['a', 'b', 'c'],
			none: []
		});
	});

	it('reads a table whose whole keys skip one, or start past 1, as an object', () => {
		expect(tableOf('return { skips={ [1]="a", [3]="c" }, late={ [2]="b" } }')).toEqual({
			skips: { 1: 'a', 3: 'c' },
			late: { 2: 'b' }
		});
	});

	it('reads the numbers, negative, decimal or with an exponent', () => {
		expect(tableOf('return { [1]=7, [2]=-4, [3]=2147483647, [4]=-1542.5, [5]=1e-05 }')).toEqual([
			7, -4, 2147483647, -1542.5, 0.00001
		]);
	});

	it('reads the escapes of a string: a new line, a quote and a backslash', () => {
		expect(tableOf(String.raw`return { text="Maraketh.\nArtefacts \"trained\" \\ with" }`)).toEqual(
			{
				text: 'Maraketh.\nArtefacts "trained" \\ with'
			}
		);
	});

	it('takes a comma after the last entry of a table', () => {
		expect(tableOf('return { a=1, b={ [1]=2, }, }')).toEqual({ a: 1, b: [2] });
	});

	it.each([
		['a comment', 'return { a=1 -- a note\n}', 'tree.lua, line 1: expected }'],
		['a positional value', 'return { "a" }', 'tree.lua, line 1: expected a name'],
		['a long string', 'return { a=[[text]] }', 'tree.lua, line 1: expected a name'],
		[
			'another word',
			'return { a=nil }',
			'tree.lua, line 1: expected a table, a string, a number or a boolean, not nil'
		],
		[
			'an escape it doesn’t write',
			String.raw`return { a="\t" }`,
			String.raw`tree.lua, line 1: expected an escape \n, \" or \\`
		],
		[
			'a string cut by its line',
			'return { a="text\n" }',
			'tree.lua, line 1: expected the closing quote of the string'
		],
		[
			'a key between brackets that isn’t whole',
			'return { [1.5]=1 }',
			'tree.lua, line 1: expected a whole number or a string between the brackets'
		],
		[
			'a key written twice',
			'return {\n a=1,\n a=2 }',
			'tree.lua, line 3: expected a key written once in its table, a'
		],
		[
			'a key written as a number and as a string',
			'return { [1]="a", ["1"]="b" }',
			'tree.lua, line 1: expected a key written once in its table, 1'
		],
		['no return', '{ a=1 }', 'tree.lua, line 1: expected return'],
		[
			'a text after the table',
			'return { a=1 } x',
			'tree.lua, line 1: expected the end of the text after the table'
		],
		['a table not closed', 'return {\n a=1,\n', 'tree.lua, line 3: expected }']
	])('stops at a form the export doesn’t write, with its line: %s', (_form, text, message) => {
		expect(errorOf(text)).toEqual({ kind: 'ShapeError', message });
	});
});
