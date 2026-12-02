// The icons of the gems (docs/game-data.md): the art at the path `icon_dds_file` of
// `skill_gems.json` gives (88 × 88 pixels, 2 to 3 KB), copied by game-art.ts.

import { ArtFiles, artFileName } from './game-art.ts';
import { optionalStringAt, ShapeError } from './json-shape.ts';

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
 * support may share the name of their file), or its whole path for the few elsewhere.
 */
export function gemIconFile(ddsPath: string): string {
	return artFileName(ddsPath, 'SkillIcons/');
}

/** The icons of the gems, each named by {@link gemIconFile}. */
export function gemIcons(): ArtFiles {
	return new ArtFiles(gemIconFile);
}
