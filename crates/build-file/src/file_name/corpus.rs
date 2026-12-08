//! The names of the files the builds of the corpus download as (`docs/build-files-in-the-wild.md`),
//! whose files are kept out of Git in `inputs/builds/`. Run it with
//! `cargo test -p pathweaver-build-file corpus -- --ignored`.

use crate::fixtures::corpus;

/// Measured on 2026-12-08, on the 32 files of 2026-11-16: one name writes a character Windows
/// refuses, a « / »; the 31 others download under their shown name, the longest of 65
/// characters, far from the bounds of 100 characters and 200 bytes.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn every_build_of_the_corpus_downloads_under_its_shown_name_but_one() {
    let builds = corpus();
    assert_eq!(builds.len(), 32);

    let renamed: Vec<(&str, String)> = builds
        .iter()
        .filter_map(|(file, build)| {
            let shown_name = build.shown_name().unwrap_or("Untitled build".into());
            let file_name = build.file_name("Untitled build");
            (file_name != format!("{shown_name}.build")).then_some((file.as_str(), file_name))
        })
        .collect();
    assert_eq!(
        renamed,
        [(
            "chatgpt-untether-gemling.build",
            "Gemling Legionnaire — Untether Physical Bleed Mana — 123 Passives.build".to_owned()
        )]
    );
}
