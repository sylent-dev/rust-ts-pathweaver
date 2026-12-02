//! The levels a gem or a hint is held at around a level as the interface reads them, as its card
//! says them (`specs.md`, Skills and Inventory).

use pathweaver_build_file::{HeldLevels, HeldSince};
use serde::Serialize;
use tsify::Tsify;

/// The levels a gem or a hint is held at around a level, [`HeldLevels`] as the interface reads
/// it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownHeldLevels {
    pub since: ShownHeldSince,
    /// The last level it is held at, none when it is held to the highest level of a character.
    pub until: Option<u32>,
}

/// Since when a gem or a hint is held at a level, [`HeldSince`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ShownHeldSince {
    /// It comes at the level: a skill, a support onto a skill already there or with its skill,
    /// a hint on its slot.
    ComesAtLevel,
    /// It is held since this level, past the lowest of a character.
    Level { level: u32 },
    /// It is held since the lowest level of a character.
    TheStart,
}

impl From<HeldLevels> for ShownHeldLevels {
    fn from(held: HeldLevels) -> Self {
        let HeldLevels { since, until } = held;
        let since = match since {
            HeldSince::ComesAtLevel => ShownHeldSince::ComesAtLevel,
            HeldSince::Level(level) => ShownHeldSince::Level { level },
            HeldSince::TheStart => ShownHeldSince::TheStart,
        };
        Self { since, until }
    }
}
