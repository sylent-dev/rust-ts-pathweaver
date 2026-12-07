//! The passives a build takes that the tree doesn't draw for it as the interface reads them
//! (`specs.md`, Unknown and invalid entries): the lines of « Passives » in its warnings panel.

use pathweaver_passive_tree::{NotDrawnReason, PassiveNotDrawn};
use serde::Serialize;
use tsify::Tsify;

use crate::levels::FirstAndLastLevels;

/// The passives a build takes that the tree doesn't draw, an entry each, in the order of the
/// file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct PassivesNotDrawn {
    pub passives: Vec<ShownPassiveNotDrawn>,
}

/// A passive a build takes that the tree doesn't draw, [`PassiveNotDrawn`] as the interface
/// reads it: the interface names it, and its ascendancy, from the game data.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct ShownPassiveNotDrawn {
    /// As the file names it.
    pub id: String,
    /// The levels its entry takes it at.
    pub own_levels: FirstAndLastLevels,
    pub reason: WhyNotDrawn,
}

/// Why the tree doesn't draw a passive, [`NotDrawnReason`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum WhyNotDrawn {
    /// The tree has no passive of its id.
    Unknown,
    /// The game offers it to this ascendancy, by its id, not to the build's.
    OfAnotherAscendancy { ascendancy: String },
}

impl From<Vec<PassiveNotDrawn<'_, '_>>> for PassivesNotDrawn {
    fn from(not_drawn: Vec<PassiveNotDrawn<'_, '_>>) -> Self {
        Self {
            passives: not_drawn.iter().map(ShownPassiveNotDrawn::from).collect(),
        }
    }
}

impl From<&PassiveNotDrawn<'_, '_>> for ShownPassiveNotDrawn {
    fn from(passive: &PassiveNotDrawn<'_, '_>) -> Self {
        Self {
            id: passive.id.to_owned(),
            own_levels: passive.levels.into(),
            reason: match passive.reason {
                NotDrawnReason::Unknown => WhyNotDrawn::Unknown,
                NotDrawnReason::OfAnotherAscendancy(ascendancy) => {
                    WhyNotDrawn::OfAnotherAscendancy {
                        ascendancy: ascendancy.to_owned(),
                    }
                }
            },
        }
    }
}

#[cfg(test)]
mod tests;
