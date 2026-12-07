//! The passives a build takes that the tree doesn't draw for it (`specs.md`, Unknown and invalid
//! entries): an id the tree doesn't have, or a passive the game offers to another ascendancy
//! than the one the build names. Neither drawn nor counted in the points spent, they are listed
//! in the warnings of the build; the window of « N changes » still lists them, read from the
//! file alone.

use pathweaver_build_file::{Build, LevelRange, PassiveTaking};

use crate::PassiveTree;
use crate::build_ascendancy::is_offered_to;
use crate::passive_offer::PassiveOffer;

/// A passive an entry of a build takes that the tree doesn't draw for it, and why.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PassiveNotDrawn<'build, 'tree> {
    /// As the file names it.
    pub id: &'build str,
    /// The levels its entry takes it at.
    pub levels: LevelRange,
    pub reason: NotDrawnReason<'tree>,
}

/// Why the tree doesn't draw a passive a build takes.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NotDrawnReason<'tree> {
    /// The tree has no passive of its id: a file made for another version of the game, most
    /// often.
    Unknown,
    /// The game offers it to the ascendancy of this id, not to the one the build names: one of
    /// the own passives of that ascendancy, or one offered to it alone.
    OfAnotherAscendancy(&'tree str),
}

impl PassiveTree {
    /// The passives the entries of a build take that the tree doesn't draw for it, an entry
    /// each, in the order of the file: those the game offers to another ascendancy than the
    /// one it names, by the same rule as the drawing ([`PassiveTree::drawn_for`]), and the ids
    /// the tree doesn't have. An entry that applies at no level takes none, and is no line.
    #[must_use]
    pub fn passives_not_drawn<'build>(
        &self,
        build: &'build Build,
    ) -> Vec<PassiveNotDrawn<'build, '_>> {
        let ascendancy_id = build.ascendancy.get().map(String::as_str);
        let ascendancy_of_build = ascendancy_id.and_then(|id| self.build_ascendancy(id));
        let takings = build.passive_takings();
        let not_drawn = takings.filter_map(
            |PassiveTaking {
                 passive, levels, ..
             }| {
                let reason = match self.passive(passive.id) {
                    None => NotDrawnReason::Unknown,
                    // A passive taken never floats: it is drawn when the game offers it.
                    Some(tree_passive) if is_offered_to(ascendancy_of_build, tree_passive) => {
                        return None;
                    }
                    Some(tree_passive) => match tree_passive.offer() {
                        PassiveOffer::ItsAscendancy(ascendancy)
                        | PassiveOffer::OneAscendancyAlone(ascendancy) => {
                            NotDrawnReason::OfAnotherAscendancy(ascendancy)
                        }
                        // Offered to every build, so drawn: never here.
                        PassiveOffer::EveryBuild => return None,
                    },
                };
                Some(PassiveNotDrawn {
                    id: passive.id,
                    levels,
                    reason,
                })
            },
        );
        not_drawn.collect()
    }
}

#[cfg(test)]
mod tests;
