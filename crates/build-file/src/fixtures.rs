//! What the tests of several modules share: the builds they read, and the things they expect
//! a build to hold.

use std::collections::BTreeMap;
use std::path::Path;

use serde_json::{Value, json};

use crate::{
    AscendancyPassives, Build, Held, HintItem, HintOnSlot, LevelRange, PassiveGroup,
    PassiveInGroup, PassiveInSet, SupportOnSkill, WeaponSet,
};

/// A build of the given fields, written as in a file, under a name of its own.
pub fn build(fields: Value) -> Build {
    let Value::Object(mut fields) = fields else {
        panic!("the fields of a build are an object");
    };
    fields.insert("name".to_owned(), json!("A build of the tests"));
    Build::read(&Value::Object(fields).to_string()).unwrap()
}

/// The texts of the files of the corpus (`docs/build-files-in-the-wild.md`), kept out of Git in
/// `inputs/builds/`, by the name of their file.
pub fn corpus_texts() -> BTreeMap<String, String> {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../inputs/builds");
    let files = std::fs::read_dir(folder)
        .unwrap()
        .map(|file| file.unwrap().path());
    files
        .filter(|path| {
            path.extension()
                .is_some_and(|extension| extension == "build")
        })
        .map(|path| {
            let name = path.file_name().unwrap().to_str().unwrap().to_owned();
            (name, std::fs::read_to_string(&path).unwrap())
        })
        .collect()
}

/// The builds of the corpus, by the name of their file.
pub fn corpus() -> BTreeMap<String, Build> {
    let texts = corpus_texts().into_iter();
    texts
        .map(|(name, text)| (name, Build::read(&text).unwrap()))
        .collect()
}

/// The levels from `first` to `last`, both included.
pub fn levels(first: u32, last: u32) -> LevelRange {
    LevelRange::between(first, last).unwrap()
}

/// A thing held without a note.
pub fn held<T>(what: T) -> Held<'static, T> {
    noted(what, &[])
}

/// A thing held with the notes of its author.
pub fn noted<T>(what: T, notes: &[&'static str]) -> Held<'static, T> {
    Held {
        what,
        notes: notes.iter().copied().collect(),
    }
}

pub fn support(id: &'static str, skill: &'static str) -> SupportOnSkill<'static> {
    SupportOnSkill { id, skill }
}

pub fn passive(id: &'static str, weapon_set: WeaponSet) -> PassiveInSet<'static> {
    PassiveInSet { id, weapon_set }
}

/// A passive in the group of its weapon set, as the changes of a level count it.
pub fn passive_of_set(id: &'static str, weapon_set: WeaponSet) -> PassiveInGroup<'static> {
    PassiveInGroup {
        id,
        group: PassiveGroup::WeaponSet(weapon_set),
    }
}

/// One of the own passives of an ascendancy, as the changes of a level count it.
pub fn passive_of_the_ascendancy(id: &'static str) -> PassiveInGroup<'static> {
    PassiveInGroup {
        id,
        group: PassiveGroup::Ascendancy,
    }
}

pub fn hint(slot: &'static str, item: HintItem<'static>) -> HintOnSlot<'static> {
    HintOnSlot { slot, item }
}

/// The passives of an ascendancy, by their ids written by hand, where the page asks the tree.
pub struct AscendancyIds(pub &'static [&'static str]);

impl AscendancyPassives for AscendancyIds {
    fn is_of_an_ascendancy(&self, passive_id: &str) -> bool {
        self.0.contains(&passive_id)
    }
}
