// Converts the game data of one version of the game into the files of the website (see
// docs/game-data.md and the `update-game-data` skill), in `src/lib/game-data/<version>/`, and the
// icons of the gems and the images of the items in `static/game-data/<version>/`:
//
//     node scripts/game-data/convert-game-data.ts [--cache <folder>]
//
// From `web/`. The downloads go to the cache folder, a new temporary one by default: give the same
// folder again to run the script once more without downloading, never across versions of RePoE,
// which serves its latest data under the same names.

import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
	GAME_LANGUAGE,
	GAME_VERSION,
	gemIconFolder,
	itemImageFolder,
	type Sources
} from '#lib/game-data/format.ts';
import { convertAscendancies } from './ascendancies.ts';
import { withoutMissingArt, writeArtFiles } from './game-art.ts';
import { convertGems } from './gems.ts';
import { convertItems } from './items.ts';
import { checkMagick, portraitCuts, writePortraits } from './portraits.ts';
import { type UniqueBlock, uniqueBlocks, uniqueFileNames } from './unique-blocks.ts';
import { withTooltips } from './unique-tooltips.ts';
import { tableJson } from './table-json.ts';
import {
	checkRepoeVersion,
	Downloads,
	pobFile,
	pobFolder,
	POB_COMMIT,
	repoeFile,
	TREE_COMMIT,
	treeFile
} from './sources.ts';

const webDirectory = path.resolve(import.meta.dirname, '..', '..');
const versionDirectory = path.join(webDirectory, 'src', 'lib', 'game-data', GAME_VERSION);

/** Writes a file of the game data, its folder made first. */
async function write(relativePath: string, text: string): Promise<void> {
	const target = path.join(versionDirectory, relativePath);
	await mkdir(path.dirname(target), { recursive: true });
	await writeFile(target, text);
	console.log(`wrote ${path.relative(webDirectory, target)}`);
}

async function main(): Promise<void> {
	const { values } = parseArgs({ options: { cache: { type: 'string' } } });
	const cache = values.cache ?? (await mkdtemp(path.join(os.tmpdir(), 'pathweaver-game-data-')));
	const downloads = new Downloads(cache);
	console.log(`downloads in ${cache}`);
	checkMagick();

	const sources: Sources = {
		treeExport: TREE_COMMIT,
		repoe: (await downloads.text(repoeFile('version.txt'))).trim()
	};
	checkRepoeVersion(sources.repoe, GAME_VERSION);
	const { gems: convertedGems, icons } = convertGems(
		await downloads.json(repoeFile('skill_gems.min.json')),
		await downloads.json(repoeFile('skills.min.json')),
		await downloads.json(repoeFile('gem_tags.min.json'))
	);
	const { ascendancies, portraits } = convertAscendancies(
		await downloads.json(treeFile('data.json'))
	);
	const cuts = await portraitCuts(downloads, portraits);
	const iconFolder = path.join(webDirectory, 'static', gemIconFolder(GAME_VERSION));
	const missingIcons = await writeArtFiles(downloads, icons, iconFolder);
	const gems = withoutMissingArt(convertedGems, 'icon', missingIcons);
	const items = convertItems(
		await downloads.json(repoeFile('base_items.min.json')),
		await downloads.json(repoeFile('uniques.min.json')),
		await downloads.json(repoeFile('item_classes.min.json'))
	);
	const imageFolder = path.join(webDirectory, 'static', itemImageFolder(GAME_VERSION));
	const missingImages = await writeArtFiles(downloads, items.images, imageFolder);
	const bases = withoutMissingArt(items.bases, 'image', missingImages);
	const uniqueFolder = 'src/Data/Uniques';
	const blocks: UniqueBlock[] = [];
	const baseNames = new Set(Object.keys(items.bases));
	for (const file of uniqueFileNames(await downloads.json(pobFolder(uniqueFolder)))) {
		const text = await downloads.text(pobFile(`${uniqueFolder}/${file}`));
		blocks.push(...uniqueBlocks(text, baseNames, file));
	}
	const { uniques, uniquesWithoutACurrentBase } = withTooltips(
		withoutMissingArt(items.uniques, 'image', missingImages),
		blocks,
		items.bases,
		uniqueFolder
	);

	await write('sources.json', `${JSON.stringify(sources, null, '\t')}\n`);
	await write(path.join(GAME_LANGUAGE, 'gems.json'), tableJson(gems));
	await write(path.join(GAME_LANGUAGE, 'ascendancies.json'), tableJson(ascendancies));
	await write(path.join(GAME_LANGUAGE, 'bases.json'), tableJson(bases));
	await write(path.join(GAME_LANGUAGE, 'uniques.json'), tableJson(uniques));
	await writePortraits(cuts, path.join(versionDirectory, 'portraits'));
	console.log(`wrote ${portraits.length} portraits`);
	const iconCount = icons.entries().length - missingIcons.size;
	console.log(`wrote ${iconCount} icons of gems in ${path.relative(webDirectory, iconFolder)}`);
	for (const file of [...missingIcons].sort()) {
		console.log(`no icon served for ${file}: its gems have none`);
	}
	const imageCount = items.images.entries().length - missingImages.size;
	console.log(`wrote ${imageCount} images of items in ${path.relative(webDirectory, imageFolder)}`);
	for (const file of [...missingImages].sort()) {
		console.log(`no image served for ${file}: its items have none`);
	}
	const withoutTooltip = Object.entries(uniques).flatMap(([name, unique]) =>
		unique.tooltip === undefined ? [name] : []
	);
	console.log(
		`${Object.keys(uniques).length - withoutTooltip.length} tooltips of uniques from Path of Building ` +
			`at ${POB_COMMIT}; none for ${withoutTooltip.join(', ')}`
	);
	console.log(
		`the last base written, none being of the current version: ${uniquesWithoutACurrentBase.join(', ')}`
	);
	console.log(
		`${Object.keys(bases).length} bases and ${Object.keys(uniques).length} uniques; ` +
			`a name several share, taken from the first: ${items.sharedNames.join(', ')}`
	);
	const classesLeftOut = items.classesLeftOut.map(
		({ classId, baseCount, uniqueCount }) => `${classId} (${baseCount}, ${uniqueCount})`
	);
	console.log(
		`the item classes left out, not being equipment (bases, uniques): ${classesLeftOut.join(', ')}`
	);
	const withoutDescription = Object.values(gems).filter(
		(gem) => gem.description === undefined
	).length;
	console.log(
		`${Object.keys(gems).length} gems (${withoutDescription} without a description), ` +
			`${Object.keys(ascendancies).length} ascendancies, RePoE at ${sources.repoe}`
	);
}

try {
	await main();
} catch (error) {
	console.error(`convert-game-data: ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
}
