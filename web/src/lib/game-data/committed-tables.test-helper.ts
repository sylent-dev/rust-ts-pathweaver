// The files of the game data of the version of the page, as they are committed, for the tests
// that compare what the page shows with them: found by GAME_VERSION, never by the path of a
// folder of a version, so that a new version of the game data changes that constant alone (an
// import of such a path is refused by eslint.config.js).

import {
	type Ascendancies,
	type DrawnItems,
	GAME_LANGUAGE,
	GAME_VERSION,
	type Gems,
	PASSIVE_SHEET_FILES,
	PASSIVE_SHEETS_FOLDER,
	type PassiveSheets,
	type PassiveTexts,
	type Uniques
} from './format.ts';

/**
 * The file of the version of the page among those a glob of `src/lib/game-data/` found, by its
 * path in the version.
 */
export function fileOfTheVersion<File>(
	files: Record<string, File>,
	pathInTheVersion: string
): File {
	const file = files[`./${GAME_VERSION}/${pathInTheVersion}`];
	if (file === undefined) {
		throw new Error(`no ${pathInTheVersion} in the game data of ${GAME_VERSION}`);
	}
	return file;
}

/** The entry of a key in a table of the game data, which the test reads there. */
export function entryOf<Entry>(table: Readonly<Record<string, Entry>>, key: string): Entry {
	const entry = table[key];
	if (entry === undefined) {
		throw new Error(`no ${key} in the game data of ${GAME_VERSION}`);
	}
	return entry;
}

export const gems = fileOfTheVersion(
	import.meta.glob<Gems>('./*/*/gems.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/gems.json`
);
export const ascendancies = fileOfTheVersion(
	import.meta.glob<Ascendancies>('./*/*/ascendancies.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/ascendancies.json`
);
export const passiveTexts = fileOfTheVersion(
	import.meta.glob<PassiveTexts>('./*/*/passives.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/passives.json`
);
export const bases = fileOfTheVersion(
	import.meta.glob<DrawnItems>('./*/*/bases.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/bases.json`
);
export const uniques = fileOfTheVersion(
	import.meta.glob<Uniques>('./*/*/uniques.json', { import: 'default', eager: true }),
	`${GAME_LANGUAGE}/uniques.json`
);
export const passiveSheets = fileOfTheVersion(
	import.meta.glob<PassiveSheets>('./*/passive-sheets/sheets.json', {
		import: 'default',
		eager: true
	}),
	`${PASSIVE_SHEETS_FOLDER}/${PASSIVE_SHEET_FILES.index}`
);
