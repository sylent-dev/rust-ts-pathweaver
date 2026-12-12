// The sources of the game data and their versions (docs/game-data.md), and their files downloaded
// once into a cache folder, so that a second run is fast.

import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * The commit of the tree export of Grinding Gear Games for the version of the game converted: they
 * don't tag every version (0.5.4 and 0.5.5 are commits named after them, of 2026-09-04, after the
 * tag 0.5.2), so the script reads the commit of the version, not the last tag: for 1.0.0, the
 * commit « 1.0.0 preview » of 2026-12-11, the eve of the release, which the tag 1.0.0 names.
 */
export const TREE_COMMIT = '73854d1d3484e99dac5a4f82f3b6e0ab9ee45c18';

/**
 * The commit of Path of Building (PoE2) the stats of the uniques are read at: the last that changed
 * its uniques (2026-12-12, the day after 1.0.0; its uniques of 1.0 were exported on 2026-12-11).
 * Its uniques used to follow the game about ten days late.
 */
export const POB_COMMIT = '65d40e46e53487b3c7102f4143c52dd843eb1c9b';

/**
 * The folder of the uniques of Path of Building, a file of Lua per kind of item (`ring.lua`,
 * `belt.lua`).
 */
export const POB_UNIQUES_FOLDER = 'src/Data/Uniques';

/**
 * The tree of Path of Building for the version of the game, its folder named after the first two
 * numbers of the version (`1_0` for 1.0.0): it writes the orbit of a link with the sign the tree
 * export drops, which tells the way a link along half a circle turns (`link-turns.ts`). A table of
 * Lua (`lua-table.ts`): from 1.0, Path of Building no longer writes the same tree as `tree.json`.
 */
export const POB_TREE_FILE = 'src/TreeData/1_0/tree.lua';

/** A file to download: its address, and its name in the cache. */
export interface SourceFile {
	url: string;
	name: string;
}

const TREE_URL = `https://raw.githubusercontent.com/grindinggear/poe2-skilltree-export/${TREE_COMMIT}`;

/**
 * RePoE serves the data of the latest version of the game only, at no fixed address: the version
 * it was read at is written with the data, in `sources.json`.
 */
const REPOE_URL = 'https://repoe-fork.github.io/poe2';

const POB_REPOSITORY = 'PathOfBuildingCommunity/PathOfBuilding-PoE2';

/** A file of Path of Building, such as `src/Data/Uniques/ring.lua`. */
export function pobFile(name: string): SourceFile {
	return {
		url: `https://raw.githubusercontent.com/${POB_REPOSITORY}/${POB_COMMIT}/${name}`,
		name: `pob-${POB_COMMIT}-${name.replaceAll('/', '-')}`
	};
}

/** The listing of a folder of Path of Building by the API of GitHub, such as `src/Data/Uniques`. */
export function pobFolder(name: string): SourceFile {
	return {
		url: `https://api.github.com/repos/${POB_REPOSITORY}/contents/${name}?ref=${POB_COMMIT}`,
		name: `pob-${POB_COMMIT}-${name.replaceAll('/', '-')}-folder.json`
	};
}

/** A file of the tree export, such as `data.json` or `assets/background-witch.webp`. */
export function treeFile(name: string): SourceFile {
	return { url: `${TREE_URL}/${name}`, name: `tree-${TREE_COMMIT}-${name.replaceAll('/', '-')}` };
}

/** A file of RePoE, such as `skill_gems.min.json` or `Art/2DArt/SkillIcons/4k/SorceressSpark.webp`. */
export function repoeFile(name: string): SourceFile {
	return { url: `${REPOE_URL}/${encodeURI(name)}`, name: `repoe-${name.replaceAll('/', '-')}` };
}

/**
 * Stops the script when RePoE, which serves the latest version of the game only, is at another
 * version than the one converted: its `version.txt` (`0.5.5.10`) must begin with it (`0.5.5`).
 */
export function checkRepoeVersion(repoe: string, gameVersion: string): void {
	if (repoe !== gameVersion && !repoe.startsWith(`${gameVersion}.`)) {
		throw new Error(`RePoE is at ${repoe}, not at the version converted, ${gameVersion}.`);
	}
}

/** Downloads files of the sources into a cache folder, each once. */
export class Downloads {
	readonly folder: string;

	constructor(folder: string) {
		this.folder = folder;
	}

	/** The path of a file in the cache, downloaded first if it isn't there yet. */
	async path(file: SourceFile): Promise<string> {
		const target = await this.optionalPath(file);
		if (target === undefined) {
			throw new Error(`${file.url}: 404 Not Found`);
		}
		return target;
	}

	/**
	 * The path of a file in the cache, downloaded first if it isn't there yet, or `undefined` when
	 * the source doesn't serve it (404); any other failure stops the script.
	 */
	async optionalPath(file: SourceFile): Promise<string | undefined> {
		const target = path.join(this.folder, file.name);
		if (!existsSync(target)) {
			const answer = await fetch(file.url);
			if (answer.status === 404) {
				return undefined;
			}
			if (!answer.ok) {
				throw new Error(`${file.url}: ${answer.status} ${answer.statusText}`);
			}
			// Written under another name, then renamed: a run cut short never leaves a file cut
			// short that the next run would take as downloaded.
			await mkdir(this.folder, { recursive: true });
			await writeFile(`${target}.part`, new Uint8Array(await answer.arrayBuffer()));
			await rename(`${target}.part`, target);
		}
		return target;
	}

	/** The text of a file of the sources. */
	async text(file: SourceFile): Promise<string> {
		return readFile(await this.path(file), 'utf8');
	}

	/** A file of the sources read as JSON, its shape still unchecked. */
	async json(file: SourceFile): Promise<unknown> {
		return JSON.parse(await this.text(file)) as unknown;
	}
}
