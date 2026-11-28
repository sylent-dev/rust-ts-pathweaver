//! The warnings of the builds of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: `specs.md` says none of them has one the file alone
//! tells. Run it with `cargo test -p pathweaver-build-file corpus -- --ignored`.

use crate::fixtures::corpus;
use crate::{Build, EntryWarnings, LevelChangeCount};

/// Every id the entries of a build write, those Pathweaver ignores included: of its passives,
/// its skills and their supports, the slots and the uniques of its hints.
fn ids_of(build: &Build) -> Vec<&str> {
    let passives = build
        .passives
        .get()
        .into_iter()
        .flatten()
        .map(|passive| passive.id());
    let skills = build.skills.get().into_iter().flatten();
    let gems = skills.flat_map(|skill| {
        let supports = skill.supports().iter().map(|support| support.id());
        std::iter::once(skill.id()).chain(supports)
    });
    let hints = build.inventory_slots.get().into_iter().flatten();
    let hints = hints.flat_map(|hint| {
        let unique = hint.unique_name.get().map(String::as_str);
        std::iter::once(hint.inventory_id.as_str()).chain(unique)
    });
    passives.chain(gems).chain(hints).collect()
}

/// Measured on 2026-11-28, on the 32 files of 2026-11-16: none, the longest id of the corpus
/// being 65 bytes and its most changes at a level 27, far from the bounds of 200 bytes and of
/// 1,000 changes.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn no_build_of_the_corpus_has_a_warning_the_file_alone_tells() {
    let none = EntryWarnings {
        invalid_intervals: vec![],
        supports_outside_their_skill: vec![],
        ignored: vec![],
    };
    let mut longest_id = 0;
    let mut most_changes = 0;
    for (name, build) in corpus() {
        assert_eq!(build.entry_warnings(), none, "{name}");
        let changing = build.changing_levels();
        let crowded: Vec<LevelChangeCount> = changing.crowded_levels().collect();
        assert_eq!(crowded, [], "{name}");
        let ids = ids_of(&build).into_iter().map(str::len);
        longest_id = ids.chain([longest_id]).max().unwrap();
        let counts = changing.change_counts.iter().map(|count| count.changes);
        most_changes = counts.chain([most_changes]).max().unwrap();
    }
    assert_eq!((longest_id, most_changes), (65, 27));
}
