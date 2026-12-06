//! The passives of the builds of the corpus (`docs/build-files-in-the-wild.md`) on the tree of
//! the version, whose files are kept out of Git in `inputs/builds/`. Run it with
//! `cargo test -p pathweaver-passive-tree corpus -- --ignored`.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use pathweaver_build_file::{Build, Entry};

use crate::fixtures::tree_of_the_version;

/// The builds of the corpus, by the name of their file.
fn corpus() -> BTreeMap<String, Build> {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../inputs/builds");
    let files = std::fs::read_dir(folder)
        .unwrap()
        .map(|file| file.unwrap().path());
    files
        .filter(|path| {
            path.extension()
                .is_some_and(|extension| extension == "build")
        })
        .map(|path| {
            let name = path.file_name().unwrap().to_str().unwrap().to_owned();
            let build = Build::read(&std::fs::read_to_string(&path).unwrap()).unwrap();
            (name, build)
        })
        .collect()
}

/// Measured on 2026-12-06 at 0.5.5, on the 32 files of 2026-11-16: the tree draws for each
/// build every passive its file writes, but the made-up id of a fixture, and the ten passives
/// of the Pathfinder (`Ranger3`) a file of Mobalytics writes in a build it names a Deadeye
/// (`Ranger1`), which the game doesn't offer to the ascendancy the file names.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn the_tree_draws_for_each_build_of_the_corpus_the_passives_it_writes_but_those_of_two_files() {
    let tree = tree_of_the_version();

    let mut ids_not_drawn_by_file = BTreeMap::new();
    let corpus = corpus();
    assert_eq!(corpus.len(), 32);
    for (file_name, build) in &corpus {
        let passives_written = build.passives.get().into_iter().flatten();
        let ids_written: BTreeSet<&str> = passives_written.map(Entry::id).collect();
        let ascendancy_id = build.ascendancy.get().map(String::as_str);
        let drawn = tree.drawn_for_a_build(ascendancy_id, &ids_written);
        let ids_drawn: BTreeSet<&str> = drawn
            .passives
            .iter()
            .map(|passive| passive.tree_passive.id.as_str())
            .collect();
        let ids_not_drawn: Vec<&str> = ids_written.difference(&ids_drawn).copied().collect();
        if !ids_not_drawn.is_empty() {
            ids_not_drawn_by_file.insert(file_name.as_str(), ids_not_drawn);
        }
    }
    assert_eq!(
        ids_not_drawn_by_file,
        BTreeMap::from([
            (
                "companion-fixture-deadeye.build",
                vec!["not_a_real_passive_123"]
            ),
            (
                "mobalytics-fubgun-ice-shot-deadeye-live-gear.build",
                vec![
                    "AscendancyRanger3Notable1_",
                    "AscendancyRanger3Notable2",
                    "AscendancyRanger3Notable8_1",
                    "AscendancyRanger3Notable8_Choice_",
                    "AscendancyRanger3Notable9",
                    "AscendancyRanger3Small3",
                    "AscendancyRanger3Small4",
                    "AscendancyRanger3Small8",
                    "AscendancyRanger3Small9",
                    "AscendancyRanger3Start",
                ]
            ),
        ])
    );
}
