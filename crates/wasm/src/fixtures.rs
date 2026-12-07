//! What the tests of several modules of the bridge share: a build kept as the page keeps it, the
//! tree of a Druid, and the JSON of a style and of a note as they cross.

use serde_json::{Value, json};

use crate::kept_build::KeptBuild;
use crate::kept_tree::KeptTree;
use crate::read::read_file;

/// The build of a text, kept as the page keeps it.
pub(crate) fn kept(text: &str) -> KeptBuild {
    read_file(text.as_bytes()).unwrap()
}

/// The build of a JSON value, kept as the page keeps it.
pub(crate) fn kept_json(build: &Value) -> KeptBuild {
    kept(&build.to_string())
}

/// The tree of these passives and links with one class, the Druid, from the passive `start`,
/// and one ascendancy, the Oracle (`Druid1`).
pub(crate) fn druid_tree(passives: &Value, links: &Value) -> KeptTree {
    let druid = json!({"start": "start", "ascendancies": {"Druid1": {}}});
    let tree = json!({"passives": passives, "links": links, "classes": {"Druid": druid}});
    KeptTree::read(&tree.to_string()).unwrap()
}

/// The style of a text neither bold, italic, underlined nor sized, of this colour, as it crosses
/// the bridge.
pub(crate) fn style_json(colour: &Value) -> Value {
    json!({ "isBold": false, "isItalic": false, "isUnderlined": false, "size": null, "colour": colour })
}

/// A note without markup, as it crosses the bridge.
pub(crate) fn plain_note(text: &str) -> Value {
    json!({ "pieces": [{ "kind": "text", "text": text, "style": style_json(&Value::Null) }], "isCut": false })
}
