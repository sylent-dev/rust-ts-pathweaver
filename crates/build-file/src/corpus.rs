//! The builds of the corpus written back (`docs/build-files-in-the-wild.md`), whose files are kept
//! out of Git in `inputs/builds/`. Run it with
//! `cargo test -p pathweaver-build-file corpus -- --ignored`.

use serde_json::Value;

use crate::Build;
use crate::fixtures::corpus_texts;

/// Measured on 2026-12-08, on the 32 files of 2026-11-16: each written back to the same JSON,
/// the fields the format doesn't name and each entry in its form, but 27 of them with their
/// fields in another order: the core writes those it knows in the order of its types, then the
/// others. The five others write their fields in that order already.
#[test]
#[ignore = "reads the corpus of inputs/builds"]
fn every_build_of_the_corpus_is_written_back_to_the_same_json() {
    let texts = corpus_texts();
    assert_eq!(texts.len(), 32);

    let as_json = |text: &str| -> Value { serde_json::from_str(text).unwrap() };
    let mut kept_in_their_order = Vec::new();
    for (file, text) in texts {
        let written = as_json(&Build::read(&text).unwrap().write());
        let read = as_json(&text);
        // `Value` compares the fields of an object whatever their order; its text doesn't.
        assert_eq!(written, read, "{file}");
        if serde_json::to_string(&written).unwrap() == serde_json::to_string(&read).unwrap() {
            kept_in_their_order.push(file);
        }
    }
    assert_eq!(
        kept_in_their_order,
        [
            "chatgpt-untether-gemling.build",
            "ggg-titan-warrior-docs.build",
            "ggg-titan-warrior-sample.build",
            "poe-ninja-disciple-of-varashta-lvl-22-65.build",
            "utkarshbehre-spark-comet.build"
        ]
    );
}
