//! The passive tree of a version of the game kept in the module of the core for as long as the
//! page lives (`docs/technical-choices.md`, Passive tree): its `tree.json` read once, then
//! asked for what it draws without a build, and given to the builds kept beside it, which read
//! their passives along it (`kept_build.rs`).

use pathweaver_passive_tree::{PassiveTree, TreeError};
use tsify::Ts;
use wasm_bindgen::prelude::{JsError, wasm_bindgen};

use crate::drawn_tree::DrawnTree;

/// The passive tree of a version of the game, kept in the module of the core: a handle in
/// JavaScript, which the page keeps with its game data and never lets go.
#[wasm_bindgen]
#[derive(Debug)]
pub struct KeptTree {
    tree: PassiveTree,
}

impl KeptTree {
    /// The tree of the text of a `tree.json`, in plain Rust for `cargo test`.
    ///
    /// # Errors
    ///
    /// Why the text isn't the passive tree of a version of the game.
    pub fn read(tree_json: &str) -> Result<Self, TreeError> {
        let tree = PassiveTree::read(tree_json)?;
        Ok(Self { tree })
    }

    /// The tree as the core reads it.
    pub(crate) fn tree(&self) -> &PassiveTree {
        &self.tree
    }

    /// What the tree draws when it reads no build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_tree_without_a_build(&self) -> DrawnTree {
        self.tree.drawn_without_a_build().into()
    }
}

#[wasm_bindgen]
impl KeptTree {
    /// What the tree draws when it reads no build: every passive the game offers to every
    /// build and every link between them, for the canvas of the page; made again at each call,
    /// to call once.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = drawnWithoutABuild)]
    pub fn drawn_without_a_build(&self) -> Result<Ts<DrawnTree>, JsError> {
        Ok(Ts::from_rust(&self.shown_tree_without_a_build())?)
    }
}

/// The passive tree of the text of a `tree.json`, kept in the module of the core.
///
/// # Errors
///
/// When the text isn't the passive tree of a version of the game, with the words of the core
/// ([`TreeError`]). An exception, where a build file refused is a value: `tree.json` is a file
/// of Pathweaver, and one the core can't read is a bug of its converter or of its deployment,
/// which the page logs.
#[wasm_bindgen(js_name = readTree)]
pub fn read_tree_file(tree_json: &str) -> Result<KeptTree, JsError> {
    Ok(KeptTree::read(tree_json)?)
}

#[cfg(test)]
mod tests;
