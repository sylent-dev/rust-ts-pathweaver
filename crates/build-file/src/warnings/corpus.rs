//! The warnings of the builds of the corpus (`docs/build-files-in-the-wild.md`), whose files are
//! kept out of Git in `inputs/builds/`: `specs.md` says none of them has one the file alone
//! tells. Run it with `cargo test -p pathweaver-build-file corpus -- --ignored`.

use crate::fixtures::corpus;
use crate::{Build, Entry, EntryWarnings, LevelChangeCount, WithoutTheTree};

/// Every id the entries of a build write, those Pathweaver ignores included: of its passives,
/// its skills and their supports, the slots and the uniques of its hints.
fn ids_written_by_the_entries_of(build: &Build) -> Vec<&str> {
    let passive_ids = build.passives.get().into_iter().flatten().map(Entry::id);
    let skills = build.skills.get().into_iter().flatten();
    let gem_ids = skills.flat_map(|skill| {
        let support_ids = skill.supports().iter().map(Entry::id);
        std::iter::once(skill.id()).chain(support_ids)
    });
    let hints = build.inventory_slots.get().into_iter().flatten();
    let slot_and_unique_ids = hints.flat_map(|hint| {
        let unique_id = hint.unique_name.get().map(String::as_str);
        std::iter::once(hint.inventory_id.as_str()).chain(unique_id)
    });
    passive_ids
        .chain(gem_ids)
        .chain(slot_and_unique_ids)
        .collect()
}

/// Measured on 2026-11-28, on the 32 files of 2026-11-16: none, the longest id of the corpus
/// being 65 bytes, its most changes at a level 27 and its largest build 485 entries, far from the
/// bounds of 200 bytes, of 1,000 changes and of 2,000 entries.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn no_build_of_the_corpus_has_a_warning_the_file_alone_tells() {
    let no_warnings = EntryWarnings {
        invalid_intervals: vec![],
        supports_outside_their_skill: vec![],
        ignored_entries: vec![],
    };
    let mut longest_id_length_in_bytes = 0;
    let mut most_changes_at_a_level = 0;
    let mut largest_entry_count_of_a_build = 0;
    for (file_name, build) in corpus() {
        assert_eq!(build.entry_warnings(), no_warnings, "{file_name}");
        let changing_levels = build.changing_levels(&WithoutTheTree);
        let crowded_levels: Vec<LevelChangeCount> = changing_levels.crowded_levels().collect();
        assert_eq!(crowded_levels, [], "{file_name}");
        let id_lengths = ids_written_by_the_entries_of(&build)
            .into_iter()
            .map(str::len);
        longest_id_length_in_bytes = id_lengths
            .chain([longest_id_length_in_bytes])
            .max()
            .unwrap();
        let change_counts = changing_levels.change_counts.iter();
        let changes_at_each_level =
            change_counts.map(|level_change_count| level_change_count.change_count);
        most_changes_at_a_level = changes_at_each_level
            .chain([most_changes_at_a_level])
            .max()
            .unwrap();
        let entry_count = crate::read_error::entry_count_of(&serde_json::to_value(&build).unwrap());
        largest_entry_count_of_a_build = largest_entry_count_of_a_build.max(entry_count);
    }
    assert_eq!(
        (
            longest_id_length_in_bytes,
            most_changes_at_a_level,
            largest_entry_count_of_a_build
        ),
        (65, 27, 485)
    );
}
