//! The items the hints name, as the bridge sends them to the page (`HintItem::shown_name`), looked
//! up in the game data of the page (`web/src/lib/game-data/<version>/en/`, written by `npm run
//! game-data`) as the page looks them up: a unique among the uniques, the name of a text among the
//! bases, compared exactly; and whether a unique has its tooltip, from Path of Building. The sample
//! of the website here; the corpus in `corpus.rs`.

use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

use super::*;
use crate::Build;

/// The names of the items of the game data of the page.
pub(super) struct GameDataItems {
    bases: BTreeSet<String>,
    uniques: BTreeSet<String>,
    /// The uniques Path of Building gives a tooltip.
    uniques_with_a_tooltip: BTreeSet<String>,
}

impl GameDataItems {
    /// The items of the one version of the game the page reads.
    pub(super) fn of_the_page() -> Self {
        let game_data = web_folder().join("src/lib/game-data");
        let versions: Vec<PathBuf> = std::fs::read_dir(game_data)
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .filter(|path| path.is_dir())
            .collect();
        let [version] = versions.as_slice() else {
            panic!("the page reads one version of the game data, not {versions:?}");
        };
        let table_in = |file: &str| -> BTreeMap<String, serde_json::Value> {
            let text = std::fs::read_to_string(version.join("en").join(file)).unwrap();
            serde_json::from_str(&text).unwrap()
        };
        let uniques = table_in("uniques.json");
        let uniques_with_a_tooltip = uniques
            .iter()
            .filter(|(_, unique)| unique.get("tooltip").is_some())
            .map(|(name, _)| name.clone())
            .collect();
        Self {
            bases: table_in("bases.json").into_keys().collect(),
            uniques: uniques.into_keys().collect(),
            uniques_with_a_tooltip,
        }
    }

    /// Whether the game data know the item a hint names, as the page finds it.
    pub(super) fn know(&self, item: HintItem<'_>) -> bool {
        let table = match item {
            HintItem::Unique(_) => &self.uniques,
            HintItem::Named(_) => &self.bases,
            HintItem::Unnamed => return false,
        };
        item.shown_name().is_some_and(|name| table.contains(&name))
    }

    /// Whether the item a hint names is a unique with its tooltip.
    pub(super) fn have_the_tooltip_of(&self, item: HintItem<'_>) -> bool {
        matches!(item, HintItem::Unique(_))
            && item
                .shown_name()
                .is_some_and(|name| self.uniques_with_a_tooltip.contains(&name))
    }
}

/// The folder of the interface, `web/`.
fn web_folder() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../web")
}

/// The items the hints of a build name that the game data don't know, by their first line or
/// their unique, in the order of the file.
pub(super) fn unknown_items<'a>(build: &'a Build, items: &GameDataItems) -> Vec<HintItem<'a>> {
    let hints = build.inventory_slots.get().map_or(&[][..], Vec::as_slice);
    hints
        .iter()
        .map(|hint| hint.on_slot().item)
        .filter(|item| !items.know(*item))
        .collect()
}

/// The sample of the website, `web/static/sample.build`.
fn sample() -> Build {
    let sample = std::fs::read_to_string(web_folder().join("static/sample.build")).unwrap();
    Build::read(&sample).unwrap()
}

#[test]
fn every_hint_of_the_sample_names_an_item_of_the_game_data_but_its_two_free_texts() {
    assert_eq!(
        unknown_items(&sample(), &GameDataItems::of_the_page()),
        [
            HintItem::Named("<silver>{Any bow}"),
            HintItem::Named("<silver>{Any evasion body armour}"),
        ]
    );
}

#[test]
fn every_unique_of_the_sample_has_its_tooltip() {
    let sample = sample();
    let items = GameDataItems::of_the_page();
    let hints = sample.inventory_slots.get().map_or(&[][..], Vec::as_slice);
    let uniques_without_a_tooltip: Vec<HintItem<'_>> = hints
        .iter()
        .map(|hint| hint.on_slot().item)
        .filter(|item| matches!(item, HintItem::Unique(_)) && !items.have_the_tooltip_of(*item))
        .collect();

    assert_eq!(uniques_without_a_tooltip, []);
}
