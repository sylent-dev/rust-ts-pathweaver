//! The passive tree of a version of Path of Exile 2, read from `tree.json`, the file Pathweaver
//! converts the tree export of Grinding Gear Games into (`docs/game-data.md`, The passive tree;
//! its format in `web/src/lib/game-data/format.ts`, `PassiveTree`): the passives a build can
//! name, their links and the classes.
//!
//! The crate never panics: it runs in the WebAssembly module of the website, where a panic
//! would abort the page.
#![cfg_attr(
    not(test),
    deny(
        clippy::arithmetic_side_effects,
        clippy::indexing_slicing,
        clippy::string_slice,
        clippy::unwrap_used,
        clippy::expect_used,
        clippy::panic,
        clippy::unreachable,
        clippy::todo,
        clippy::unimplemented
    )
)]
