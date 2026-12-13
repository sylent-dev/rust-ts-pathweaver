//! The passives of a build on its tree at a level as the interface reads them (`specs.md`,
//! Passive tree): their state and their weapon sets, and the points spent, given whole for the
//! level in one crossing.

use serde::Serialize;
use tsify::Tsify;

/// The passives of a build on its tree at a level and the points it has spent there,
/// [`pathweaver_passive_tree::TreeAtLevel`] as the interface reads it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct TreeAtLevel {
    /// The passives the tree draws for the build that it takes at the level or after it, in the
    /// order of the passives drawn: the others, given back or never taken, are dimmed and aren't
    /// listed.
    pub passives: Vec<PassiveAtLevel>,
    pub points_spent: PointsSpent,
}

/// A passive the build takes at the level or after it,
/// [`pathweaver_passive_tree::PassiveAtLevel`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct PassiveAtLevel {
    /// Its place among the passives the tree draws for the build (`drawnTree`).
    pub drawn_place: usize,
    pub state: TakenState,
    /// The weapon sets it is taken in: at the level, or for a passive taken later, at the next
    /// level it is taken at.
    pub weapon_sets: TakenIn,
    /// The level it is taken since, whatever its weapon set; for a passive taken later, the
    /// next level it is taken at.
    pub taken_since: u32,
}

/// When a build takes a passive, against a level, [`pathweaver_passive_tree::TakenState`] as
/// the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum TakenState {
    /// Lit.
    Taken,
    /// Lit and ringed: new at the level.
    NewlyTaken,
    /// Faded.
    TakenLater,
}

/// The weapon sets a passive is taken in, which the colour of its links shows,
/// [`pathweaver_passive_tree::TakenIn`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum TakenIn {
    /// Shared, or taken in set I and in set II alike.
    BothSets,
    FirstSetAlone,
    SecondSetAlone,
}

/// The points a build has spent at a level, [`pathweaver_passive_tree::PointsSpent`] as the
/// interface reads it, with the points of ascendancy a character can spend.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct PointsSpent {
    pub shared: u32,
    pub first_set: u32,
    pub second_set: u32,
    /// Out of `ascendancyPoints`, and more for a file that takes more, which the count says as
    /// it is.
    pub ascendancy: u32,
    /// The points of ascendancy a character can spend, which `ascendancy` is out of.
    pub ascendancy_points: u32,
}

impl From<pathweaver_passive_tree::TakenState> for TakenState {
    fn from(state: pathweaver_passive_tree::TakenState) -> Self {
        use pathweaver_passive_tree::TakenState as CoreTakenState;
        match state {
            CoreTakenState::Taken => Self::Taken,
            CoreTakenState::NewlyTaken => Self::NewlyTaken,
            CoreTakenState::TakenLater => Self::TakenLater,
        }
    }
}

impl From<pathweaver_passive_tree::TakenIn> for TakenIn {
    fn from(taken_in: pathweaver_passive_tree::TakenIn) -> Self {
        use pathweaver_passive_tree::TakenIn as CoreTakenIn;
        match taken_in {
            CoreTakenIn::BothSets => Self::BothSets,
            CoreTakenIn::FirstSetAlone => Self::FirstSetAlone,
            CoreTakenIn::SecondSetAlone => Self::SecondSetAlone,
        }
    }
}

impl From<pathweaver_passive_tree::PassiveAtLevel> for PassiveAtLevel {
    fn from(passive: pathweaver_passive_tree::PassiveAtLevel) -> Self {
        let pathweaver_passive_tree::PassiveAtLevel {
            drawn_place,
            state,
            weapon_sets,
            taken_since,
        } = passive;
        Self {
            drawn_place: drawn_place.0,
            state: state.into(),
            weapon_sets: weapon_sets.into(),
            taken_since,
        }
    }
}

impl From<pathweaver_passive_tree::PointsSpent> for PointsSpent {
    fn from(points: pathweaver_passive_tree::PointsSpent) -> Self {
        let pathweaver_passive_tree::PointsSpent {
            shared,
            first_set,
            second_set,
            ascendancy,
        } = points;
        Self {
            shared,
            first_set,
            second_set,
            ascendancy,
            ascendancy_points: pathweaver_passive_tree::ASCENDANCY_POINTS,
        }
    }
}

impl From<pathweaver_passive_tree::TreeAtLevel> for TreeAtLevel {
    fn from(tree: pathweaver_passive_tree::TreeAtLevel) -> Self {
        let pathweaver_passive_tree::TreeAtLevel {
            passives,
            points_spent,
        } = tree;
        Self {
            passives: passives.into_iter().map(PassiveAtLevel::from).collect(),
            points_spent: points_spent.into(),
        }
    }
}

#[cfg(test)]
mod tests;
