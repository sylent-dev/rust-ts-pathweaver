//! What the card of a passive on hover says of the build that takes it, as the interface reads
//! it (`specs.md`, Passive tree): its state at the level with the level it names, and the notes
//! of the author.

use pathweaver_passive_tree::{PassiveOnItsCard, TakenOnTheCard};
use serde::Serialize;
use tsify::Tsify;

use crate::markup::ShownAuthorNotes;

/// What the card of a passive says of the build at a level,
/// [`pathweaver_passive_tree::PassiveOnItsCard`] as the interface reads it, its state named by
/// its words: « Taken at level N », « Taken later, at level N », « Not taken ».
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ShownPassiveOnItsCard {
    /// Taken at the level, held since `level` without a break.
    TakenSince {
        level: u32,
        author_notes: ShownAuthorNotes,
    },
    /// Not taken at the level, taken next at `level`.
    TakenLater {
        level: u32,
        author_notes: ShownAuthorNotes,
    },
    /// Taken neither at the level nor after it.
    NotTaken,
}

impl From<Option<PassiveOnItsCard<'_>>> for ShownPassiveOnItsCard {
    fn from(card: Option<PassiveOnItsCard<'_>>) -> Self {
        let Some(PassiveOnItsCard { taken, notes }) = card else {
            return Self::NotTaken;
        };
        let author_notes = ShownAuthorNotes::from(&notes);
        match taken {
            TakenOnTheCard::Since(level) => Self::TakenSince {
                level,
                author_notes,
            },
            TakenOnTheCard::Later(level) => Self::TakenLater {
                level,
                author_notes,
            },
        }
    }
}

#[cfg(test)]
mod tests;
