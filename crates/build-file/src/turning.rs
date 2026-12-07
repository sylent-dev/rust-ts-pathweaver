//! The turns of a build: at each level, the things an entry starts to set there or has just
//! stopped setting, with what the build holds of them and held at the level before. Any other
//! thing is held at both levels alike and changes nothing, so that the changes of a level are
//! read from what turns at it, never from the whole build: a snapshot of 115,606 passives
//! beside a skill written again at each level took 8.3 s (`changes/large_files.rs`, before the
//! limit of the entries of 4i2b, which now refuses such a file).

use std::collections::{BTreeMap, BTreeSet};

use crate::held::Setting;
use crate::{
    Build, BuildAtLevel, Held, HintOnSlot, LevelRange, Notes, PassiveInSet, SupportOnSkill,
    WeaponSet,
};

/// A level of a build, with what turns there.
pub(crate) struct Turn<'a> {
    pub level: u32,
    /// What the build held at the level before, of the things that turn and of the skills of
    /// the supports that do.
    pub held_before: BuildAtLevel<'a>,
    /// What the build holds at the level, of the same things. Compared with `held_before`, it
    /// gives the changes of the whole build at the level.
    pub held: BuildAtLevel<'a>,
}

impl Build {
    /// The turns of the build at each level it covers but the lowest, which nothing comes
    /// before, from the lowest to the highest, read as they are asked for.
    pub(crate) fn turns(&self) -> impl Iterator<Item = Turn<'_>> {
        let covered = self.covered_levels();
        let after_the_lowest =
            LevelRange::between(covered.first().saturating_add(1), covered.last());
        after_the_lowest.into_iter().flat_map(|turning_levels| {
            let mut lists = self.lists(turning_levels);
            let levels = turning_levels.first()..=turning_levels.last();
            levels.map(move |level| lists.turn(level.saturating_sub(1), level))
        })
    }

    /// The turn of the build at `level` alone, without reading the levels before it: none at
    /// the lowest level it covers, which nothing comes before, nor at a level it doesn't cover.
    pub(crate) fn turn_at(&self, level: u32) -> Option<Turn<'_>> {
        let covered = self.covered_levels();
        let before = level.checked_sub(1)?;
        if !(covered.contains(before) && covered.contains(level)) {
            return None;
        }
        let mut lists = self.lists(LevelRange::between(level, level)?);
        Some(lists.turn(before, level))
    }

    /// The lists of the build, as the turns at `turning_levels` read them: each of these
    /// levels has a level before it that the build covers.
    fn lists(&self, turning_levels: LevelRange) -> Lists<'_> {
        let supports = ListTurns::new(
            || self.support_settings(),
            turning_levels,
            |_| BTreeMap::new(),
        );
        // A support comes onto a skill already there, or leaves one that stays: its change is
        // read with its skill, which may hold at both levels without turning.
        let skills_of_turning_supports = supports.turning.iter().map(|(level, supports)| {
            let skills: BTreeSet<&str> = supports.iter().map(|support| support.skill).collect();
            (*level, skills)
        });
        let skills_of_turning_supports = skills_of_turning_supports.collect();
        Lists {
            skills: ListTurns::new(
                || self.skill_settings(),
                turning_levels,
                |_| skills_of_turning_supports,
            ),
            supports,
            passives: ListTurns::new(
                || self.passive_settings(),
                turning_levels,
                same_passives_in_the_other_sets,
            ),
            hints: ListTurns::new(|| self.hint_settings(), turning_levels, |_| BTreeMap::new()),
        }
    }
}

/// The lists of a build, each as its turns read it.
struct Lists<'a> {
    skills: ListTurns<'a, &'a str>,
    supports: ListTurns<'a, SupportOnSkill<'a>>,
    passives: ListTurns<'a, PassiveInSet<'a>>,
    hints: ListTurns<'a, HintOnSlot<'a>>,
}

impl<'a> Lists<'a> {
    /// The turn of a level, `before` the level before it. The lists keep each thing as they
    /// last read it: their levels are read once each, from the lowest to the highest.
    fn turn(&mut self, before: u32, level: u32) -> Turn<'a> {
        let (skills_before, skills) = self.skills.read(before, level);
        let (supports_before, supports) = self.supports.read(before, level);
        let (passives_before, passives) = self.passives.read(before, level);
        let (hints_before, hints) = self.hints.read(before, level);
        Turn {
            level,
            held_before: BuildAtLevel {
                skills: skills_before,
                supports: supports_before,
                passives: passives_before,
                hints: hints_before,
            },
            held: BuildAtLevel {
                skills,
                supports,
                passives,
                hints,
            },
        }
    }
}

