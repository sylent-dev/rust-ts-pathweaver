//! What the tests of several modules of the bridge share: a build kept as the page keeps it, and
//! the JSON of a style and of a note as they cross.

use serde_json::{Value, json};

use crate::kept_build::KeptBuild;
use crate::read::read_file;

/// The build of a text, kept as the page keeps it.
pub(crate) fn kept(text: &str) -> KeptBuild {
    read_file(text.as_bytes()).unwrap()
}

/// The build of a JSON value, kept as the page keeps it.
pub(crate) fn kept_json(build: &Value) -> KeptBuild {
    kept(&build.to_string())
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
