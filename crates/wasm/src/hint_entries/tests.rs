use pathweaver_build_file::MAX_ID_BYTES;
use serde_json::json;

use crate::fixtures::kept_json;

/// The hint entries of the build of a JSON value, as the page reads them.
fn hint_entries_of(build: &serde_json::Value) -> serde_json::Value {
    let kept_build = kept_json(build);
    serde_json::to_value(&kept_build.shown_build().hint_entries).unwrap()
}

#[test]
fn each_hint_crosses_with_its_item_whether_its_slot_is_known_and_its_own_levels() {
    let build = json!({
        "name": "Hints",
        "inventory_slots": [
            { "inventory_id": "Ring1", "unique_name": "Kalandra's Touch", "level_interval": [60, 100] },
            { "inventory_id": "Ring3", "additional_text": "Any Ring" },
            { "inventory_id": "Belt1", "level_interval": [50, 10] }
        ]
    });

    assert_eq!(
        hint_entries_of(&build),
        json!([
            {
                "hint": { "slot": "Ring1", "item": { "kind": "unique", "name": "Kalandra's Touch" } },
                "isSlotKnown": true,
                "ownLevels": { "first": 60, "last": 100 }
            },
            {
                "hint": { "slot": "Ring3", "item": { "kind": "named", "name": "Any Ring" } },
                "isSlotKnown": false,
                "ownLevels": { "first": 1, "last": 100 }
            },
            {
                "hint": { "slot": "Belt1", "item": { "kind": "unnamed" } },
                "isSlotKnown": true,
                "ownLevels": null
            }
        ])
    );
}

#[test]
fn a_hint_ignored_never_crosses() {
    let build = json!({
        "name": "Hints",
        "inventory_slots": [
            { "inventory_id": "x".repeat(MAX_ID_BYTES + 1) },
            { "inventory_id": "Ring1", "unique_name": "x".repeat(MAX_ID_BYTES + 1) },
            { "inventory_id": "Ring2" }
        ]
    });

    assert_eq!(
        hint_entries_of(&build),
        json!([{
            "hint": { "slot": "Ring2", "item": { "kind": "unnamed" } },
            "isSlotKnown": true,
            "ownLevels": { "first": 1, "last": 100 }
        }])
    );
}