/// Things of a list, by a level of the build.
type ThingsByLevel<T> = BTreeMap<u32, BTreeSet<T>>;

/// An entry of a thing a list reads, with the levels it applies at and its note.
struct PlacedEntry<'a> {
    /// The place of its thing among the things the list reads, sorted (`ListTurns::things_read`).
    place_of_thing_among_things_read: usize,
    /// Its own place among the entries of the list, in the order of the file.
    place_among_entries: usize,
    levels: LevelRange,
    note: Option<&'a str>,
}

/// The notes a list holds of a thing at a level, after the place, among the entries of the
/// list, of the first entry that sets it there: a list holds its things in the order of those
/// places. None when no entry sets it there.
type PlacedNotes<'a> = Option<(usize, Notes<'a>)>;

/// A thing a list reads at some level.
struct ThingRead<'a, T> {
    what: T,
    /// What the list holds of it, as last read, none before its first reading: a thing holds
    /// the same until it turns, and it is read again at each level it turns at.
    last_read: Option<PlacedNotes<'a>>,
}

/// The passives that turn at each level, in the weapon sets they don't turn in: a passive of an
/// ascendancy is one thing whatever its sets (`changes.rs`), so that its change is read with
/// the entries of it that hold at both levels without turning.
fn same_passives_in_the_other_sets<'a>(
    turning: &ThingsByLevel<PassiveInSet<'a>>,
) -> ThingsByLevel<PassiveInSet<'a>> {
    let every_set = [WeaponSet::Shared, WeaponSet::First, WeaponSet::Second];
    let in_the_other_sets = turning.iter().map(|(level, passives)| {
        let others = passives.iter().flat_map(|passive| {
            let other_sets = every_set
                .into_iter()
                .filter(|set| *set != passive.weapon_set);
            other_sets.map(|weapon_set| PassiveInSet {
                id: passive.id,
                weapon_set,
            })
        });
        (*level, others.collect())
    });
    in_the_other_sets.collect()
}

/// One list of a build (its skills, its passives…) as its turns read it.
struct ListTurns<'a, T> {
    /// The things that turn at each level its turns read: those an entry starts to set there,
    /// or has just stopped setting.
    turning: ThingsByLevel<T>,
    /// The things read beside those that turn at a level, as they held at the level before.
    beside: ThingsByLevel<T>,
    /// The things read at a level, sorted: an entry knows its thing by its place among them.
    things_read: Vec<ThingRead<'a, T>>,
    /// The entries that apply at a level, of the things read at one, by the place of their
    /// thing then in the order of the file. In one list, as the things are: a list of entries
    /// and a place in a sorted table for each thing held 41 MB more for 139,797 supports of
    /// one entry each (`changes/large_files.rs`, before the limit of the entries of 4i2b).
    entries: Vec<PlacedEntry<'a>>,
}

