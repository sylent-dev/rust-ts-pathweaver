use serde_json::json;

use super::*;
use crate::fixtures::{kept_json, plain_note};

/// The charms of the game data the tests know: a base.
fn charms() -> CharmNames {
    CharmsOfTheGame {
        bases: vec!["Thawing Charm".to_owned()],
        uniques: vec![],
    }
    .into()
}

#[test]
fn the_cells_of_a_level_cross_with_the_hint_they_show_and_the_others_their_notes_under_their_items()
{
    let build = kept_json(&json!({
        "name": "Bows",
        "inventory_slots": [
            { "inventory_id": "Weapon1", "additional_text": "Shortbow\n1. Attack speed", "level_interval": [1, 32] },
            { "inventory_id": "Weapon1", "unique_name": "Widowhail", "level_interval": [32, 100] },
            { "inventory_id": "Trinket1", "slot_x": 3, "additional_text": "Thawing Charm" }
        ]
    }));

    assert_eq!(
        serde_json::to_value(build.shown_inventory(32, &charms())).unwrap(),
        json!({ "cells": [
            {
                "cell": { "slot": "Weapon1", "column": 0, "row": 0 },
                "shown": {
                    "onSlot": { "slot": "Weapon1", "item": { "kind": "unique", "name": "Widowhail" } },
                    "note": null,
                    "isNew": true,
                    "held": { "since": { "kind": "comesAtLevel" }, "until": null }
                },
                "others": [{
                    "onSlot": { "slot": "Weapon1", "item": { "kind": "named", "name": "Shortbow" } },
                    "note": plain_note("Attack speed"),
                    "isNew": false,
                    "held": { "since": { "kind": "theStart" }, "until": 32 }
                }]
            },
            {
                "cell": { "slot": "Charm1", "column": 1, "row": 0 },
                "shown": {
                    "onSlot": { "slot": "Trinket1", "item": { "kind": "named", "name": "Thawing Charm" } },
                    "note": null,
                    "isNew": false,
                    "held": { "since": { "kind": "theStart" }, "until": null }
                },
                "others": []
            }
        ] })
    );
    assert_eq!(build.shown_inventory(101, &charms()).cells, []);
}

#[test]
fn the_hints_that_come_after_a_level_cross_with_their_level_and_their_cell() {
    let build = kept_json(&json!({
        "name": "Flasks",
        "inventory_slots": [
            { "inventory_id": "Flask1", "additional_text": "Life Flask" },
            { "inventory_id": "Flask2", "additional_text": "Mana Flask\nRefill at bosses", "level_interval": [10, 100] }
        ]
    }));

    assert_eq!(
        serde_json::to_value(build.shown_upcoming_hints(1, &charms())).unwrap(),
        json!({ "hints": [{
            "level": 10,
            "cell": { "slot": "Flask1", "column": 1, "row": 0 },
            "hint": {
                "onSlot": { "slot": "Flask2", "item": { "kind": "named", "name": "Mana Flask" } },
                "note": plain_note("Refill at bosses"),
                "isNew": true,
                "held": { "since": { "kind": "comesAtLevel" }, "until": null }
            }
        }] })
    );
    assert_eq!(build.shown_upcoming_hints(10, &charms()).hints, []);
}

#[test]
fn the_charms_of_the_game_data_cross_by_their_names() {
    let charms: CharmsOfTheGame =
        serde_json::from_value(json!({ "bases": ["Thawing Charm"], "uniques": ["Valako's Roar"] }))
            .unwrap();

    assert_eq!(
        CharmNames::from(charms),
        CharmNames {
            bases: BTreeSet::from(["Thawing Charm".to_owned()]),
            uniques: BTreeSet::from(["Valako's Roar".to_owned()]),
        }
    );
}
