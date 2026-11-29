// Whether the system asks for less motion (`prefers-reduced-motion`), which the page reads in a
// script, where a style sheet can't: the fluid of the first visit stilled, a scroll made at once.
// One query for the whole page, followed as the system changes it.

import { MediaQuery } from 'svelte/reactivity';

/** Whether the system asks for less motion, read in `.current`. */
export const asksForLessMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
