use serde_json::{Value, json};

use super::fixtures::{arrivals_by_the_cells, arrivals_by_the_changes, arrivals_by_upcoming};
use super::*;
use crate::HeldSince;
use crate::fixtures::{build, hint};

/// The charms of the game data the tests know: a base and a unique.
fn charms() -> CharmNames {
    CharmNames {
        bases: BTreeSet::from(["Thawing Charm".to_owned()]),
        uniques: BTreeSet::from(["Valako's Roar".to_owned()]),
    }
}

/// A build of the given hints of the inventory.
fn build_of_hints(hints: Value) -> Build {
    let mut fields = serde_json::Map::new();
    fields.insert("inventory_slots".to_owned(), hints);
    build(Value::Object(fields))
}

/// The cell of each cell with a hint at a level, with the item it shows.
fn shown_at(build: &Build, level: u32) -> Vec<(InventoryCell<'_>, HintItem<'_>)> {
    let cells = build.hinted_cells_at(level, &charms());
    let shown = cells
        .iter()
        .map(|cell| (cell.cell, cell.shown.on_slot.item));
    shown.collect()
}

/// The items a cell shows at a level, the one it shows first, then the others.
fn items_of<'a>(cell: &HintedCell<'a>) -> Vec<HintItem<'a>> {
    let others = cell.others.iter().map(|other| other.on_slot.item);
    std::iter::once(cell.shown.on_slot.item)
        .chain(others)
        .collect()
}

