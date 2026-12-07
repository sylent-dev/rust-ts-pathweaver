//! The bridge between the core and the interface: each function exported to JavaScript only
//! converts its arguments and its result, the work stays in the crates of the core.
//!
//! The bridge runs in the same WebAssembly module as the core: it must never panic either,
//! under the same lints (Cargo refuses lints added per crate to those of the workspace, hence
//! the copy of the block of `crates/build-file/src/lib.rs`).
//!
//! A type of the bridge takes the name of the type of the core it converts (`DrawnTree`,
//! `PassiveGroup`): the core's is then written by its path, or as `Core…` in a `use` inside the
//! conversion (`use pathweaver_passive_tree::TakenIn as CoreTakenIn;`). A name of its own only
//! when the core's, read alone among the types of `pathweaver.d.ts`, where every type of the
//! bridge sits side by side, wouldn't say what it is (`Piece` → `MarkupPiece`), or when the page
//! reads two values where the core keeps one (`FirstAndLastLevels` for a `LevelRange`). The
//! names given before this rule (the `Shown…` ones, `WhyNotDrawn`, `SlotHint`, `HintedItem`)
//! stay: renaming them would only change the types of the interface.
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

mod changes;
mod drawn_tree;
#[cfg(test)]
mod fixtures;
mod gem_entries;
mod held_levels;
mod hint_entries;
mod hints;
mod inventory;
mod kept_build;
mod kept_tree;
mod levels;
mod markup;
mod passive_card;
mod passives_not_drawn;
mod read;
mod skills;
mod tree_at_level;
mod warnings;
