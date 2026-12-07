//! What changes at a level of a build (`specs.md`, The level): what it holds at the level
//! against what it held at the level before, read from its file alone.

use std::collections::{BTreeMap, BTreeSet};

use crate::turning::Turn;
use crate::{
    Build, BuildAtLevel, Held, HintItem, HintOnSlot, Notes, PassiveInSet, SupportOnSkill, WeaponSet,
};

/// One change of a build at a level, a line of the window of « N changes »: a gem, a hint or a
/// note counts as one change, each group of passives as one.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Change<'a> {
    /// A skill comes, with the supports that come with it, by their ids.
    SkillAdded {
        skill: Held<'a, &'a str>,
        supports: Vec<Held<'a, &'a str>>,
    },
    /// A skill goes, and its supports with it.
    SkillRemoved { id: &'a str },
    /// A support comes onto a skill already there.
    SupportAdded(Held<'a, SupportOnSkill<'a>>),
    /// A support leaves a skill that stays.
    SupportRemoved(SupportOnSkill<'a>),
    /// The passives taken in a group, by their ids.
    PassivesTaken {
        group: PassiveGroup,
        passives: Vec<Held<'a, &'a str>>,
    },
    /// The passives given back, of every weapon set: a respec.
    PassivesGivenBack(Vec<PassiveInSet<'a>>),
    /// A hint comes on a slot.
    HintAdded(Held<'a, HintOnSlot<'a>>),
    /// A hint comes on a slot where the hint of another item goes, the only ones to come and
    /// to go there: where several do, the file doesn't say which replaces which.
    HintReplaced {
        hint: Held<'a, HintOnSlot<'a>>,
        before: HintItem<'a>,
    },
    /// A hint goes.
    HintRemoved(HintOnSlot<'a>),
    /// A skill that stays is set again with other notes of its author: the new ones.
    SkillNoteChanged(Held<'a, &'a str>),
    /// A support that stays on its skill is set again with other notes: the new ones.
    SupportNoteChanged(Held<'a, SupportOnSkill<'a>>),
    /// A hint that stays is set again with another text: the new one.
    HintTextChanged(Held<'a, HintOnSlot<'a>>),
}

impl Change<'_> {
    /// Whether the change makes a marker of its level: every change but the passives taken,
    /// which a file can add at every level.
    fn makes_marker(&self) -> bool {
        match self {
            Self::PassivesTaken { .. } => false,
            Self::SkillAdded { .. }
            | Self::SkillRemoved { .. }
            | Self::SupportAdded(_)
            | Self::SupportRemoved(_)
            | Self::PassivesGivenBack(_)
            | Self::HintAdded(_)
            | Self::HintReplaced { .. }
            | Self::HintRemoved(_)
            | Self::SkillNoteChanged(_)
            | Self::SupportNoteChanged(_)
            | Self::HintTextChanged(_) => true,
        }
    }
}

/// A group of the passives taken at a level, each one change: those of a weapon set, or the own
/// passives of an ascendancy, whatever their weapon set (`specs.md`, The level).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PassiveGroup {
    WeaponSet(WeaponSet),
    Ascendancy,
}

/// Which passives are the own passives of an ascendancy, which a build file doesn't say: the
/// tree of the game tells them (`specs.md`, The level). A seam between the changes of a file and
/// the tree, which the crate of the tree fills, the tests with passives written by hand, and
/// [`WithoutTheTree`] while the page has no tree.
pub trait AscendancyPassives {
    /// Whether the passive of this id is one of the own passives of an ascendancy, of any
    /// ascendancy.
    fn is_of_an_ascendancy(&self, passive_id: &str) -> bool;
}

/// No passive of an ascendancy, the tree unknown: every passive taken counts with those of its
/// weapon set, as the file alone tells them.
#[derive(Debug, Clone, Copy)]
pub struct WithoutTheTree;

impl AscendancyPassives for WithoutTheTree {
    fn is_of_an_ascendancy(&self, _passive_id: &str) -> bool {
        false
    }
}

/// The changes of a build at one of its levels.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LevelChanges<'a> {
    pub level: u32,
    /// At least one, in the order of the categories.
    pub changes: Vec<Change<'a>>,
}

/// The most changes of a level the window of « N changes » draws (`specs.md`, Window layout): a file
/// made to cost drew 139,797 lines in 8.4 s (`web/src/lib/level/level-changes-cost.browser.spec.ts`),
/// where the levels of the corpus change 27 things at most.
pub const CHANGES_SHOWN: usize = 200;

/// The changes of a level as its window shows them: the first [`CHANGES_SHOWN`], the others
/// counted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShownChanges<'a> {
    /// In the order of the categories.
    pub changes: Vec<Change<'a>>,
    /// How many changes come after them, not shown.
    pub more: usize,
}

