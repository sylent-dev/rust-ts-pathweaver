//! The slots the builds of the corpus (`docs/build-files-in-the-wild.md`) write, whose files are
//! kept out of Git in `inputs/builds/`: every one of the 16 of the game, each known, to record
//! again when the corpus changes. Run it with
//! `cargo test -p pathweaver-build-file corpus -- --ignored`.

use std::collections::BTreeSet;

use crate::fixtures::corpus;

#[test]
#[ignore = "reads the corpus of inputs/builds/, kept out of Git"]
fn the_slots_the_corpus_writes_are_slots_of_the_game() {
    let mut written: BTreeSet<String> = BTreeSet::new();
    let mut unknown: BTreeSet<String> = BTreeSet::new();
    for build in corpus().values() {
        for hint in build.hints_read() {
            written.insert(hint.inventory_id.clone());
            if !hint.has_a_known_slot() {
                unknown.insert(hint.inventory_id.clone());
            }
        }
    }

    assert_eq!(
        written,
        BTreeSet::from(
            [
                "Amulet1",
                "Belt1",
                "BodyArmour1",
                "Boots1",
                "Charm1",
                "Flask1",
                "Flask2",
                "Gloves1",
                "Helm1",
                "Offhand1",
                "Offhand2",
                "Ring1",
                "Ring2",
                "Trinket1",
                "Weapon1",
                "Weapon2",
            ]
            .map(str::to_owned)
        ),
        "the 16 ids of the game, every one written (measured on 2026-12-05)"
    );
    assert_eq!(
        unknown,
        BTreeSet::new(),
        "a slot of the game read as unknown"
    );
}
