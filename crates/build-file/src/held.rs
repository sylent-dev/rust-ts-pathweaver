//! What a build holds at a level of the character, as its file says (`specs.md`, The level):
//! each thing once, whatever the number of entries that set it there.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

use crate::levels::SupportLevels;
use crate::{Build, Entry, InventorySlot, LevelRange, Passive, Skill, Support};

/// A thing a build holds at a level (a gem, a passive, the item of a hint), once, with the
/// notes of its author on the entries that set it there.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Held<'a, T> {
    pub what: T,
    pub notes: Notes<'a>,
}

/// The notes of the author on the entries that set a thing at a level: several when two entries
/// set it with different notes. Each note once; two levels compare them as a set, so that
/// neither a note listed again nor the order of the entries is a change of note. Behind one
/// pointer, none without a note: most things have none, and a build of 139,797 supports that
/// turn holds each several times (`changes/large_files.rs`, before the limit of the entries of
/// 4i2b).
#[derive(Clone, Default)]
pub struct Notes<'a>(Option<Box<NoteLists<'a>>>);

/// The most notes of one thing its card shows (the owner, 2026-11-29: « si la gemme a 2000 notes,
/// c'est pas nécessaire »): a file of 2,000 entries can set one gem 2,000 times, each with
/// another note, where the gems of the corpus have one note at most.
pub const NOTES_SHOWN: usize = 100;

/// The notes of a thing as its card shows them: the first [`NOTES_SHOWN`], the others counted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShownNotes<'a> {
    /// In the order of the file.
    pub notes: Vec<&'a str>,
    /// How many notes come after them, not shown.
    pub more: usize,
}

/// The notes of a thing that has some, listed twice.
#[derive(Clone)]
struct NoteLists<'a> {
    /// In the order of the file, the author's.
    in_the_order_of_the_file: Vec<&'a str>,
    /// Sorted, as two levels compare them: sorted at each comparison, the 26,913 notes of a
    /// support that come in another order at every level took a second.
    sorted: Vec<&'a str>,
}

impl<'a> Notes<'a> {
    /// The notes, in the order of the file.
    pub fn iter(&self) -> impl Iterator<Item = &'a str> + '_ {
        let lists = self.0.iter();
        lists.flat_map(|lists| lists.in_the_order_of_the_file.iter().copied())
    }

    /// The first [`NOTES_SHOWN`] notes, in the order of the file, the others counted.
    #[must_use]
    pub fn shown(&self) -> ShownNotes<'a> {
        let all = self
            .0
            .as_ref()
            .map_or(&[][..], |lists| &lists.in_the_order_of_the_file);
        let notes: Vec<&'a str> = all.iter().take(NOTES_SHOWN).copied().collect();
        let more = all.len().saturating_sub(notes.len());
        ShownNotes { notes, more }
    }

    /// The notes sorted, as two levels compare them.
    fn sorted(&self) -> &[&'a str] {
        self.0.as_ref().map_or(&[], |lists| &lists.sorted)
    }
}

/// Each note once, where it first comes.
impl<'a> FromIterator<&'a str> for Notes<'a> {
    fn from_iter<I: IntoIterator<Item = &'a str>>(notes: I) -> Self {
        let mut seen = BTreeSet::new();
        let first_seen = notes.into_iter().filter(|note| seen.insert(*note));
        let in_the_order_of_the_file: Vec<&str> = first_seen.collect();
        let lists = (!in_the_order_of_the_file.is_empty()).then(|| NoteLists {
            in_the_order_of_the_file,
            sorted: seen.into_iter().collect(),
        });
        Self(lists.map(Box::new))
    }
}

/// The notes as a list, in the order of the file.
impl fmt::Debug for Notes<'_> {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.debug_list().entries(self.iter()).finish()
    }
}

/// The same notes, whatever their order.
impl PartialEq for Notes<'_> {
    fn eq(&self, other: &Self) -> bool {
        self.sorted() == other.sorted()
    }
}

impl Eq for Notes<'_> {}

/// A support on its skill, by their ids: the same support on two skills is two things.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct SupportOnSkill<'a> {
    pub id: &'a str,
    pub skill: &'a str,
}

impl<'a> SupportOnSkill<'a> {
    /// A support of a build on its skill.
    pub(crate) fn of(support: &'a Entry<Support>, skill: &'a Entry<Skill>) -> Self {
        Self {
            id: support.id(),
            skill: skill.id(),
        }
    }
}

/// The weapon set a passive is taken in. Ordered shared, set I, set II, as the changes and the
/// controls show them: the order of the variants is that order.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum WeaponSet {
    /// In both sets: a `weapon_set` of 0, left out, or that the game doesn't have.
    Shared,
    /// Set I, a `weapon_set` of 1.
    First,
    /// Set II, a `weapon_set` of 2.
    Second,
}

impl WeaponSet {
    /// Every weapon set a passive is taken in, in their order.
    pub const ALL: [Self; 3] = [Self::Shared, Self::First, Self::Second];
}