/// Where a build changes over its levels, as far as the page moves among them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChangingLevels {
    /// The markers: the levels where the build changes, from the lowest to the highest, but
    /// those where it only takes passives, which a file can add at every level.
    pub markers: Vec<u32>,
    /// How many changes each level where something changes has, the passives taken included,
    /// from the lowest to the highest: « N changes » in the level band.
    pub change_counts: Vec<LevelChangeCount>,
}

/// How many changes a level has, the lines of its window of « N changes ».
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct LevelChangeCount {
    pub level: u32,
    /// At least one.
    pub change_count: usize,
}

impl ChangingLevels {
    /// Whether the build is a snapshot, the same at every level it covers: nothing changes at
    /// any of them, the passives taken included (`specs.md`, The level).
    #[must_use]
    pub fn is_snapshot(&self) -> bool {
        self.change_counts.is_empty()
    }
}

impl Build {
    /// What changes at each level of the build where something does, from the lowest to the
    /// highest. Nothing changes at the lowest level it covers, which nothing comes before to
    /// compare with. The reference of the tests and of the measures, which check the changes of
    /// each level alone against it; the page reads one level at a time
    /// ([`Build::shown_changes_at`], [`Build::changing_levels`]).
    #[must_use]
    pub fn changes_by_level(
        &self,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> Vec<LevelChanges<'_>> {
        self.levels_with_changes(ascendancy_passives).collect()
    }

    /// What changes at `level`, in the order of the categories: the lines of its window of
    /// « N changes », read from that level alone, never from those before it, whose changes the
    /// page doesn't show; none where nothing does, at the lowest level the build covers and
    /// at a level it doesn't cover.
    #[must_use]
    pub fn changes_at(
        &self,
        level: u32,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> Vec<Change<'_>> {
        let turn = self.turn_at(level);
        let changes = turn.map(|turn| turn.changes(ascendancy_passives));
        changes.unwrap_or_default()
    }

    /// What changes at `level` as its window shows it: its first [`CHANGES_SHOWN`] changes, in
    /// the order of the categories, and how many come after them.
    #[must_use]
    pub fn shown_changes_at(
        &self,
        level: u32,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> ShownChanges<'_> {
        let mut changes = self.changes_at(level, ascendancy_passives);
        let more = changes.len().saturating_sub(CHANGES_SHOWN);
        changes.truncate(CHANGES_SHOWN);
        ShownChanges { changes, more }
    }

    /// The changes of each level where something does, from the lowest to the highest, read
    /// as they are asked for.
    fn levels_with_changes(
        &self,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> impl Iterator<Item = LevelChanges<'_>> {
        self.turns().filter_map(move |turn| {
            let level = turn.level;
            let changes = turn.changes(ascendancy_passives);
            (!changes.is_empty()).then_some(LevelChanges { level, changes })
        })
    }

    /// The markers of the build and how many changes each level has, from one reading of its
    /// levels. The changes of a level are let go before those of the next are read: gathered,
    /// those of a support whose note changes at every level beside 27,719 others held 45 MB
    /// (`changes/large_files.rs`, before the limit of the entries of 4i2b).
    #[must_use]
    pub fn changing_levels(&self, ascendancy_passives: &dyn AscendancyPassives) -> ChangingLevels {
        let mut markers = Vec::new();
        let mut change_counts = Vec::new();
        for level in self.levels_with_changes(ascendancy_passives) {
            if level.changes.iter().any(Change::makes_marker) {
                markers.push(level.level);
            }
            change_counts.push(LevelChangeCount {
                level: level.level,
                change_count: level.changes.len(),
            });
        }
        ChangingLevels {
            markers,
            change_counts,
        }
    }
}

impl<'a> Turn<'a> {
    /// What changes at the level of the turn. A level is compared with the one before on what
    /// turns there alone (`turning.rs`): every other thing is held at both alike.
    fn changes(self, ascendancy_passives: &dyn AscendancyPassives) -> Vec<Change<'a>> {
        self.held
            .changes_since(&self.held_before, ascendancy_passives)
    }
}

impl<'a> BuildAtLevel<'a> {
    /// What changes from the level before to this one, in the order of the categories: the
    /// skills, the supports, the passives, the hints of the inventory, the notes; each in the
    /// order of the file, the passives taken in their groups. A thing held at both levels
    /// changes nothing, whatever the entries that set it, unless its notes differ. Given the
    /// things that turn at the level alone, with the skills of the supports among them
    /// (`Turn`), it gives the changes of the whole build.
    fn changes_since(
        &self,
        before: &Self,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> Vec<Change<'a>> {
        let mut changes = self.gem_changes_since(before);
        changes.extend(self.passive_changes_since(before, ascendancy_passives));
        changes.extend(self.hint_changes_since(before));
        changes.extend(self.note_changes_since(before));
        changes
    }

