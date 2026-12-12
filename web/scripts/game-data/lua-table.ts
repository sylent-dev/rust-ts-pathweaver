// The tables of Lua that Path of Building writes its data in (its tree of a version of the game,
// `src/TreeData/1_0/tree.lua`, since it no longer writes a `tree.json` for 1.0), read as the values
// of JSON would be. Only the forms its export writes are read, measured on its `tree.lua` of 0.5
// and 1.0 (2026-12-12): `return` and one table; the keys `name=`, `[12]=` and `["name"]=`; strings
// between double quotes, their escapes `\n`, `\"` and `\\`; numbers, decimal or with an exponent;
// `true` and `false`. Anything else (a comment, a positional value, a long string) stops the script
// with its line, rather than read a value wrongly.

import { ShapeError } from './json-shape.ts';

/** A key of a table: a name or a string, or a whole number between brackets. */
type LuaKey = string | number;

/** The escapes of a string of Lua the export writes, and the character each stands for. */
const ESCAPED_CHARACTERS: ReadonlyMap<string, string> = new Map([
	['n', '\n'],
	['"', '"'],
	['\\', '\\']
]);

/** A number of Lua as the export writes it: a sign, digits, a fraction, an exponent. */
const NUMBER_PATTERN = /-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/y;

/** A name of Lua, a key written `name=` or a word such as `true`. */
const NAME_PATTERN = /[A-Za-z_]\w*/y;

/** The reading of one text of Lua, from its start to its end. */
class LuaReader {
	private position = 0;
	private readonly text: string;
	/** The file read, named in the place of an error. */
	private readonly source: string;

	// Node runs the script with its types stripped, which can't write the fields of a constructor's
	// parameters.
	constructor(text: string, source: string) {
		this.text = text;
		this.source = source;
	}

	/** The whole text: `return` and one table, then nothing but white space. */
	readReturnedTable(): unknown {
		this.expectWord('return');
		const value = this.readTable();
		this.skipWhiteSpace();
		if (this.position < this.text.length) {
			throw this.shapeError('the end of the text after the table');
		}
		return value;
	}

	/**
	 * A table, `{ key=value, … }`: an array of JSON when its keys are the whole numbers from 1 on
	 * (`[1]=…, [2]=…`, or no key at all, `{}`), an object of JSON otherwise, its keys as strings.
	 */
	private readTable(): unknown {
		this.expectCharacter('{');
		const entries = new Map<LuaKey, unknown>();
		// The keys as JSON writes them, where `[1]` and `["1"]`, two keys of Lua, are one.
		const keyTexts = new Set<string>();
		this.skipWhiteSpace();
		while (this.position < this.text.length && this.text[this.position] !== '}') {
			const keyPosition = this.position;
			const key = this.readKey();
			if (keyTexts.has(String(key))) {
				throw new ShapeError(this.place(keyPosition), `a key written once in its table, ${key}`);
			}
			keyTexts.add(String(key));
			entries.set(key, this.readValue());
			this.skipWhiteSpace();
			if (this.text[this.position] !== ',') {
				break;
			}
			this.position += 1;
			this.skipWhiteSpace();
		}
		this.expectCharacter('}');
		return tableValue(entries);
	}

	/** The key of an entry of a table and its `=`: `name=`, `[12]=` or `["name"]=`. */
	private readKey(): LuaKey {
		let key: LuaKey;
		if (this.text[this.position] === '[') {
			this.position += 1;
			this.skipWhiteSpace();
			key = this.text[this.position] === '"' ? this.readString() : this.readWholeNumber();
			this.expectCharacter(']');
		} else {
			key = this.readName();
		}
		this.expectCharacter('=');
		return key;
	}

