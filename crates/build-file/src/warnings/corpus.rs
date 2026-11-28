//! The warnings of the builds of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: `specs.md` says none of them has one the file alone
//! tells. Run it with `cargo test -p pathweaver-build-file corpus -- --ignored`.

use crate::fixtures::corpus;
use crate::{EntryWarnings, LevelChangeCount};

/// Measured on 2026-11-28, on the 32 files of 2026-11-16: none, the longest id of the corpus
/// being 65 bytes and its most changes at a level 27 (`roadmap.md`, 4i).
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn no_build_of_the_corpus_has_a_warning_the_file_alone_tells() {
    let none = EntryWarnings {
        invalid_intervals: vec![],
        supports_outside_their_skill: vec![],
        ignored: vec![],
    };
    for (name, build) in corpus() {
        assert_eq!(build.entry_warnings(), none, "{name}");
        let crowded: Vec<LevelChangeCount> = build.changing_levels().crowded_levels().collect();
        assert_eq!(crowded, [], "{name}");
    }
}
