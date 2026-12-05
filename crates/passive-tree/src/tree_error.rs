//! Why a text isn't the passive tree of a version of the game. `tree.json` is a file of
//! Pathweaver: each of these is a bug of its converter or of its deployment, which the page
//! logs, never something a visitor did.

use std::fmt::{Display, Formatter};

/// Why a text isn't a passive tree.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TreeError {
    /// Not JSON, or not in the format of `tree.json`: a field missing, of another type, or that
    /// the format doesn't name, or the half turn of a link without a curve.
    NotATree {
        /// Where the reading stopped, in the words of `serde_json` or of the format, with the
        /// line and the column.
        reason: String,
    },
    /// An id named where a passive is expected, which no passive of the tree has.
    UnknownPassive { id: String, named_by: TreePart },
    /// An id named where an ascendancy is expected, which no class of the tree has.
    UnknownAscendancy { id: String, named_by: TreePart },
}

/// A part of the tree that names a passive or an ascendancy.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TreePart {
    /// A link, by the two ids it joins.
    Link { from: String, to: String },
    /// A passive, by its id: it names its ascendancy, and what the game offers it on.
    Passive { id: String },
    /// A class, by its name: it names the passive it starts from, and those it has another in
    /// place of.
    Class { name: String },
    /// An ascendancy, by its id: it names the ascendancy whose passives it has, and the
    /// passives it has another in place of.
    Ascendancy { id: String },
}

impl Display for TreeError {
    fn fmt(&self, formatter: &mut Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NotATree { reason } => write!(formatter, "not a passive tree: {reason}"),
            Self::UnknownPassive { id, named_by } => {
                write!(formatter, "an unknown passive `{id}`, named by {named_by}")
            }
            Self::UnknownAscendancy { id, named_by } => {
                write!(
                    formatter,
                    "an unknown ascendancy `{id}`, named by {named_by}"
                )
            }
        }
    }
}

impl std::error::Error for TreeError {}

impl Display for TreePart {
    fn fmt(&self, formatter: &mut Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Link { from, to } => write!(formatter, "the link from `{from}` to `{to}`"),
            Self::Passive { id } => write!(formatter, "the passive `{id}`"),
            Self::Class { name } => write!(formatter, "the class `{name}`"),
            Self::Ascendancy { id } => write!(formatter, "the ascendancy `{id}`"),
        }
    }
}
