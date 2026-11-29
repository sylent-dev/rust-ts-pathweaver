// The icons of the gems (docs/game-data.md): RePoE serves the art of the game beside its data, the
// icon of a gem as WebP at the path `icon_dds_file` of `skill_gems.json` gives (88 × 88 pixels, 2 to
// 3 KB). They are copied as they are, without ImageMagick, into the static files of the website.

import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Gems } from '#lib/game-data/format.ts';
import { optionalStringAt, ShapeError } from './json-shape.ts';
import { type Downloads, repoeFile } from './sources.ts';

/** How many icons are downloaded at once: RePoE is a static website, kept by volunteers. */
const PARALLEL_DOWNLOADS = 8;

/**
 * The path of the icon of a gem in the files of the game (`icon_dds_file` of `skill_gems.json`),
 * or `undefined` when it has none: the field missing or `null` (5 gems of RePoE at 0.5.5.10), or
 * a path without a name, ending in « / » (« 4k/ », 75 gems). Any other path not of a `.dds` file
 * stops the script, rather than leave every gem without its icon when RePoE changes its paths.
 */
export function gemIconPath(value: unknown, place: string): string | undefined {
	const iconPath = optionalStringAt(value, place);
	if (iconPath === undefined || iconPath.endsWith('/')) {
		return undefined;
	}
	if (!/[^/]\.dds$/i.test(iconPath)) {
		throw new ShapeError(
			place,
			`the path of a .dds file, or one ending in « / », not « ${iconPath} »`
		);
	}
	return iconPath;
}

/**
 * The name of the file of an icon, from its path in the files of the game: its path under
 * `SkillIcons/` (« 4k-sorceressspark.webp », « support-4k-acrimonysupport.webp »: a skill and a
 * support may share the name of their file), or its whole path for the few elsewhere, in lowercase
 * letters, digits and hyphens only.
 */
export function gemIconFile(ddsPath: string): string {
	const underSkillIcons = ddsPath.split('SkillIcons/').at(-1) ?? ddsPath;
	const words = underSkillIcons
		.replace(/\.dds$/i, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	return `${words}.webp`;
}

/** The file of RePoE that serves the icon at a path of the game, `….dds` as `….webp`. */
export function gemIconSource(ddsPath: string): string {
	return `${ddsPath.replace(/\.dds$/i, '')}.webp`;
}

/**
 * The icons of the gems, the name of each file with the file of RePoE it is copied from. Two paths
 * of the game that would give the same name stop the script, rather than show one gem's icon on
 * the other.
 */
export class GemIconSources {
	readonly #sources = new Map<string, string>();

	/** The name of the file of the icon at a path of the game, which it adds. */
	add(ddsPath: string): string {
		const file = gemIconFile(ddsPath);
		const source = gemIconSource(ddsPath);
		const sourceOfTheName = this.#sources.get(file);
		if (sourceOfTheName !== undefined && sourceOfTheName !== source) {
			throw new Error(`the icons ${sourceOfTheName} and ${source} would both be named ${file}`);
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
 * Copies the icons into `folder` and returns the names of those RePoE doesn't serve. Every icon is
 * downloaded into the cache first, and the folder emptied only then, so that an icon of the
 * previous run never stays and a download that fails leaves the folder as it was.
 */
export async function writeGemIcons(
	downloads: Downloads,
	sources: GemIconSources,
	folder: string
): Promise<Set<string>> {
	const missing = new Set<string>();
	const downloaded: [file: string, cachePath: string][] = [];
	const queue = sources.entries();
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

/** The gems without the icons RePoE doesn't serve: such a gem has no icon. */
export function withoutMissingIcons(gems: Gems, missing: ReadonlySet<string>): Gems {
	return Object.fromEntries(
		Object.entries(gems).map(([id, gem]) => {
			if (gem.icon === undefined || !missing.has(gem.icon)) {
				return [id, gem];
			}
			const withoutIcon = { ...gem };
			delete withoutIcon.icon;
			return [id, withoutIcon];
		})
	);
}
