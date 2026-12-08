// The file of a build to download (specs.md, Downloading a build): the bytes of its file as it was
// opened, under the name the core gives it, from a click or dragged out of the page.

import type { ReadBuild } from '#lib/core.ts';
import { t } from '#lib/i18n.ts';

/** What the browser is told the file is: bytes, so that it adds no extension of its own. */
const BUILD_FILE_TYPE = 'application/octet-stream';

/**
 * How long the address of a file given to the browser lives once it is no longer needed: it reads
 * the file at once for a click, as soon as it is dropped for a drag, both well within a minute.
 */
const FILE_ADDRESS_LIFETIME_MS = 60_000;

/** The name of the file of a build: the one the core gives it, « Untitled build » without one. */
export function buildFileName(kept: ReadBuild['kept']): string {
	return kept.fileName(t('build-untitled'));
}

/** The file of a build: the bytes of its file as it was opened, under its name. */
function buildFileOf(kept: ReadBuild['kept']): File {
	// Copied once more into an `ArrayBuffer` of its own, which `File` takes: the type of the bytes
	// of the core allows a shared one (1 MB at most, at a click).
	const bytes = new Uint8Array(kept.fileBytes());
	return new File([bytes], buildFileName(kept), { type: BUILD_FILE_TYPE });
}

/** Lets an address of a file go, a minute from now, once the browser has read it. */
export function letAddressGoLater(address: string): void {
	setTimeout(() => {
		URL.revokeObjectURL(address);
	}, FILE_ADDRESS_LIFETIME_MS);
}

/** Downloads the file of a build, as a link with `download` does. */
export function downloadBuildFile(kept: ReadBuild['kept']): void {
	const file = buildFileOf(kept);
	const link = document.createElement('a');
	link.href = URL.createObjectURL(file);
	link.download = file.name;
	link.click();
	letAddressGoLater(link.href);
}

/**
 * Gives the file of a build to a drag out of the page, where the browser allows it: Chromium
 * reads `DownloadURL` and saves the file where it is dropped (the desktop, a folder); the others
 * drag nothing. The name can't hold the « : » that separates the three parts: the core makes it a
 * space. Gives the address of the file, to let go once the drag ends (`letAddressGoLater`): a
 * drag may be held longer than a minute.
 */
export function dragBuildFile(kept: ReadBuild['kept'], dataTransfer: DataTransfer): string {
	const file = buildFileOf(kept);
	const address = URL.createObjectURL(file);
	dataTransfer.effectAllowed = 'copy';
	dataTransfer.setData('DownloadURL', `${file.type}:${file.name}:${address}`);
	return address;
}
