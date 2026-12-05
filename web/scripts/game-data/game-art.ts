// The art of the game the website shows (docs/game-data.md): RePoE serves it beside its data, as
// WebP at the path of the `.dds` file the game data name. The files are copied as they are, without
// ImageMagick, into the static files of the website: the icons of the gems, the images of the items.

import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { type Downloads, repoeFile } from './sources.ts';

/** How many files are downloaded at once: RePoE is a static website, kept by volunteers. */
const PARALLEL_DOWNLOADS = 8;

/** The extension of the art in the files of the game, in any case (« ….DDS » at times). */
const DDS_EXTENSION = /\.dds$/i;

/**
 * Whether a path of the game data names a `.dds` file: a name before its extension. Its callers
 * stop the script on any other path, rather than leave every entry without its art when RePoE
 * changes its paths.
 */
export function isDdsFilePath(path: string): boolean {
	return /[^/]\.dds$/i.test(path);
}

/** The file of RePoE that serves the art at a path of the game, `….dds` as `….webp`. */
export function artSource(ddsPath: string): string {
	return `${ddsPath.replace(DDS_EXTENSION, '')}.webp`;
}

/**
 * The name of the file of the art at a path of the game: its path under `folder`
 * (« 4k-sorceressspark.webp » under `SkillIcons/`), or its whole path when it lies elsewhere, in
 * lowercase letters, digits and hyphens only.
 */
export function artFileName(ddsPath: string, folder: string): string {
	const underFolder = ddsPath.split(folder).at(-1) ?? ddsPath;
	const words = underFolder
		.replace(DDS_EXTENSION, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	return `${words}.webp`;
}

/**
 * The art of one kind (the icons of the gems, the images of the items), the name of each file with
 * the file of RePoE it is copied from. Two paths of the game that would give the same name stop the
 * script, rather than show the art of one entry on the other.
 */
export class ArtFiles {
	readonly #sources = new Map<string, string>();
	readonly #fileNameOf: (ddsPath: string) => string;

	/** The art named by `fileNameOf`, from the path of the game. */
	constructor(fileNameOf: (ddsPath: string) => string) {
		this.#fileNameOf = fileNameOf;
	}

	/** The name of the file of the art at a path of the game, which it adds. */
	add(ddsPath: string): string {
		const file = this.#fileNameOf(ddsPath);
		const source = artSource(ddsPath);
		const sourceOfTheName = this.#sources.get(file);
		if (sourceOfTheName !== undefined && sourceOfTheName !== source) {
			throw new Error(`the art ${sourceOfTheName} and ${source} would both be named ${file}`);
		}
		this.#sources.set(file, source);
		return file;
	}

	/** Each file with the file of RePoE it is copied from, sorted by name. */
	entries(): [file: string, source: string][] {
		return [...this.#sources].sort(([first], [second]) => first.localeCompare(second));
	}
}

/**
 * Copies the art into `folder` and returns the names of the files RePoE doesn't serve. Every file
 * is downloaded into the cache first, and the folder emptied only then, so that a file of the
 * previous run never stays and a download that fails leaves the folder as it was.
 */
export async function writeArtFiles(
	downloads: Downloads,
	art: ArtFiles,
	folder: string
): Promise<Set<string>> {
	const missing = new Set<string>();
	const downloaded: [file: string, cachePath: string][] = [];
	const queue = art.entries();
	const downloadNext = async (): Promise<void> => {
		for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
			const [file, source] = next;
			const cachePath = await downloads.optionalPath(repoeFile(source));
			if (cachePath === undefined) {
				missing.add(file);
			} else {
				downloaded.push([file, cachePath]);
			}
		}
	};
	await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, downloadNext));
	await rm(folder, { recursive: true, force: true });
	await mkdir(folder, { recursive: true });
	for (const [file, cachePath] of downloaded) {
		await copyFile(cachePath, path.join(folder, file));
	}
	return missing;
}

/**
 * A table of the game data without the art RePoE doesn't serve: an entry whose `field` names a
 * missing file has none.
 */
export function withoutMissingArt<
	Field extends string,
	Entry extends Partial<Record<Field, string>>
>(
	table: Readonly<Record<string, Entry>>,
	field: Field,
	missing: ReadonlySet<string>
): Record<string, Entry> {
	return Object.fromEntries(
		Object.entries(table).map(([id, entry]) => {
			const file = entry[field];
			if (file === undefined || !missing.has(file)) {
				return [id, entry];
			}
			const withoutArt = { ...entry };
			delete withoutArt[field];
			return [id, withoutArt];
		})
	);
}
