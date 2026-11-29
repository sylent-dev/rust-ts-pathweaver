// The components the browser tests mount on the page, unmounted together once each test is done.

import { mount, unmount } from 'svelte';

/** The components mounted by `mountForTest` and not yet unmounted, in the order mounted. */
const mountedComponents: ReturnType<typeof mount>[] = [];

/** Mounts a component on the page, as `mount` does, until `unmountEveryComponent`. */
export const mountForTest: typeof mount = (component, options) => {
	const mounted = mount(component, options);
	mountedComponents.push(mounted);
	return mounted;
};

/** Unmounts every component `mountForTest` mounted, for the `afterEach` of a test file. */
export function unmountEveryComponent(): void {
	for (const component of mountedComponents.splice(0)) {
		void unmount(component);
	}
}
