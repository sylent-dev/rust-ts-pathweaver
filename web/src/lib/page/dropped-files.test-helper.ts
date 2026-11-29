// What the system gives the page when files are dropped or a text pasted, for the browser tests.

/** What a drag or a choice of these files carries. */
export function filesTransfer(files: File[]): DataTransfer {
	const dataTransfer = new DataTransfer();
	for (const file of files) {
		dataTransfer.items.add(file);
	}
	return dataTransfer;
}

/** The paste of this text, as the keyboard fires it on the element that has the focus. */
export function pasteEvent(text: string): ClipboardEvent {
	const clipboardData = new DataTransfer();
	clipboardData.setData('text/plain', text);
	return new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
}

/** An image, which isn't text: the first bytes of a PNG file. */
export const NOT_TEXT_IMAGE = new File(
	[new Uint8Array([0x89, 0x50, 0x4e, 0x47])],
	'passive-tree.png'
);
