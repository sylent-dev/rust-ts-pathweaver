//! What the tests of the cells share: the hints that come at each level, read three ways, which
//! must agree.

use std::collections::BTreeSet;

use super::*;
use crate::{Change, HIGHEST_LEVEL, LOWEST_LEVEL, WithoutTheTree};

/// A hint that comes at a level: the level and the hint on its slot.
pub type HintArrival<'a> = (u32, HintOnSlot<'a>);

/// The hints that come at each level of a build, as its changes say (`HintAdded`,
/// `HintReplaced`): the reference the cells and « Upcoming » are checked against.
pub fn arrivals_by_the_changes(build: &Build) -> BTreeSet<HintArrival<'_>> {
    let levels = build.changes_by_level(&WithoutTheTree).into_iter();
    let arrivals = levels.flat_map(|level| {
        let hints = level.changes.into_iter().filter_map(|change| match change {
            Change::HintAdded(hint) | Change::HintReplaced { hint, .. } => Some(hint.what),
            Change::SkillAdded { .. }
            | Change::SkillRemoved { .. }
            | Change::SupportAdded(_)
            | Change::SupportRemoved(_)
            | Change::PassivesTaken { .. }
            | Change::PassivesGivenBack(_)
            | Change::HintRemoved(_)
            | Change::SkillNoteChanged(_)
            | Change::SupportNoteChanged(_)
            | Change::HintTextChanged(_) => None,
        });
        hints.map(move |hint| (level.level, hint))
    });
    arrivals.collect()
}

/// The hints new at each level of a build, as its cells say.
pub fn arrivals_by_the_cells<'a>(
    build: &'a Build,
    charms: &CharmNames,
) -> BTreeSet<HintArrival<'a>> {
    let mut arrivals = BTreeSet::new();
    for level in LOWEST_LEVEL..=HIGHEST_LEVEL {
        for cell in build.hinted_cells_at(level, charms) {
            let hints = std::iter::once(&cell.shown).chain(&cell.others);
            let new_hints = hints.filter(|hint| hint.is_new());
            arrivals.extend(new_hints.map(|hint| (level, hint.on_slot)));
        }
    }
    arrivals
}

/// The hints that come after the start, as « Upcoming » lists them.
pub fn arrivals_by_upcoming<'a>(
    build: &'a Build,
    charms: &CharmNames,
) -> BTreeSet<HintArrival<'a>> {
    let upcoming = build.upcoming_hints_after(0, charms).into_iter();
    upcoming
        .map(|hint| (hint.level, hint.hint.on_slot))
        .collect()
}