/// A passive an entry of a build takes in its weapon set, with the levels it takes it at and
/// the note of its author.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PassiveTaking<'a> {
    pub passive: PassiveInSet<'a>,
    pub levels: LevelRange,
    /// Without the spaces around it; none for an entry without a note.
    pub note: Option<&'a str>,
}

/// A passive in its weapon set: the same passive taken in set I and in set II is two things.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct PassiveInSet<'a> {
    pub id: &'a str,
    pub weapon_set: WeaponSet,
}

/// The item a hint of the inventory names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum HintItem<'a> {
    /// Its `unique_name`.
    Unique(&'a str),
    /// Without a unique: the first line of its text, as its author wrote it, markup included.
    Named(&'a str),
    /// A hint without a unique nor a text.
    Unnamed,
}

/// A hint on its slot, by its item and never by its place: the hints that share a slot (the
/// three charms of `Charm1`) are told apart by their item.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct HintOnSlot<'a> {
    /// The `inventory_id` of the slot.
    pub slot: &'a str,
    pub item: HintItem<'a>,
}

/// What a build holds at a level, each list in the order of the file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BuildAtLevel<'a> {
    /// The skills, by their id.
    pub skills: Vec<Held<'a, &'a str>>,
    /// The supports that apply with their skill.
    pub supports: Vec<Held<'a, SupportOnSkill<'a>>>,
    pub passives: Vec<Held<'a, PassiveInSet<'a>>>,
    /// The hints of the inventory, the note of each its whole text.
    pub hints: Vec<Held<'a, HintOnSlot<'a>>>,
}

/// What an entry of a build sets: a thing, at the levels the entry applies at, with the note
/// of its author.
pub(crate) struct Setting<'a, T> {
    pub what: T,
    /// None for an entry that applies at no level: an invalid interval, an entry ignored, a
    /// support whose levels never meet those of its skill.
    pub levels: Option<LevelRange>,
    pub note: Option<&'a str>,
}

impl Build {
    /// What the build holds at a level: the things of its entries that apply there. A support
    /// applies only where its skill does. Nothing at a level a character doesn't have. The
    /// reference of the tests and of the measures, which check the turns against it; the page
    /// reads the turns (`turning.rs`).
    #[must_use]
    pub fn at_level(&self, level: u32) -> BuildAtLevel<'_> {
        BuildAtLevel {
            skills: held_at(level, self.skill_settings()),
            supports: held_at(level, self.support_settings()),
            passives: held_at(level, self.passive_settings()),
            hints: held_at(level, self.hint_settings()),
        }
    }

    /// What each skill of the build sets, in the order of the file.
    pub(crate) fn skill_settings(&self) -> impl Iterator<Item = Setting<'_, &str>> {
        self.skills_read().map(|skill| Setting {
            what: skill.id(),
            levels: skill.levels(),
            note: text_without_spaces_around(skill.additional_text()),
        })
    }

    /// What each support of the build sets on its skill, in the order of the file, at the
    /// levels where both it and its skill apply.
    pub(crate) fn support_settings(&self) -> impl Iterator<Item = Setting<'_, SupportOnSkill<'_>>> {
        self.skills_read().flat_map(|skill| {
            skill.supports_read().map(move |support| Setting {
                what: SupportOnSkill::of(support, skill),
                levels: SupportLevels::of(support, skill).applying_levels(),
                note: text_without_spaces_around(support.additional_text()),
            })
        })
    }

    /// What each passive of the build sets, in the order of the file.
    pub(crate) fn passive_settings(&self) -> impl Iterator<Item = Setting<'_, PassiveInSet<'_>>> {
        self.passives_read().map(|passive| Setting {
            what: passive.in_set(),
            levels: passive.levels(),
            note: text_without_spaces_around(passive.additional_text()),
        })
    }

    /// The passives the build takes, an entry each, in the order of the file, with the levels
    /// it takes them at and the note of its author: an entry that applies at no level (an
    /// invalid interval, an entry ignored) takes none.
    pub fn passive_takings(&self) -> impl Iterator<Item = PassiveTaking<'_>> {
        let settings = self.passive_settings();
        settings.filter_map(|setting| {
            let Setting { what, levels, note } = setting;
            Some(PassiveTaking {
                passive: what,
                levels: levels?,
                note,
            })
        })
    }

    /// The ids of the passives the build takes at one level at least, in whichever weapon set.
    #[must_use]
    pub fn ids_of_passives_taken(&self) -> BTreeSet<&str> {
        let takings = self.passive_takings();
        takings.map(|taking| taking.passive.id).collect()
    }

    /// What each hint of the inventory sets, in the order of the file, its note its whole text.
    pub(crate) fn hint_settings(&self) -> impl Iterator<Item = Setting<'_, HintOnSlot<'_>>> {
        self.hints_read().map(|hint| Setting {
            what: hint.on_slot(),
            levels: hint.levels(),
            note: text_without_spaces_around(hint.additional_text.as_deref()),
        })
    }
}

