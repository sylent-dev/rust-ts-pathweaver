//! What the tests of several modules share: a small tree written as in `tree.json`.

use serde_json::{Value, json};

use crate::{PassiveTree, TreeError};

/// A tree of one class, the Witch, that holds every field of the format and names each kind of
/// id from each part that can: four passives, two links, an ascendancy with a passive of its
/// own and one with the passives of the other.
pub fn witch_tree() -> Value {
    json!({
        "passives": {
            "witch_start": {"x": 0, "y": -1442.83, "kind": "classStart"},
            "spells1": {"x": 12.5, "y": -1600, "kind": "small", "iconIndex": 7},
            "spells2": {
                "x": 80,
                "y": -1700,
                "kind": "notable",
                "iconIndex": 8,
                "unlockedBy": {"ascendancy": "Witch1", "passives": ["spells1"]},
                "hidesItsLinks": true
            },
            "AscendancyWitch1Start": {
                "x": 0,
                "y": 0,
                "kind": "ascendancyStart",
                "ascendancy": "Witch1"
            }
        },
        "links": [
            {"from": "witch_start", "to": "spells1"},
            {"from": "spells2", "to": "spells1", "curveCentre": {"x": 40, "y": -1650.5}}
        ],
        "classes": {
            "Witch": {
                "start": "witch_start",
                "ascendancies": {
                    "Witch1": {},
                    "Witch1b": {
                        "passivesOf": "Witch1",
                        "replacements": {
                            "AscendancyWitch1Start": {
                                "id": "AscendancyAltWitch1Start",
                                "kind": "small",
                                "iconIndex": 9
                            }
                        }
                    }
                },
                "replacements": {
                    "spells1": {"id": "witch_spells1", "kind": "notable", "iconIndex": 10}
                }
            }
        }
    })
}

/// What reading [`witch_tree`] gives once the value at `pointer` (a JSON pointer, such as
/// `/links/0/from`) is replaced by `replacement`.
pub fn read_witch_tree_with(pointer: &str, replacement: Value) -> Result<PassiveTree, TreeError> {
    let mut tree = witch_tree();
    *tree.pointer_mut(pointer).unwrap() = replacement;
    PassiveTree::read(&tree.to_string())
}
