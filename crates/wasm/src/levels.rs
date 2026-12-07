//! The levels of a build as the interface reads them (`specs.md`, The level): those it covers,
//! where it changes, and levels that follow one another.

use pathweaver_build_file::{Build, ChangingLevels, LevelRange};
use serde::Serialize;
use tsify::Tsify;

/// The levels of a build, as far as the page moves among them (`specs.md`, The level).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct BuildLevels {
    /// The lowest level its entries cover.
    pub lowest: u32,
    /// The highest level its entries cover, included.
    pub highest: u32,
    /// The markers: the levels where the build changes, but those where it only takes
    /// passives, each once, from the lowest to the highest.
    pub markers: Vec<u32>,
    /// How many changes each level where something changes has, the passives taken included,
    /// from the lowest to the highest: « N changes » in the level band.
    pub change_counts: Vec<LevelChangeCount>,
    /// Whether it is a snapshot, the same at every level it covers, the passives included.
    pub is_snapshot: bool,
}

/// How many changes a level has, [`pathweaver_build_file::LevelChangeCount`] as the interface
/// reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct LevelChangeCount {
    pub level: u32,
    /// At least one.
    pub change_count: usize,
}

/// How many changes each level where something changes has, from the lowest to the highest:
/// [`BuildLevels::change_counts`] read again along the tree of the game.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct LevelChangeCounts {
    pub counts: Vec<LevelChangeCount>,
}

/// Levels that follow one another, [`LevelRange`] as the interface reads it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct FirstAndLastLevels {
    pub first: u32,
    /// Included.
    pub last: u32,
}

impl From<LevelRange> for FirstAndLastLevels {
    fn from(levels: LevelRange) -> Self {
        Self {
            first: levels.first(),
            last: levels.last(),
        }
    }
}

impl From<Vec<pathweaver_build_file::LevelChangeCount>> for LevelChangeCounts {
    fn from(counts: Vec<pathweaver_build_file::LevelChangeCount>) -> Self {
        Self {
            counts: counts.into_iter().map(LevelChangeCount::from).collect(),
        }
    }
}

impl From<pathweaver_build_file::LevelChangeCount> for LevelChangeCount {
    fn from(count: pathweaver_build_file::LevelChangeCount) -> Self {
        let pathweaver_build_file::LevelChangeCount {
            level,
            change_count,
        } = count;
        Self {
            level,
            change_count,
        }
    }
}

impl BuildLevels {
    /// The levels of a build, from where it changes over them.
    pub(crate) fn of(build: &Build, changing_levels: ChangingLevels) -> Self {
        let levels = build.covered_levels();
        let is_snapshot = changing_levels.is_snapshot();
        let ChangingLevels {
            markers,
            change_counts,
        } = changing_levels;
        Self {
            lowest: levels.first(),
            highest: levels.last(),
            is_snapshot,
            markers,
            change_counts: LevelChangeCounts::from(change_counts).counts,
        }
    }
}