    /// The skills that come, with their supports, and go; then the supports that come onto a
    /// skill already there, and leave one that stays.
    fn gem_changes_since(&self, before: &Self) -> Vec<Change<'a>> {
        let skills_of = |held: &Self| -> BTreeSet<&'a str> {
            held.skills.iter().map(|skill| skill.what).collect()
        };
        let (skills, skills_before) = (skills_of(self), skills_of(before));
        let mut supports_of: BTreeMap<&str, Vec<Held<'a, &'a str>>> = BTreeMap::new();
        for support in &self.supports {
            let of_skill = supports_of.entry(support.what.skill).or_default();
            of_skill.push(support.named(support.what.id));
        }
        let skills_added = things_absent_from(&self.skills, &before.skills).map(|skill| {
            let supports = supports_of.get(skill.what).cloned().unwrap_or_default();
            Change::SkillAdded {
                skill: skill.clone(),
                supports,
            }
        });
        let skills_removed = things_absent_from(&before.skills, &self.skills)
            .map(|skill| Change::SkillRemoved { id: skill.what });
        let supports_added = things_absent_from(&self.supports, &before.supports)
            .filter(|support| skills_before.contains(support.what.skill))
            .map(|support| Change::SupportAdded(support.clone()));
        let supports_removed = things_absent_from(&before.supports, &self.supports)
            .filter(|support| skills.contains(support.what.skill))
            .map(|support| Change::SupportRemoved(support.what));
        skills_added
            .chain(skills_removed)
            .chain(supports_added)
            .chain(supports_removed)
            .collect()
    }

    /// The passives taken, one change for each group that takes some (shared, set I, set II,
    /// the ascendancy), then those given back, of every group, in one change. A passive of an
    /// ascendancy is one thing whatever its weapon sets, known by its id: taken when the build
    /// starts to hold it in a set or another, once, with the notes of all its entries; given
    /// back when it holds it in none.
    fn passive_changes_since(
        &self,
        before: &Self,
        ascendancy_passives: &dyn AscendancyPassives,
    ) -> Vec<Change<'a>> {
        let ascendancy_ids_held = |held: &Self| -> BTreeSet<&'a str> {
            let ids = held.passives.iter().map(|passive| passive.what.id);
            ids.filter(|id| ascendancy_passives.is_of_an_ascendancy(id))
                .collect()
        };
        let (ascendancy_ids_before, ascendancy_ids_now) =
            (ascendancy_ids_held(before), ascendancy_ids_held(self));
        let (mut shared, mut first, mut second) = (Vec::new(), Vec::new(), Vec::new());
        let mut ascendancy: Vec<Held<'a, &'a str>> = Vec::new();
        let mut place_in_ascendancy: BTreeMap<&'a str, usize> = BTreeMap::new();
        for passive in things_absent_from(&self.passives, &before.passives) {
            let id = passive.what.id;
            let taken_in_group = match PassiveGroup::of(passive.what, ascendancy_passives) {
                PassiveGroup::WeaponSet(WeaponSet::Shared) => &mut shared,
                PassiveGroup::WeaponSet(WeaponSet::First) => &mut first,
                PassiveGroup::WeaponSet(WeaponSet::Second) => &mut second,
                PassiveGroup::Ascendancy if ascendancy_ids_before.contains(id) => continue,
                PassiveGroup::Ascendancy => {
                    let taken_already = place_in_ascendancy
                        .get(id)
                        .and_then(|place| ascendancy.get_mut(*place));
                    if let Some(taken) = taken_already {
                        let notes = taken.notes.iter().chain(passive.notes.iter()).collect();
                        taken.notes = notes;
                        continue;
                    }
                    place_in_ascendancy.insert(id, ascendancy.len());
                    &mut ascendancy
                }
            };
            taken_in_group.push(passive.named(id));
        }
        let taken = [
            (PassiveGroup::WeaponSet(WeaponSet::Shared), shared),
            (PassiveGroup::WeaponSet(WeaponSet::First), first),
            (PassiveGroup::WeaponSet(WeaponSet::Second), second),
            (PassiveGroup::Ascendancy, ascendancy),
        ];
        let taken = taken
            .into_iter()
            .filter(|(_, passives)| !passives.is_empty());
        let mut changes: Vec<Change<'a>> = taken
            .map(|(group, passives)| Change::PassivesTaken { group, passives })
            .collect();
        let mut ascendancy_ids_given_back = BTreeSet::new();
        let given_back: Vec<PassiveInSet<'a>> =
            things_absent_from(&before.passives, &self.passives)
                .map(|passive| passive.what)
                .filter(|passive| {
                    let id = passive.id;
                    !ascendancy_passives.is_of_an_ascendancy(id)
                        || (!ascendancy_ids_now.contains(id)
                            && ascendancy_ids_given_back.insert(id))
                })
                .collect();
        if !given_back.is_empty() {
            changes.push(Change::PassivesGivenBack(given_back));
        }
        changes
    }

    /// The hints that come, those that replace another, those that go.
    fn hint_changes_since(&self, before: &Self) -> Vec<Change<'a>> {
        let coming: Vec<_> = things_absent_from(&self.hints, &before.hints).collect();
        let going: Vec<_> = things_absent_from(&before.hints, &self.hints).collect();
        let (only_coming, only_going) = (only_on_their_slot(&coming), only_on_their_slot(&going));
        // The item a hint that comes replaces: the one that goes from its slot, when one hint
        // comes and one goes there.
        let replaced_on = |slot| {
            let replaced = only_going.get(slot)?;
            only_coming.get(slot).map(|_| replaced.item)
        };
        let added = coming
            .iter()
            .filter(|hint| replaced_on(hint.what.slot).is_none());
        let added = added.map(|hint| Change::HintAdded((*hint).clone()));
        let replaced = coming.iter().filter_map(|hint| {
            replaced_on(hint.what.slot).map(|before| Change::HintReplaced {
                hint: (*hint).clone(),
                before,
            })
        });
        let removed = going
            .iter()
            .filter(|hint| replaced_on(hint.what.slot).is_none());
        let removed = removed.map(|hint| Change::HintRemoved(hint.what));
        added.chain(replaced).chain(removed).collect()
    }

    /// The skills, the supports and the hints held at both levels whose notes differ.
    fn note_changes_since(&self, before: &Self) -> Vec<Change<'a>> {
        let skills = things_with_other_notes(&self.skills, &before.skills);
        let supports = things_with_other_notes(&self.supports, &before.supports);
        let hints = things_with_other_notes(&self.hints, &before.hints);
        skills
            .map(|skill| Change::SkillNoteChanged(skill.clone()))
            .chain(supports.map(|support| Change::SupportNoteChanged(support.clone())))
            .chain(hints.map(|hint| Change::HintTextChanged(hint.clone())))
            .collect()
    }
}

