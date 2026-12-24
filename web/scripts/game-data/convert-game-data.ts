// Converts the game data of one version of the game into the files of the website (see
// docs/game-data.md and the `update-poe2-data` skill), in `src/lib/game-data/<version>/`, the
// passive tree among them, and the icons of the gems and the images of the items in
// `static/game-data/<version>/`:
//
//     node scripts/game-data/convert-game-data.ts [--cache <folder>]
//
// From `web/`. The downloads go to the cache folder, a new temporary one by default: give the same
// folder again to run the script once more without downloading, never across versions of RePoE,
// which serves its latest data under the same names.

import { copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
	type DrawnItems,
	GAME_LANGUAGE,
	GAME_VERSION,
	type Gems,
	gemIconFolder,
	itemImageFolder,
	PASSIVE_SHEET_FILES,
	PASSIVE_SHEET_NAMES,
	PASSIVE_SHEETS_FOLDER,
	replacementsByOwnerOf,
	type Sources,
	type Uniques
} from '#lib/game-data/format.ts';
import { convertAscendancies } from './ascendancies.ts';
import { withAscendanciesAtTheCentre } from './ascendancies-at-the-centre.ts';
import { type ArtFiles, withoutMissingArt, writeArtFiles } from './game-art.ts';
import { convertGems } from './gems.ts';
import { type ClassLeftOut, convertItems } from './items.ts';
import {
	type ConvertedPassiveSheets,
	convertPassiveSheets,
	EXPORT_SHEET_NAMES,
	passiveSheetsJson
} from './passive-sheets.ts';
import { readPobTurnWays } from './link-turns.ts';
import { readLuaTable } from './lua-table.ts';
import { convertPassiveTexts } from './passive-texts.ts';
import { type ConvertedPassiveTree, convertPassiveTree, passiveTreeJson } from './passive-tree.ts';
import { checkMagick, portraitCuts, writePortraits } from './portraits.ts';
import { type UniqueBlock, uniqueBlocks, uniqueFileNames } from './unique-blocks.ts';
import { withTooltips } from './unique-tooltips.ts';
import { tableJson } from './table-json.ts';
import { readTreeExport } from './tree-export.ts';
import {
	checkRepoeVersion,
	Downloads,
	pobFile,
	pobFolder,
	POB_COMMIT,
	POB_TREE_FILE,
	POB_UNIQUES_FOLDER,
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

/** The downloads of the run, in the cache folder given or in a new temporary one. */
async function downloadsOfTheRun(): Promise<Downloads> {
	const { values } = parseArgs({ options: { cache: { type: 'string' } } });
	const cache = values.cache ?? (await mkdtemp(path.join(os.tmpdir(), 'pathweaver-game-data-')));
	console.log(`downloads in ${cache}`);
	return new Downloads(cache);
}

/** The versions of the sources read, the version of RePoE checked against that of the game. */
async function readSources(downloads: Downloads): Promise<Sources> {
	const sources: Sources = {
		treeExport: TREE_COMMIT,
		repoe: (await downloads.text(repoeFile('version.txt'))).trim()
	};
	checkRepoeVersion(sources.repoe, GAME_VERSION);
	return sources;
}

/** The art copied into a static folder: how many files, and those RePoE doesn't serve. */
interface CopiedArt {
	folder: string;
	fileCount: number;
	missing: Set<string>;
}

/** Copies the art into `static/<staticFolder>`, a folder of the static files of the version. */
async function copyArt(
	downloads: Downloads,
	art: ArtFiles,
	staticFolder: string
): Promise<CopiedArt> {
	const folder = path.join(webDirectory, 'static', staticFolder);
	const missing = await writeArtFiles(downloads, art, folder);
	return { folder, fileCount: art.entries().length - missing.size, missing };
}

/** The words of the report of one kind of art: its files, one file, and what it is the art of. */
interface ArtWords {
	files: string;
	file: string;
	artOf: string;
}

/** Prints how many files of art were written, and each file RePoE doesn't serve. */
function reportArt(copied: CopiedArt, words: ArtWords): void {
	console.log(
		`wrote ${copied.fileCount} ${words.files} in ${path.relative(webDirectory, copied.folder)}`
	);
	for (const file of [...copied.missing].sort()) {
		console.log(`no ${words.file} served for ${file}: its ${words.artOf} have none`);
	}
}

/** The blocks of the uniques of Path of Building, a base the game data don't keep read as none. */
async function readUniqueBlocks(
	downloads: Downloads,
	baseNames: ReadonlySet<string>
): Promise<UniqueBlock[]> {
	const blocks: UniqueBlock[] = [];
	for (const file of uniqueFileNames(await downloads.json(pobFolder(POB_UNIQUES_FOLDER)))) {
		const text = await downloads.text(pobFile(`${POB_UNIQUES_FOLDER}/${file}`));
		blocks.push(...uniqueBlocks(text, baseNames, file));
	}
	return blocks;
}

/**
 * The gems of the game data, without the icons RePoE doesn't serve, their icons written into the
 * static files.
 */
async function convertGemsAndIcons(
	downloads: Downloads
): Promise<{ gems: Gems; copiedGemIcons: CopiedArt }> {
	const { gems, icons } = convertGems(
		await downloads.json(repoeFile('skill_gems.min.json')),
		await downloads.json(repoeFile('skills.min.json')),
		await downloads.json(repoeFile('gem_tags.min.json')),
		await downloads.json(repoeFile('base_items.min.json'))
	);
	const copiedGemIcons = await copyArt(downloads, icons, gemIconFolder(GAME_VERSION));
	return { gems: withoutMissingArt(gems, 'icon', copiedGemIcons.missing), copiedGemIcons };
}

/** The items, without the images RePoE doesn't serve, the uniques with their tooltips. */
interface ItemsWithTooltips {
	bases: DrawnItems;
	copiedItemImages: CopiedArt;
	sharedNames: string[];
	classesLeftOut: ClassLeftOut[];
	uniques: Uniques;
	uniquesWithoutACurrentBase: string[];
}

/**
 * The items of RePoE, their images written into the static files, and the tooltips of the uniques
 * from Path of Building.
 */
async function convertItemsAndTooltips(downloads: Downloads): Promise<ItemsWithTooltips> {
	const items = convertItems(
		await downloads.json(repoeFile('base_items.min.json')),
		await downloads.json(repoeFile('uniques.min.json')),
		await downloads.json(repoeFile('item_classes.min.json'))
	);
	const copiedItemImages = await copyArt(downloads, items.images, itemImageFolder(GAME_VERSION));
	const blocks = await readUniqueBlocks(downloads, new Set(Object.keys(items.bases)));
	const { uniques, uniquesWithoutACurrentBase } = withTooltips(
		withoutMissingArt(items.uniques, 'image', copiedItemImages.missing),
		blocks,
		items.bases,
		POB_UNIQUES_FOLDER
	);
	return {
		bases: withoutMissingArt(items.bases, 'image', copiedItemImages.missing),
		copiedItemImages,
		sharedNames: items.sharedNames,
		classesLeftOut: items.classesLeftOut,
		uniques,
		uniquesWithoutACurrentBase
	};
}

/** Prints the uniques with and without a tooltip, and those whose base is the last written. */
function reportTooltips(uniques: Uniques, uniquesWithoutACurrentBase: string[]): void {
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
}

/** Prints the counts of the items, the names several share, and the item classes left out. */
function reportItems(items: ItemsWithTooltips): void {
	console.log(
		`${Object.keys(items.bases).length} bases and ${Object.keys(items.uniques).length} uniques; ` +
			`a name several share, taken from the first: ${items.sharedNames.join(', ')}`
	);
	const classesLeftOutWords = items.classesLeftOut.map(
		({ classId, baseCount, uniqueCount }) => `${classId} (${baseCount}, ${uniqueCount})`
	);
	console.log(
		`the item classes left out, not in EQUIPMENT_CLASS_IDS of items.ts (bases, uniques): ${classesLeftOutWords.join(', ')}`
	);
}

/** The index of the sheets of the passives, from the `.json` of each sheet of the tree export. */
async function convertSheetIndexes(downloads: Downloads): Promise<ConvertedPassiveSheets> {
	const indexOf = (sheetName: string) => downloads.json(treeFile(`assets/${sheetName}.json`));
	return convertPassiveSheets({
		icons: await indexOf(EXPORT_SHEET_NAMES.icons),
		greyedIcons: await indexOf(EXPORT_SHEET_NAMES.greyedIcons),
		frames: await indexOf(EXPORT_SHEET_NAMES.frames)
	});
}

/** Copies the sheets of the passives, whole, into their folder of the version. */
async function copyPassiveSheets(downloads: Downloads): Promise<void> {
	const folder = path.join(versionDirectory, PASSIVE_SHEETS_FOLDER);
	await mkdir(folder, { recursive: true });
	for (const sheet of PASSIVE_SHEET_NAMES) {
		const source = await downloads.path(treeFile(`assets/${EXPORT_SHEET_NAMES[sheet]}.webp`));
		const target = path.join(folder, PASSIVE_SHEET_FILES[sheet]);
		await copyFile(source, target);
		console.log(`wrote ${path.relative(webDirectory, target)}`);
	}
}

/**
 * Prints the counts of the passive tree, of the edges of the export and of its passives of
 * variants, and of what the tree export has that it leaves out.
 */
function reportPassiveTree(
	converted: ConvertedPassiveTree,
	variantKeyByEffectKey: ReadonlyMap<string, string>
): void {
	const { tree, nodesLeftOut } = converted;
	const curvedLinkCount = tree.links.filter((link) => link.curveCentre !== undefined).length;
	const halfTurnCount = tree.links.filter((link) => link.halfTurn !== undefined).length;
	const replacementCountWords = [...replacementsByOwnerOf(tree)].map(
		([owner, replacements]) => `${owner} ${Object.keys(replacements).length}`
	);
	console.log(
		`${Object.keys(tree.passives).length} passives and ${tree.links.length} links of the tree ` +
			`(${curvedLinkCount} curved, ${halfTurnCount} of them along half a circle, ` +
			`${converted.shortWayConfirmedByPobCount} of the others turned the same way by Path of ` +
			`Building at ${POB_COMMIT}); the passives a class or an ascendancy has in place of others: ` +
			`${replacementCountWords.join(', ')}; read from ${converted.exportEdgeCount} edges of ` +
			`the export, ${converted.connectionCount} of them with a connection; ` +
			`${variantKeyByEffectKey.size} effects of ${new Set(variantKeyByEffectKey.values()).size} ` +
			`passives of variants, read as plain passives; ` +
			`left out: masteries ${nodesLeftOut.masteryCount}, ` +
			`rewards of quests ${nodesLeftOut.questRewardCount}, ` +
			`nodes without an id ${nodesLeftOut.withoutIdCount}, ` +
			`edges from a node to itself ${converted.edgeToItselfCount}, ` +
			`passives in place of a node the export doesn't have ${converted.replacementOfNoNodeCount}`
	);
}

async function main(): Promise<void> {
	const downloads = await downloadsOfTheRun();
	checkMagick();
	const sources = await readSources(downloads);
	const treeExport = await downloads.json(treeFile('data.json'));
	const { ascendancies, portraits } = convertAscendancies(treeExport);
	const passiveSheets = await convertSheetIndexes(downloads);
	const pobTurnWays = readPobTurnWays(
		readLuaTable(await downloads.text(pobFile(POB_TREE_FILE)), POB_TREE_FILE)
	);
	const checkedExport = readTreeExport(treeExport);
	const passiveTree = convertPassiveTree(checkedExport, passiveSheets.iconIndexByKey, pobTurnWays);
	const drawnTree = withAscendanciesAtTheCentre(passiveTree.tree);
	const passiveTexts = convertPassiveTexts(
		checkedExport.exportNodes.passiveNodes,
		checkedExport.classes
	);
	const cuts = await portraitCuts(downloads, portraits);
	const { gems, copiedGemIcons } = await convertGemsAndIcons(downloads);
	const items = await convertItemsAndTooltips(downloads);

	await write('sources.json', `${JSON.stringify(sources, null, '\t')}\n`);
	await write('tree.json', passiveTreeJson(drawnTree));
	await write(
		path.join(PASSIVE_SHEETS_FOLDER, PASSIVE_SHEET_FILES.index),
		passiveSheetsJson(passiveSheets.sheets)
	);
	await copyPassiveSheets(downloads);
	await write(path.join(GAME_LANGUAGE, 'gems.json'), tableJson(gems));
	await write(path.join(GAME_LANGUAGE, 'ascendancies.json'), tableJson(ascendancies));
	await write(path.join(GAME_LANGUAGE, 'passives.json'), tableJson(passiveTexts));
	await write(path.join(GAME_LANGUAGE, 'bases.json'), tableJson(items.bases));
	await write(path.join(GAME_LANGUAGE, 'uniques.json'), tableJson(items.uniques));
	await writePortraits(cuts, path.join(versionDirectory, 'portraits'));
	console.log(`wrote ${portraits.length} portraits`);

	reportPassiveTree(passiveTree, checkedExport.exportNodes.variantKeyByEffectKey);
	reportArt(copiedGemIcons, { files: 'icons of gems', file: 'icon', artOf: 'gems' });
	reportArt(items.copiedItemImages, { files: 'images of items', file: 'image', artOf: 'items' });
	reportTooltips(items.uniques, items.uniquesWithoutACurrentBase);
	reportItems(items);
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