impl<'a, T: Ord + Copy> ListTurns<'a, T> {
    /// A list of a build as the turns at `turning_levels` read it, from its entries, read
    /// twice, with the things to read beside those that turn, which `beside_turning` gives from
    /// them. The entries of a thing no level reads are left out: a build whose passives are all
    /// held at every level keeps none.
    fn new<S: Iterator<Item = Setting<'a, T>>>(
        settings: impl Fn() -> S,
        turning_levels: LevelRange,
        beside_turning: impl FnOnce(&ThingsByLevel<T>) -> ThingsByLevel<T>,
    ) -> Self {
        let mut turning = ThingsByLevel::new();
        for setting in settings() {
            let levels_it_turns_at = setting.levels.map(|levels| {
                let after_the_last = levels.last().saturating_add(1);
                [levels.first(), after_the_last]
            });
            for level in levels_it_turns_at.into_iter().flatten() {
                if turning_levels.contains(level) {
                    turning.entry(level).or_default().insert(setting.what);
                }
            }
        }
        let beside = beside_turning(&turning);
        let read_at_a_level = turning.values().chain(beside.values()).flatten();
        let mut read_at_a_level: Vec<T> = read_at_a_level.copied().collect();
        read_at_a_level.sort_unstable();
        read_at_a_level.dedup();
        let things_read = read_at_a_level.into_iter().map(|what| ThingRead {
            what,
            last_read: None,
        });
        let things_read: Vec<ThingRead<'a, T>> = things_read.collect();
        let mut entries = Vec::new();
        for (place_among_entries, setting) in settings().enumerate() {
            let Some(levels) = setting.levels else {
                continue;
            };
            let among_things_read =
                things_read.binary_search_by(|read| read.what.cmp(&setting.what));
            if let Ok(place_of_thing_among_things_read) = among_things_read {
                let note = setting.note;
                entries.push(PlacedEntry {
                    place_of_thing_among_things_read,
                    place_among_entries,
                    levels,
                    note,
                });
            }
        }
        entries.sort_unstable_by_key(|entry| {
            let of_thing = entry.place_of_thing_among_things_read;
            (of_thing, entry.place_among_entries)
        });
        Self {
            turning,
            beside,
            things_read,
            entries,
        }
    }

    /// What the list held at the level `before` and what it holds at `level`, of the things
    /// read there, each as the whole list read at that level holds them: in the order of the
    /// file, with the notes of all their entries.
    fn read(&mut self, before: u32, level: u32) -> (Vec<Held<'a, T>>, Vec<Held<'a, T>>) {
        let (mut held_before, mut held) = (Vec::new(), Vec::new());
        let placed = |what: T, notes: PlacedNotes<'a>| {
            notes.map(|(place_of_first_entry, notes)| (place_of_first_entry, Held { what, notes }))
        };
        let turning = self.turning.get(&level);
        for thing in turning.into_iter().flatten() {
            let Some((read, entries)) = thing_read(&mut self.things_read, &self.entries, thing)
            else {
                continue;
            };
            let now = notes_at(entries, level);
            let last_read = read.last_read.replace(now.clone());
            let as_before = last_read.unwrap_or_else(|| notes_at(entries, before));
            held_before.extend(placed(*thing, as_before));
            held.extend(placed(*thing, now));
        }
        let turns = |thing: &T| turning.is_some_and(|turning| turning.contains(thing));
        let beside = self.beside.get(&level);
        for thing in beside.into_iter().flatten().filter(|thing| !turns(thing)) {
            let Some((read, entries)) = thing_read(&mut self.things_read, &self.entries, thing)
            else {
                continue;
            };
            let as_before = read
                .last_read
                .get_or_insert_with(|| notes_at(entries, before));
            held_before.extend(placed(*thing, as_before.clone()));
            held.extend(placed(*thing, as_before.clone()));
        }
        (
            in_the_order_of_the_file(held_before),
            in_the_order_of_the_file(held),
        )
    }
}

/// A thing among those a list reads at some level, sorted, with its entries among those of
/// the list, sorted by the place of their thing among the things read.
fn thing_read<'l, 'a, T: Ord>(
    things_read: &'l mut [ThingRead<'a, T>],
    entries: &'l [PlacedEntry<'a>],
    thing: &T,
) -> Option<(&'l mut ThingRead<'a, T>, &'l [PlacedEntry<'a>])> {
    let among_things_read = things_read.binary_search_by(|read| read.what.cmp(thing));
    let place_among_things_read = among_things_read.ok()?;
    let place_of_thing = |entry: &PlacedEntry<'a>| entry.place_of_thing_among_things_read;
    let first = entries.partition_point(|entry| place_of_thing(entry) < place_among_things_read);
    let after_the_last =
        entries.partition_point(|entry| place_of_thing(entry) <= place_among_things_read);
    let entries_of_thing = entries.get(first..after_the_last)?;
    Some((
        things_read.get_mut(place_among_things_read)?,
        entries_of_thing,
    ))
}

/// The notes of a thing as its list holds it at a level, from its entries: those of the
/// entries that set it there. None when none does.
fn notes_at<'a>(entries: &[PlacedEntry<'a>], level: u32) -> PlacedNotes<'a> {
    let mut applying = entries
        .iter()
        .filter(|entry| entry.levels.contains(level))
        .peekable();
    let place_of_first_entry = applying.peek()?.place_among_entries;
    let notes = applying.filter_map(|entry| entry.note).collect();
    Some((place_of_first_entry, notes))
}

/// The things held, by the place, among the entries of their list, of the first entry that
/// sets each.
fn in_the_order_of_the_file<T>(mut held: Vec<(usize, Held<'_, T>)>) -> Vec<Held<'_, T>> {
    held.sort_unstable_by_key(|(place_of_first_entry, _)| *place_of_first_entry);
    held.into_iter().map(|(_, held)| held).collect()
}

#[cfg(test)]
mod tests;
