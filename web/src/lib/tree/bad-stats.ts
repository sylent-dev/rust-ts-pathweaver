// Which lines of the stats of the passives are bad for the player, read from their words
// (`specs.md`, Passive tree: a line bad for the player): « 10% reduced maximum Mana » is,
// « 5% reduced Movement Speed Penalty » isn't. It knows no stat of the game, only words, so a new
// version of the game may bring a line it misreads: `bad-stats.version.spec.ts` lists the lines
// it finds bad, to read again then.
//
// It reads a template, the text of a line with `#` in place of each number (passive-stats.ts).

/** A stat that goes down: « #% reduced », « #% less », « -#% to Chaos Resistance ». */
const GOES_DOWN = /#%? (?:reduced|less|slower|fewer)\b|-#/;

/** A stat that goes up. */
const GOES_UP = /#%? (?:increased|more|faster)\b|\+#/;

/**
 * What turns a stat over: up is bad for the player, and down good. Two of them turn it back
 * (« Debuffs on you expire #% faster », « Enemies you Electrocute have #% increased Damage taken »),
 * so each says one thing, and a line meets each once at most.
 */
const TURNS_OVER: readonly RegExp[] = [
	// A cost, but not its efficiency, nor « Spells that cost Life ».
	/#% \w+ (?:\w+ )?[Cc]ost\b(?! Efficiency)|\bcost #|\bto \w+ cost\b/,
	/\bpenalty\b/i,
	// The damage the player takes, or the enemies (turned back below).
	/\btaken\b|\btake [-+]?#/i,
	/\bCharges used\b/,
	/\bRequirements?\b/,
	// But not « per second of Detonation Time ».
	/#% \w+ (?:\w+ )?Detonation Time\b/,
	/\bdelay\b/i,
	/\bloss\b|\blose\b/i,
	/\bconsume #/,
	/#% \w+ Reservation\b(?! Efficiency)|\breserves? #/,
	// What an ailment, a curse or a debuff does on the player.
	/\b(?:Chill|Shock|Ignites?|Freeze|Poison|Bleeding|Ailments|Curses|Withered|Debuffs)(?: Duration)?(?: inflicted)? on you\b/i,
	// The end of an effect, and the wait before the next one.
	/\bexpires?\b/,
	/\brecovery period\b/,
	// A stat of the enemies, or of their hits on the player.
	/^(?:Enemies|Targets)\b.*\b(?:have|deal|take|with) [-+]?#|\benemies to deal\b|\bto Enemies in\b|\bof targets\b|\bagainst you\b/
];

/** What a line that goes neither up nor down takes from the player. */
const TAKES_FROM_THE_PLAYER =
	/^(?:Lose|Sacrifice|Reserves|You take|Totems reserve|Enemies regain) |\btak(?:e|ing) (?:Damage equal|#% of your)|\brequire consuming\b|\bbypasses Energy Shield\b/;

/**
 * The sentences of the template of a line, each with the line break before it: one a line, but a
 * line that starts in lower case goes on with the sentence before. Two texts of 1.0.1 go on with a
 * capital or a number, read as two sentences, neither bad, as the whole.
 */
export function sentencesOf(template: string): string[] {
	return template.split(/(?=\n(?![a-z]))/);
}

/** Whether a sentence of the template of a line is bad for the player. */
export function isBadForThePlayer(sentence: string): boolean {
	const words = sentence.trim().replaceAll('\n', ' ');
	const goesDown = GOES_DOWN.test(words);
	if (!goesDown && !GOES_UP.test(words)) {
		return TAKES_FROM_THE_PLAYER.test(words);
	}
	const isTurnedOver = TURNS_OVER.filter((pattern) => pattern.test(words)).length % 2 === 1;
	return goesDown !== isTurnedOver;
}