fn cell(slot: &'static str, column: u32, row: u32) -> InventoryCell<'static> {
    InventoryCell { slot, column, row }
}

#[test]
fn a_hint_without_its_place_goes_in_the_first_cell_of_its_slot() {
    let build = build_of_hints(json!([
        { "inventory_id": "Weapon1", "additional_text": "Any Bow" },
        { "inventory_id": "Charm1", "slot_x": 2, "slot_y": 0, "unique_name": "Valako's Roar" }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [
            (cell("Weapon1", 0, 0), HintItem::Named("Any Bow")),
            (cell("Charm1", 2, 0), HintItem::Unique("Valako's Roar")),
        ]
    );
}

#[test]
fn the_mana_flask_of_flask2_goes_in_the_second_cell_of_flask1() {
    let build = build_of_hints(json!([
        { "inventory_id": "Flask1", "additional_text": "Life Flask" },
        { "inventory_id": "Flask2", "additional_text": "Mana Flask" }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [
            (cell("Flask1", 0, 0), HintItem::Named("Life Flask")),
            (cell("Flask1", 1, 0), HintItem::Named("Mana Flask")),
        ]
    );
}

#[test]
fn a_charm_of_trinket1_goes_among_the_charms_its_cell_less_2() {
    let build = build_of_hints(json!([
        { "inventory_id": "Trinket1", "slot_x": 2, "additional_text": "Thawing Charm" },
        { "inventory_id": "Trinket1", "slot_x": 4, "unique_name": "Valako's Roar" }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [
            (cell("Charm1", 0, 0), HintItem::Named("Thawing Charm")),
            (cell("Charm1", 2, 0), HintItem::Unique("Valako's Roar")),
        ]
    );
}

#[test]
fn a_charm_named_with_its_markup_and_its_base_goes_among_the_charms() {
    let build = build_of_hints(json!([
        { "inventory_id": "Trinket1", "slot_x": 3, "additional_text": "<yellow>{Thawing Charm} (Cold Base)\nFreeze" }
    ]));

    assert_eq!(shown_at(&build, 10)[0].0, cell("Charm1", 1, 0));
}

#[test]
fn what_trinket1_holds_but_a_charm_in_its_cells_2_to_4_stays_in_trinket1() {
    let build = build_of_hints(json!([
        { "inventory_id": "Trinket1", "slot_x": 2, "additional_text": "Any charm against freeze" },
        { "inventory_id": "Trinket1", "slot_x": 1, "additional_text": "Thawing Charm" },
        { "inventory_id": "Trinket1", "slot_x": 5, "unique_name": "Valako's Roar" },
        { "inventory_id": "Trinket1", "slot_x": 3, "unique_name": "Thawing Charm" },
        { "inventory_id": "Trinket1", "slot_x": 4 },
        { "inventory_id": "Trinket1", "slot_x": 2, "slot_y": 1, "additional_text": "Valako's Roar" }
    ]));

    let cells = shown_at(&build, 10);
    let cells = cells.iter().map(|(cell, _)| *cell);

    assert_eq!(
        cells.collect::<Vec<_>>(),
        [
            cell("Trinket1", 2, 0),
            cell("Trinket1", 1, 0),
            cell("Trinket1", 5, 0),
            cell("Trinket1", 3, 0),
            cell("Trinket1", 4, 0),
            // A text is looked up among the bases, never among the uniques.
            cell("Trinket1", 2, 1),
        ]
    );
}

#[test]
fn the_mana_flask_of_flask2_goes_in_the_second_cell_of_flask1_whatever_its_place() {
    let build = build_of_hints(json!([
        { "inventory_id": "Flask2", "slot_x": 3, "slot_y": 2, "additional_text": "Mana Flask" }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [(cell("Flask1", 1, 0), HintItem::Named("Mana Flask"))]
    );
}

#[test]
fn a_charm_of_trinket1_keeps_its_row_among_the_charms() {
    // No file of the corpus writes a row in Trinket1: the cell has no box in the drawing, which
    // lists it under it (the owner, 2026-12-05: pinned as it is).
    let build = build_of_hints(json!([
        { "inventory_id": "Trinket1", "slot_x": 2, "slot_y": 1, "additional_text": "Thawing Charm" }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [(cell("Charm1", 0, 1), HintItem::Named("Thawing Charm"))]
    );
}

#[test]
fn a_charm_of_trinket1_and_a_hint_of_charm1_on_one_cell_are_two_hints_on_it() {
    let build = build_of_hints(json!([
        { "inventory_id": "Charm1", "unique_name": "Valako's Roar" },
        { "inventory_id": "Trinket1", "slot_x": 2, "additional_text": "Thawing Charm", "level_interval": [20, 100] }
    ]));

    let cells = build.hinted_cells_at(20, &charms());

    assert_eq!(cells.len(), 1);
    assert_eq!(cells[0].cell, cell("Charm1", 0, 0));
    assert_eq!(
        items_of(&cells[0]),
        [
            HintItem::Named("Thawing Charm"),
            HintItem::Unique("Valako's Roar")
        ]
    );
}

#[test]
fn the_same_item_in_two_entries_on_one_cell_is_two_hints_on_it() {
    // Its card shows the hint drawn alone; what it does with the others waits for their drawing
    // (docs/backlog.md).
    let build = build_of_hints(json!([
        { "inventory_id": "Ring1", "additional_text": "Iron Ring" },
        { "inventory_id": "Ring1", "additional_text": "Iron Ring\nLife", "level_interval": [30, 100] }
    ]));

    let cells = build.hinted_cells_at(40, &charms());

    assert_eq!(cells.len(), 1);
    assert_eq!(
        items_of(&cells[0]),
        [HintItem::Named("Iron Ring"), HintItem::Named("Iron Ring")]
    );
    assert_eq!(cells[0].shown.note_under_item, Some("Life"));
}

#[test]
fn the_cell_shows_the_hint_that_starts_last() {
    let build = build_of_hints(json!([
        { "inventory_id": "Weapon1", "additional_text": "Shortbow", "level_interval": [1, 32] },
        { "inventory_id": "Weapon1", "additional_text": "Dualstring Bow", "level_interval": [32, 45] }
    ]));

    let cells = build.hinted_cells_at(32, &charms());

    assert_eq!(cells.len(), 1);
    assert_eq!(
        items_of(&cells[0]),
        [
            HintItem::Named("Dualstring Bow"),
            HintItem::Named("Shortbow")
        ]
    );
    assert_eq!(
        shown_at(&build, 31),
        [(cell("Weapon1", 0, 0), HintItem::Named("Shortbow"))]
    );
}

#[test]
fn of_two_hints_that_start_at_the_same_level_the_cell_shows_the_first_of_the_file() {
    let build = build_of_hints(json!([
        { "inventory_id": "Ring1", "additional_text": "Ruby Ring", "level_interval": [10, 50] },
        { "inventory_id": "Ring1", "additional_text": "Sapphire Ring", "level_interval": [10, 20] },
        { "inventory_id": "Ring1", "additional_text": "Iron Ring", "level_interval": [1, 50] }
    ]));

    let cells = build.hinted_cells_at(15, &charms());

    assert_eq!(
        items_of(&cells[0]),
        [
            HintItem::Named("Ruby Ring"),
            HintItem::Named("Sapphire Ring"),
            HintItem::Named("Iron Ring"),
        ]
    );
}

#[test]
fn a_hint_that_names_nothing_never_hides_another() {
    let build = build_of_hints(json!([
        { "inventory_id": "Offhand1", "additional_text": "Quiver\n+ levels of skills" },
        { "inventory_id": "Offhand1", "level_interval": [1, 32] }
    ]));

    let cells = build.hinted_cells_at(10, &charms());

    assert_eq!(
        items_of(&cells[0]),
        [HintItem::Named("Quiver"), HintItem::Unnamed]
    );
}

#[test]
fn a_hint_that_names_nothing_never_hides_another_that_starts_before_it() {
    let build = build_of_hints(json!([
        { "inventory_id": "Offhand1", "level_interval": [5, 32] },
        { "inventory_id": "Offhand1", "additional_text": "Quiver" }
    ]));

    let cells = build.hinted_cells_at(10, &charms());

    assert_eq!(
        items_of(&cells[0]),
        [HintItem::Named("Quiver"), HintItem::Unnamed]
    );
}

#[test]
fn a_hint_whose_name_shows_nothing_never_hides_another() {
    let build = build_of_hints(json!([
        { "inventory_id": "Offhand1", "additional_text": "Quiver" },
        { "inventory_id": "Offhand1", "additional_text": "<b>{}", "level_interval": [5, 32] },
        { "inventory_id": "Ring1", "additional_text": "Iron Ring" },
        { "inventory_id": "Ring1", "additional_text": "\u{200b}", "level_interval": [5, 32] },
        { "inventory_id": "Belt1", "additional_text": "Any Belt" },
        { "inventory_id": "Belt1", "unique_name": "\u{2066}", "level_interval": [5, 32] }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [
            (cell("Offhand1", 0, 0), HintItem::Named("Quiver")),
            (cell("Ring1", 0, 0), HintItem::Named("Iron Ring")),
            (cell("Belt1", 0, 0), HintItem::Named("Any Belt")),
        ]
    );
}

#[test]
fn a_hint_that_names_nothing_is_shown_alone_on_its_cell() {
    let build = build_of_hints(json!([
        { "inventory_id": "Offhand1", "level_interval": [1, 32] }
    ]));

    assert_eq!(
        shown_at(&build, 10),
        [(cell("Offhand1", 0, 0), HintItem::Unnamed)]
    );
}

#[test]
fn the_second_cell_of_flask1_and_flask2_at_the_same_level_are_two_hints_on_one_cell() {
    let build = build_of_hints(json!([
        { "inventory_id": "Flask1", "slot_x": 1, "additional_text": "Mana Flask" },
        { "inventory_id": "Flask2", "additional_text": "Greater Mana Flask", "level_interval": [20, 100] }
    ]));

    let cells = build.hinted_cells_at(20, &charms());

    assert_eq!(cells.len(), 1);
    assert_eq!(cells[0].cell, cell("Flask1", 1, 0));
    assert_eq!(
        items_of(&cells[0]),
        [
            HintItem::Named("Greater Mana Flask"),
            HintItem::Named("Mana Flask")
        ]
    );
    assert_eq!(
        cells[0].shown.on_slot,
        hint("Flask2", HintItem::Named("Greater Mana Flask"))
    );
}

#[test]
fn a_hint_says_whether_it_comes_at_the_level_and_the_levels_of_its_item_on_its_slot() {
    let build = build_of_hints(json!([
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [1, 9] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet\nWith life", "level_interval": [10, 30] },
        { "inventory_id": "Boots1", "additional_text": "  Any Boots  ", "level_interval": [10, 100] }
    ]));

    let cells = build.hinted_cells_at(10, &charms());

    let helmet = &cells[0].shown;
    assert!(!helmet.is_new());
    assert_eq!(helmet.held.since, HeldSince::TheStart);
    assert_eq!(helmet.held.until, Some(30));
    assert_eq!(helmet.note_under_item, Some("With life"));
    let boots = &cells[1].shown;
    assert!(boots.is_new());
    assert_eq!(boots.held.since, HeldSince::ComesAtLevel);
    assert_eq!(boots.held.until, None);
    assert_eq!(boots.note_under_item, None);
}

#[test]
fn a_hint_held_before_the_level_says_since_when() {
    let build = build_of_hints(json!([
        { "inventory_id": "Gloves1", "additional_text": "Any Gloves", "level_interval": [16, 100] },
        { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [5, 100] }
    ]));

    let cells = build.hinted_cells_at(20, &charms());

    assert_eq!(cells[0].shown.held.since, HeldSince::Level(16));
}

#[test]
fn nothing_is_new_at_the_lowest_level_the_build_covers() {
    let build = build_of_hints(json!([
        { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [5, 100] }
    ]));

    let cells = build.hinted_cells_at(5, &charms());

    assert!(!cells[0].shown.is_new());
}

#[test]
fn the_cells_come_in_the_order_of_the_file_of_their_first_hint() {
    let build = build_of_hints(json!([
        { "inventory_id": "Ring1", "additional_text": "Iron Ring" },
        { "inventory_id": "Amulet1", "additional_text": "Any Amulet" },
        { "inventory_id": "Ring1", "additional_text": "Ruby Ring", "level_interval": [20, 100] }
    ]));

    let slots = shown_at(&build, 30);
    let slots = slots.iter().map(|(cell, _)| cell.slot);

    assert_eq!(slots.collect::<Vec<_>>(), ["Ring1", "Amulet1"]);
}

#[test]
fn no_cell_has_a_hint_at_a_level_no_entry_applies_at() {
    let build = build_of_hints(json!([
        { "inventory_id": "Ring1", "additional_text": "Iron Ring", "level_interval": [1, 10] },
        { "inventory_id": "Ring2", "additional_text": "Ruby Ring", "level_interval": [80, 2] },
        { "inventory_id": "Ring2", "additional_text": "Ruby Ring" }
    ]));

    assert_eq!(
        shown_at(&build, 11),
        [(cell("Ring2", 0, 0), HintItem::Named("Ruby Ring"))]
    );
    assert_eq!(shown_at(&build, 0), []);
    assert_eq!(shown_at(&build, 101), []);
}

/// The hints that come after a level: the level each comes at, its cell and its item.
fn upcoming_after(build: &Build, level: u32) -> Vec<(u32, InventoryCell<'_>, HintItem<'_>)> {
    let upcoming = build.upcoming_hints_after(level, &charms());
    let upcoming = upcoming.iter().map(|upcoming| {
        assert!(upcoming.hint.is_new());
        (upcoming.level, upcoming.cell, upcoming.hint.on_slot.item)
    });
    upcoming.collect()
}

#[test]
fn the_hints_that_come_after_a_level_are_listed_by_level_then_in_the_order_of_the_file() {
    let build = build_of_hints(json!([
        { "inventory_id": "Weapon1", "additional_text": "Shortbow", "level_interval": [1, 31] },
        { "inventory_id": "Flask2", "additional_text": "Mana Flask", "level_interval": [40, 100] },
        { "inventory_id": "Weapon1", "additional_text": "Dualstring Bow", "level_interval": [32, 100] },
        { "inventory_id": "Trinket1", "slot_x": 3, "additional_text": "Thawing Charm", "level_interval": [32, 100] }
    ]));

    assert_eq!(
        upcoming_after(&build, 10),
        [
            (32, cell("Weapon1", 0, 0), HintItem::Named("Dualstring Bow")),
            (32, cell("Charm1", 1, 0), HintItem::Named("Thawing Charm")),
            (40, cell("Flask1", 1, 0), HintItem::Named("Mana Flask")),
        ]
    );
    assert_eq!(
        upcoming_after(&build, 32),
        [(40, cell("Flask1", 1, 0), HintItem::Named("Mana Flask"))]
    );
    assert_eq!(upcoming_after(&build, 40), []);
}

#[test]
fn a_hint_that_goes_and_comes_back_is_upcoming_where_it_comes_back() {
    let build = build_of_hints(json!([
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [1, 10] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [11, 20] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [30, 100] }
    ]));

    assert_eq!(
        upcoming_after(&build, 5),
        [(30, cell("Helm1", 0, 0), HintItem::Named("Any Helmet"))]
    );
}

#[test]
fn an_item_two_entries_bring_at_one_level_is_upcoming_once_on_the_cell_of_the_first() {
    let build = build_of_hints(json!([
        { "inventory_id": "Ring1", "additional_text": "Iron Ring", "level_interval": [1, 100] },
        { "inventory_id": "Charm1", "slot_x": 2, "additional_text": "Thawing Charm", "level_interval": [20, 100] },
        { "inventory_id": "Charm1", "slot_x": 0, "additional_text": "Thawing Charm\nAgainst the cold", "level_interval": [20, 50] }
    ]));

    assert_eq!(
        upcoming_after(&build, 1),
        [(20, cell("Charm1", 2, 0), HintItem::Named("Thawing Charm"))]
    );
}

#[test]
fn a_new_text_of_a_hint_held_already_is_not_upcoming() {
    let build = build_of_hints(json!([
        { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [1, 20] },
        { "inventory_id": "Belt1", "additional_text": "Any Belt\nWith life", "level_interval": [21, 100] }
    ]));

    assert_eq!(upcoming_after(&build, 1), []);
}

#[test]
fn an_upcoming_hint_says_the_levels_of_its_item_from_the_level_it_comes_at() {
    let build = build_of_hints(json!([
        { "inventory_id": "Boots1", "additional_text": "Any Boots", "level_interval": [1, 9] },
        { "inventory_id": "Boots1", "additional_text": "Swift Boots", "level_interval": [10, 59] },
        { "inventory_id": "Boots1", "additional_text": "Swift Boots\nWith speed", "level_interval": [60, 70] }
    ]));

    let upcoming = build.upcoming_hints_after(1, &charms());

    assert_eq!(upcoming.len(), 1);
    assert_eq!(upcoming[0].hint.held.since, HeldSince::ComesAtLevel);
    assert_eq!(upcoming[0].hint.held.until, Some(70));
    assert_eq!(upcoming[0].hint.note_under_item, None);
}

#[test]
fn the_hints_that_come_at_a_level_are_those_its_changes_add() {
    // A hint replaced, one that goes and comes back, one whose text changes, an item of two
    // entries, a mana flask beside its writing in Flask1, at levels from 5, where nothing comes.
    let build = build_of_hints(json!([
        { "inventory_id": "Weapon1", "additional_text": "Shortbow", "level_interval": [5, 31] },
        { "inventory_id": "Weapon1", "additional_text": "Dualstring Bow", "level_interval": [32, 100] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [5, 10] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [11, 20] },
        { "inventory_id": "Helm1", "additional_text": "Any Helmet", "level_interval": [30, 100] },
        { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [5, 40] },
        { "inventory_id": "Belt1", "additional_text": "Any Belt\nWith life", "level_interval": [41, 100] },
        { "inventory_id": "Charm1", "slot_x": 2, "additional_text": "Thawing Charm", "level_interval": [20, 100] },
        { "inventory_id": "Charm1", "slot_x": 0, "additional_text": "Thawing Charm", "level_interval": [20, 50] },
        { "inventory_id": "Flask1", "slot_x": 1, "additional_text": "Mana Flask", "level_interval": [5, 60] },
        { "inventory_id": "Flask2", "additional_text": "Mana Flask", "level_interval": [40, 100] },
        { "inventory_id": "Offhand1", "level_interval": [12, 20] }
    ]));

    let by_the_changes = arrivals_by_the_changes(&build);

    assert_eq!(
        by_the_changes,
        BTreeSet::from([
            (12, hint("Offhand1", HintItem::Unnamed)),
            (20, hint("Charm1", HintItem::Named("Thawing Charm"))),
            (30, hint("Helm1", HintItem::Named("Any Helmet"))),
            (32, hint("Weapon1", HintItem::Named("Dualstring Bow"))),
            (40, hint("Flask2", HintItem::Named("Mana Flask"))),
        ])
    );
    assert_eq!(arrivals_by_the_cells(&build, &charms()), by_the_changes);
    assert_eq!(arrivals_by_upcoming(&build, &charms()), by_the_changes);
}

#[test]
fn a_hint_comes_at_its_first_level_when_another_list_covers_the_levels_before() {
    // The build covers 1 to 100 by its passive: the belt comes at 5. Its entry of an invalid
    // interval applies at no level and changes nothing.
    let build = build(json!({
        "passives": [{ "id": "p", "level_interval": [1, 100] }],
        "inventory_slots": [
            { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [5, 100] },
            { "inventory_id": "Belt1", "additional_text": "Any Belt", "level_interval": [30, 2] }
        ]
    }));

    let by_the_changes = arrivals_by_the_changes(&build);

    assert_eq!(
        by_the_changes,
        BTreeSet::from([(5, hint("Belt1", HintItem::Named("Any Belt")))])
    );
    assert_eq!(arrivals_by_the_cells(&build, &charms()), by_the_changes);
    assert_eq!(arrivals_by_upcoming(&build, &charms()), by_the_changes);
}
