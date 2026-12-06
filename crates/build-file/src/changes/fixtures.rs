//! What the tests of the changes share with the measures of the corpus: the changes of a build
//! read the long ways, which the changes by level are compared with.

use crate::{AscendancyPassives, Build, HIGHEST_LEVEL, LevelChanges};

/// The changes of a build read the long way: at each level after the lowest it covers, the
/// whole build against the whole build at the level before.
pub fn changes_of_the_whole_build<'a>(
    build: &'a Build,
    ascendancy_passives: &dyn AscendancyPassives,
) -> Vec<LevelChanges<'a>> {
    let levels = build.covered_levels();
    let every_level = (levels.first() + 1..=levels.last()).filter_map(|level| {
        let changes = build
            .at_level(level)
            .changes_since(&build.at_level(level - 1), ascendancy_passives);
        (!changes.is_empty()).then_some(LevelChanges { level, changes })
    });
    every_level.collect()
}

/// The changes of each level of a build where something does, each read alone.
pub fn changes_of_each_level_alone<'a>(
    build: &'a Build,
    ascendancy_passives: &dyn AscendancyPassives,
) -> Vec<LevelChanges<'a>> {
    let every_level = (0..=HIGHEST_LEVEL + 1).filter_map(|level| {
        let changes = build.changes_at(level, ascendancy_passives);
        (!changes.is_empty()).then_some(LevelChanges { level, changes })
    });
    every_level.collect()
}

/// The passives of an ascendancy, by their ids written by hand, where the page asks the tree.
pub struct AscendancyIds(pub &'static [&'static str]);

impl AscendancyPassives for AscendancyIds {
    fn is_of_an_ascendancy(&self, passive_id: &str) -> bool {
        self.0.contains(&passive_id)
    }
}