	/** A value: a table, a string, a number, `true` or `false`. */
	private readValue(): unknown {
		this.skipWhiteSpace();
		const character = this.text[this.position];
		if (character === '{') {
			return this.readTable();
		}
		if (character === '"') {
			return this.readString();
		}
		if (character === '-' || (character !== undefined && /\d/.test(character))) {
			return this.readNumber();
		}
		const wordPosition = this.position;
		const word = this.readName();
		if (word === 'true' || word === 'false') {
			return word === 'true';
		}
		throw new ShapeError(
			this.place(wordPosition),
			`a table, a string, a number or a boolean, not ${word}`
		);
	}

	/** A string between double quotes, its escapes read. */
	private readString(): string {
		this.expectCharacter('"');
		let value = '';
		for (;;) {
			const character = this.text[this.position];
			if (character === undefined || character === '\n') {
				throw this.shapeError('the closing quote of the string');
			}
			this.position += 1;
			if (character === '"') {
				return value;
			}
			if (character === '\\') {
				const escaped = ESCAPED_CHARACTERS.get(this.text[this.position] ?? '');
				if (escaped === undefined) {
					throw this.shapeError('an escape \\n, \\" or \\\\');
				}
				value += escaped;
				this.position += 1;
			} else {
				value += character;
			}
		}
	}

	/** A number, decimal or with an exponent. */
	private readNumber(): number {
		NUMBER_PATTERN.lastIndex = this.position;
		const match = NUMBER_PATTERN.exec(this.text);
		if (match === null) {
			throw this.shapeError('a number');
		}
		this.position = NUMBER_PATTERN.lastIndex;
		return Number(match[0]);
	}

	/** A whole number, the key of an entry between brackets. */
	private readWholeNumber(): number {
		const numberPosition = this.position;
		const number = this.readNumber();
		if (!Number.isSafeInteger(number)) {
			throw new ShapeError(
				this.place(numberPosition),
				'a whole number or a string between the brackets'
			);
		}
		return number;
	}

	/** A name, such as a key written `name=`, or the word `true`. */
	private readName(): string {
		const name = this.nameHere();
		if (name === undefined) {
			throw this.shapeError('a name');
		}
		this.position += name.length;
		return name;
	}

	/** The name that starts at the position of the reading, if one does. */
	private nameHere(): string | undefined {
		NAME_PATTERN.lastIndex = this.position;
		return NAME_PATTERN.exec(this.text)?.[0];
	}

	/** The word given, after white space. */
	private expectWord(word: string): void {
		this.skipWhiteSpace();
		if (this.nameHere() !== word) {
			throw this.shapeError(word);
		}
		this.position += word.length;
	}

	/** The character given, after white space. */
	private expectCharacter(character: string): void {
		this.skipWhiteSpace();
		if (this.text[this.position] !== character) {
			throw this.shapeError(character);
		}
		this.position += 1;
	}

	private skipWhiteSpace(): void {
		while (/\s/.test(this.text[this.position] ?? '')) {
			this.position += 1;
		}
	}

	/**
	 * The place of a position of the text, the reading's by default, as the source and its line:
	 * counted only for an error, since it reads the text from its start.
	 */
	private place(position = this.position): string {
		const line = this.text.slice(0, position).split('\n').length;
		return `${this.source}, line ${line}`;
	}

	private shapeError(expected: string): ShapeError {
		return new ShapeError(this.place(), expected);
	}
}

/**
 * The value of JSON of a table read: an array when its keys are the whole numbers from 1 to its
 * size, in their order, whatever order they were written in; an object otherwise.
 */
function tableValue(entries: ReadonlyMap<LuaKey, unknown>): unknown {
	const values: unknown[] = [];
	for (let index = 1; entries.has(index); index += 1) {
		values.push(entries.get(index));
	}
	if (values.length === entries.size) {
		return values;
	}
	return Object.fromEntries([...entries].map(([key, value]) => [String(key), value]));
}

/**
 * The table a file of Lua of Path of Building returns, as a value of JSON whose shape is still
 * unchecked; `source` names the file in the place of an error.
 */
export function readLuaTable(text: string, source: string): unknown {
	return new LuaReader(text, source).readReturnedTable();
}
