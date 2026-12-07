//! The builds the game offers a passive to (`specs.md`, Passive tree): every build, those of
//! its ascendancy, or those of one ascendancy alone among the passives of every class; and the
//! own passives of an ascendancy, which the changes of a level group apart (`specs.md`, The
//! level).

use pathweaver_build_file::AscendancyPassives;

use crate::PassiveTree;
use crate::format::TreePassive;

/// The builds the game offers a passive to.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PassiveOffer<'tree> {
    EveryBuild,
    /// The builds of the ascendancy of this id, the passive one of its own: the tree draws
    /// those at its centre.
    ItsAscendancy(&'tree str),
    /// The builds of the ascendancy of this id alone, the passive among those of every class:
    /// the passives of the Oracle.
    OneAscendancyAlone(&'tree str),
}

impl TreePassive {
    /// The builds the game offers the passive to. A passive behind other passives alone is
    /// offered to every build: any can take them first.
    #[must_use]
    pub fn offer(&self) -> PassiveOffer<'_> {
        let condition = self.unlocked_by.as_ref();
        let ascendancy_of_its_condition =
            condition.and_then(|condition| condition.ascendancy.as_ref());
        match (&self.ascendancy, ascendancy_of_its_condition) {
            (Some(ascendancy), _) => PassiveOffer::ItsAscendancy(ascendancy),
            (None, Some(ascendancy)) => PassiveOffer::OneAscendancyAlone(ascendancy),
            (None, None) => PassiveOffer::EveryBuild,
        }
    }

    /// Whether the passive is one of the own passives of an ascendancy, which the tree draws at
    /// its centre.
    #[must_use]
    pub(crate) fn is_of_an_ascendancy(&self) -> bool {
        match self.offer() {
            PassiveOffer::ItsAscendancy(_) => true,
            PassiveOffer::EveryBuild | PassiveOffer::OneAscendancyAlone(_) => false,
        }
    }
}

impl AscendancyPassives for PassiveTree {
    /// A passive the tree doesn't have is of no ascendancy: it counts with its weapon set.
    fn is_of_an_ascendancy(&self, passive_id: &str) -> bool {
        self.passive(passive_id)
            .is_some_and(TreePassive::is_of_an_ascendancy)
    }
}

#[cfg(test)]
mod tests;
