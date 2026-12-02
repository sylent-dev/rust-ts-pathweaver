//! The hints of a build as the page looks their uniques up in the game data, and tells their
//! slots the game doesn't have (`specs.md`, Unknown and invalid entries).

use pathweaver_build_file::Build;
use serde::Serialize;
use tsify::Tsify;

use crate::hints::SlotHint;
use crate::levels::FirstAndLastLevels;

/// An entry of a hint Pathweaver reads: its slot, its item and its levels.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct HintEntry {
    pub hint: SlotHint,
    /// Whether its slot is one of the game (`INVENTORY_IDS` of the core).
    pub is_slot_known: bool,
    /// The levels its `level_interval` gives; none when it is invalid.
    pub own_levels: Option<FirstAndLastLevels>,
}

impl HintEntry {
    /// The hint entries of a build Pathweaver reads, in the order of the file: through the
    /// doors of the entries read, so that an id ignored never reaches the page whole, nor is
    /// looked up.
    pub(crate) fn list_of(build: &Build) -> Vec<Self> {
        let hints = build.hints_read().map(|hint| Self {
            hint: hint.on_slot().into(),
            is_slot_known: hint.has_a_known_slot(),
            own_levels: hint.levels().map(Into::into),
        });
        hints.collect()
    }
}

#[cfg(test)]
mod tests;
