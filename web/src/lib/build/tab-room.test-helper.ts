// The room the panel of the tabs gives the tab of a build in a test (BuildTabPanel.svelte).

/**
 * A column the tab of a build takes the whole height of, never less than --build-tab-height
 * (specs.md, Window layout, Sizes), in a window of this width, as high as the bands and the status
 * bar leave it in a window of 960 × 1,080 by default.
 */
export function tabRoom({ width = 960, height = 640 } = {}): HTMLElement {
	const room = document.createElement('div');
	room.style.container = 'window / inline-size';
	room.style.width = `${width}px`;
	room.style.height = `${height}px`;
	room.style.display = 'flex';
	room.style.flexDirection = 'column';
	document.body.append(room);
	return room;
}

/**
 * The heights of a tab that scrolls inside, in rooms of three heights: one under its least height,
 * where it keeps it, one of 120 pixels where it scrolls, its least height lowered, and one
 * higher, which it takes whole; and whether it scrolls in the second.
 */
export function heightsInRooms(
	room: HTMLElement,
	tab: HTMLElement
): [underItsLeast: number, scrolling: number, scrolls: boolean, inAHighRoom: number] {
	room.style.height = '300px';
	const underItsLeast = tab.clientHeight;
	tab.style.setProperty('--build-tab-height', '100px');
	room.style.height = '120px';
	const scrolling = tab.clientHeight;
	const scrolls = tab.scrollHeight > tab.clientHeight;
	room.style.height = '2000px';
	return [underItsLeast, scrolling, scrolls, tab.clientHeight];
}