impl PassiveGroup {
    /// The group of a passive taken: the ascendancy for one of its own passives, else its
    /// weapon set.
    fn of(passive: PassiveInSet<'_>, ascendancy_passives: &dyn AscendancyPassives) -> Self {
        if ascendancy_passives.is_of_an_ascendancy(passive.id) {
            Self::Ascendancy
        } else {
            Self::WeaponSet(passive.weapon_set)
        }
    }
}

impl<'a, T> Held<'a, T> {
    /// The thing under another name, with its notes: a support by its id alone, under its
    /// skill.
    fn named<N>(&self, what: N) -> Held<'a, N> {
        Held {
            what,
            notes: self.notes.clone(),
        }
    }
}

/// The things of `held` that `others` doesn't hold, in their order.
fn things_absent_from<'h, 'a, T: Ord>(
    held: &'h [Held<'a, T>],
    others: &'h [Held<'a, T>],
) -> impl Iterator<Item = &'h Held<'a, T>> {
    let others: BTreeSet<&T> = others.iter().map(|held| &held.what).collect();
    held.iter().filter(move |held| !others.contains(&held.what))
}

/// The things of `held` that `before` held too, with other notes.
fn things_with_other_notes<'h, 'a, T: Ord>(
    held: &'h [Held<'a, T>],
    before: &'h [Held<'a, T>],
) -> impl Iterator<Item = &'h Held<'a, T>> {
    let notes_before: BTreeMap<&T, &Notes> = before
        .iter()
        .map(|held| (&held.what, &held.notes))
        .collect();
    held.iter().filter(move |held| {
        let notes_before = notes_before.get(&held.what);
        notes_before.is_some_and(|notes_before| **notes_before != held.notes)
    })
}

/// The hints of a list that are the only one on their slot, by their slot.
fn only_on_their_slot<'a>(
    hints: &[&Held<'a, HintOnSlot<'a>>],
) -> BTreeMap<&'a str, HintOnSlot<'a>> {
    let mut on_slot: BTreeMap<&str, Vec<HintOnSlot<'a>>> = BTreeMap::new();
    for hint in hints {
        on_slot.entry(hint.what.slot).or_default().push(hint.what);
    }
    let only = on_slot
        .into_iter()
        .filter_map(|(slot, hints)| match hints.as_slice() {
            &[only] => Some((slot, only)),
            _ => None,
        });
    only.collect()
}

#[cfg(test)]
mod corpus;
#[cfg(test)]
pub(crate) mod fixtures;
#[cfg(test)]
mod large_files;
#[cfg(test)]
mod tests;
