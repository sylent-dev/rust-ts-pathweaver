use serde_json::json;

use crate::InventorySlot;
use crate::fixtures::build;

#[test]
fn a_hint_has_a_known_slot_when_its_id_is_one_of_the_game_written_exactly() {
    let build = build(json!({ "inventory_slots": [
        { "inventory_id": "Trinket1" },
        { "inventory_id": "Flask2" },
        { "inventory_id": "ring1" },
        { "inventory_id": "Ring3" },
        { "inventory_id": " Ring1" }
    ] }));

    let known = build.hints_read().map(InventorySlot::has_a_known_slot);

    assert_eq!(known.collect::<Vec<_>>(), [true, true, false, false, false]);
}
