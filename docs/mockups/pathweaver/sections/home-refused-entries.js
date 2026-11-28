// A file of more than 2,000 entries refused (4i2b, the owner, 2026-11-28): a passive, a skill, a support and a slot
// each count one; the largest build of the corpus holds 485. Refused as a file larger than 1 MB is, its reason
// written the same way, rather than opened with a panel of warnings that would have to be bounded: a file of 1 MB
// may write 260,000 passives (`"a",`), or 30,950 supports of an interval that can't be read. The zone and the
// notice say it as they say the other reasons (sections/home-refused-cases.js).

const REFUSED_ENTRIES = ["Stranger.build", "has 261,904 entries, more than 2,000"];

addSection(() => ["Home · a file of more than 2,000 entries, refused as a file larger than 1 MB is",
  [["The file dropped alone: the build can't be read, and why",
    dropHome({ zone: refusedOneZone("That build can't be read", REFUSED_ENTRIES), state: "is-refused" })],
   ["Among other files refused: a line as the others",
    dropHome({ zone: refusedListZone([REFUSED_FILES[1], REFUSED_ENTRIES, REFUSED_FILES[5]]), state: "is-refused" })]]]);
