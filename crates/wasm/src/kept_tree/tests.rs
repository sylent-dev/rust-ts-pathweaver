use pathweaver_passive_tree::{TreeError, TreePart};
use serde_json::json;

use super::KeptTree;

#[test]
fn a_text_that_is_not_a_tree_gives_the_error_of_the_core() {
    assert!(matches!(
        KeptTree::read("not a tree"),
        Err(TreeError::NotATree { .. })
    ));
    let link_to_nothing = json!({
        "passives": {"start": {"x": 0, "y": 0, "kind": "classStart"}},
        "links": [{"from": "start", "to": "gone"}],
        "classes": {"Monk": {"start": "start", "ascendancies": {}}}
    });
    assert_eq!(
        KeptTree::read(&link_to_nothing.to_string()).map(|_| ()),
        Err(TreeError::UnknownPassive {
            id: "gone".to_owned(),
            named_by: TreePart::Link {
                from: "start".to_owned(),
                to: "gone".to_owned()
            }
        })
    );
}