impl Entry<Passive> {
    /// The passive in its weapon set, as a build holds it.
    #[must_use]
    pub fn in_set(&self) -> PassiveInSet<'_> {
        PassiveInSet {
            id: self.id(),
            weapon_set: self.weapon_set(),
        }
    }

    /// The weapon set the passive is taken in: both for a passive written as its id alone.
    #[must_use]
    pub fn weapon_set(&self) -> WeaponSet {
        let weapon_set = match self {
            Self::Id(_) => None,
            Self::Detailed(passive) => passive.weapon_set.get(),
        };
        match weapon_set {
            Some(1) => WeaponSet::First,
            Some(2) => WeaponSet::Second,
            None | Some(_) => WeaponSet::Shared,
        }
    }
}

impl InventorySlot {
    /// The hint on its slot, as a build holds it.
    #[must_use]
    pub fn on_slot(&self) -> HintOnSlot<'_> {
        HintOnSlot {
            slot: &self.inventory_id,
            item: self.item(),
        }
    }

    /// The item the hint names: its unique, or the first line of its text once the spaces
    /// around the text are taken off.
    fn item(&self) -> HintItem<'_> {
        if let Some(unique) = text_without_spaces_around(self.unique_name.as_deref()) {
            return HintItem::Unique(unique);
        }
        let text = text_without_spaces_around(self.additional_text.as_deref());
        text.map_or(HintItem::Unnamed, |text| {
            HintItem::Named(first_line_and_rest(text).0)
        })
    }

    /// The text of the hint as its card shows it under the item (`specs.md`, Window layout):
    /// without the spaces around it, and without its first line for a hint without a unique, since
    /// that line names the item, the title of the card; none when nothing is left.
    pub(crate) fn note_under_item(&self) -> Option<&str> {
        let text = text_without_spaces_around(self.additional_text.as_deref())?;
        match self.item() {
            HintItem::Unique(_) => Some(text),
            HintItem::Named(_) | HintItem::Unnamed => {
                text_without_spaces_around(first_line_and_rest(text).1)
            }
        }
    }
}

/// The text of a hint cut at the end of its first line, read as written, before its markup: that
/// line without the spaces at its end, which names the item of a hint without a unique, then the
/// rest, none for a text of one line.
fn first_line_and_rest(text: &str) -> (&str, Option<&str>) {
    match text.split_once('\n') {
        Some((first_line, rest)) => (first_line.trim_end(), Some(rest)),
        None => (text.trim_end(), None),
    }
}

/// A text of the file without the spaces around it, none when nothing is left: the note of an
/// entry, as two levels compare it and its row shows it, and the name of a unique.
pub(crate) fn text_without_spaces_around(text: Option<&str>) -> Option<&str> {
    text.map(str::trim).filter(|text| !text.is_empty())
}

/// What a list of a build holds at a level: the things its entries set there.
fn held_at<'a, T: Ord + Copy>(
    level: u32,
    settings: impl Iterator<Item = Setting<'a, T>>,
) -> Vec<Held<'a, T>> {
    let applying = settings.filter(|setting| {
        let levels = setting.levels;
        levels.is_some_and(|levels| levels.contains(level))
    });
    held_once(applying.map(|setting| (setting.what, setting.note)))
}

/// Each thing once, in the order it first comes in, with the notes of all its entries.
fn held_once<'a, T: Ord + Copy>(
    entries: impl Iterator<Item = (T, Option<&'a str>)>,
) -> Vec<Held<'a, T>> {
    let things = grouped_in_order_of_first_entry(entries).into_iter();
    things
        .map(|(what, notes)| Held {
            what,
            notes: notes.into_iter().collect(),
        })
        .collect()
}

/// Each key once, in the order of its first entry, with the values of all its entries in their
/// order, each entry giving none or several (the note of a thing, which it may lack). The place
/// of each key is kept in a sorted table: searching a list for every entry took 6 seconds for a
/// file of 10,000 passives (`changes/large_files.rs`, before the limit of the entries of 4i2b).
/// A key without a value allocates no list: tried with one value per entry, the note of a thing
/// as an `Option`, each thing without a note got a list of one `None`, and what a build holds at
/// each of its 100 levels was read 30 % slower (`the_totals_of_a_file_of_the_most_entries_are_counted_in_a_few_milliseconds`
/// of `changes/large_files.rs`, 2026-12-05).
pub(crate) fn grouped_in_order_of_first_entry<K: Ord + Copy, V>(
    entries: impl Iterator<Item = (K, impl IntoIterator<Item = V>)>,
) -> Vec<(K, Vec<V>)> {
    let mut groups: Vec<(K, Vec<V>)> = Vec::new();
    let mut places: BTreeMap<K, usize> = BTreeMap::new();
    for (key, values) in entries {
        let place = *places.entry(key).or_insert(groups.len());
        match groups.get_mut(place) {
            Some((_, group)) => group.extend(values),
            None => groups.push((key, values.into_iter().collect())),
        }
    }
    groups
}

#[cfg(test)]
mod tests;
