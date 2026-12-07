//! What the card of a passive on hover says of the build that takes it (`specs.md`, Passive
//! tree): when the build takes it against the level, and the notes of its author.

use pathweaver_build_file::{Build, LevelRange, Notes, PassiveTaking};

use crate::{DrawnPlace, PassiveTree};

/// When a build takes a passive, against a level, as its card says it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TakenOnTheCard {
    /// Taken at the level, held since this level without a break (« Taken at level N »), in a
    /// weapon set it is held in at the level, or for a passive of the ascendancy, in a set or
    /// another ([`Build::passive_held_since`]).
    Since(u32),
    /// Not taken at the level, taken next at this level (« Taken later, at level N »).
    Later(u32),
}

/// What the card of a passive says of the build that takes it at a level or another.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PassiveOnItsCard<'build> {
    pub taken: TakenOnTheCard,
    /// The notes of the author on the entries that take it at the level, or, for a passive
    /// taken later, on those that take it next.
    pub notes: Notes<'build>,
}

impl PassiveTree {
    /// What the card of the passive drawn at `drawn_place` among those the tree draws for a
    /// build ([`PassiveTree::drawn_for`]) says of the build at `level`, whatever the weapon set
    /// it is taken in: the same states as [`PassiveTree::at_level`] gives, read for one passive
    /// on hover. None for a passive the build takes neither at the level nor after it (« Not
    /// taken »), and for a place no passive drawn has.
    #[must_use]
    pub fn passive_on_its_card<'build>(
        &self,
        build: &'build Build,
        drawn_place: DrawnPlace,
        level: u32,
    ) -> Option<PassiveOnItsCard<'build>> {
        let id = self.id_drawn_at(build, drawn_place)?;
        let takings: Vec<PassiveTaking<'build>> = build
            .passive_takings()
            .filter(|taking| taking.passive.id == id)
            .collect();
        if let Some(since) = build.passive_held_since(id, level, self) {
            return Some(PassiveOnItsCard {
                taken: TakenOnTheCard::Since(since),
                notes: notes_of(&takings, |levels| levels.contains(level)),
            });
        }
        let next_level = takings
            .iter()
            .map(|taking| taking.levels.first())
            .filter(|&first| first > level)
            .min()?;
        Some(PassiveOnItsCard {
            taken: TakenOnTheCard::Later(next_level),
            notes: notes_of(&takings, |levels| levels.first() == next_level),
        })
    }
}

/// The notes of the author on the takings of a passive whose levels say they are on its card
/// (`is_on_the_card`), each once, in the order of the file.
fn notes_of<'build>(
    takings: &[PassiveTaking<'build>],
    is_on_the_card: impl Fn(LevelRange) -> bool,
) -> Notes<'build> {
    let on_the_card = takings
        .iter()
        .filter(|taking| is_on_the_card(taking.levels));
    on_the_card.filter_map(|taking| taking.note).collect()
}

#[cfg(test)]
mod tests;
