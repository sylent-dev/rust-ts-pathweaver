//! A build kept in the module of the core while it is open in the page (`docs/code-quality.md`,
//! The core and the bridge): its file read once, then asked for a whole view of one level at a
//! time, such as the lines of the window of « N changes »; never one passive or one gem at a
//! time to draw them, nor every level at once. The card of a passive on hover is the one call
//! for one thing: one call a hover, its notes never sent for every passive at each level. Its
//! passives are read along the tree of the game, kept beside it (`kept_tree.rs`).

use std::cell::OnceCell;

use pathweaver_build_file::{Build, CharmNames, WithoutTheTree};
use pathweaver_passive_tree::DrawnPlace;
use tsify::Ts;
use wasm_bindgen::prelude::{JsError, wasm_bindgen};

use crate::changes::ShownChanges;
use crate::drawn_tree::DrawnTree;
use crate::inventory::{CharmsOfTheGame, ShownInventory, ShownUpcomingHints};
use crate::kept_tree::KeptTree;
use crate::levels::LevelChangeCounts;
use crate::passive_card::ShownPassiveOnItsCard;
use crate::passives_not_drawn::PassivesNotDrawn;
use crate::read::ShownBuild;
use crate::skills::ShownSkills;
use crate::tree_at_level::TreeAtLevel;

/// A build open in the page, kept in the module of the core: a handle in JavaScript, whose
/// `free()` lets the build go once its tab closes (wasm-bindgen frees it too, later, when the
/// garbage collector takes a handle forgotten).
#[wasm_bindgen]
#[derive(Debug)]
pub struct KeptBuild {
    build: Build,
    /// The bytes of its file as it was opened, which it downloads as (`specs.md`, Downloading a
    /// build): the core would write its fields back in the order of its types.
    file_bytes: Vec<u8>,
    shown: ShownBuild,
    /// How many changes each level has along the tree, once asked: the level band asks again
    /// each time the build is shown, and a file made to cost takes 0.5 s to read them in the
    /// page. Kept whatever the tree of the call, since the page has one, that of its game data,
    /// and true as long as the build doesn't change either: an edit of the build must empty it
    /// (`OnceCell::take`; `docs/backlog.md`, A build that changes in the core).
    change_counts_along_the_tree: OnceCell<LevelChangeCounts>,
}

impl KeptBuild {
    /// The build of a file, the bytes of the file, and what the page shows of it.
    pub(crate) fn new(build: Build, file_bytes: Vec<u8>) -> Self {
        let shown = ShownBuild::of(&build, file_bytes.len());
        Self {
            build,
            file_bytes,
            shown,
            change_counts_along_the_tree: OnceCell::new(),
        }
    }

    /// What the page shows of the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_build(&self) -> &ShownBuild {
        &self.shown
    }

    /// The name of the file the build downloads as, in plain Rust for `cargo test`.
    #[must_use]
    pub fn downloaded_file_name(&self, untitled_name: &str) -> String {
        self.build.file_name(untitled_name)
    }

    /// The bytes of the file the build downloads as, in plain Rust for `cargo test`.
    #[must_use]
    pub fn downloaded_file_bytes(&self) -> &[u8] {
        &self.file_bytes
    }

    /// What the tree draws for the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_tree(&self, tree: &KeptTree) -> DrawnTree {
        tree.tree().drawn_for(&self.build).into()
    }

    /// The passives of the build on the tree at a level, and the points spent, in plain Rust
    /// for `cargo test`.
    #[must_use]
    pub fn shown_tree_at(&self, tree: &KeptTree, level: u32) -> TreeAtLevel {
        tree.tree().at_level(&self.build, level).into()
    }

    /// What the card of a passive drawn says of the build at a level, in plain Rust for
    /// `cargo test`.
    #[must_use]
    pub fn shown_passive_on_its_card(
        &self,
        tree: &KeptTree,
        drawn_place: usize,
        level: u32,
    ) -> ShownPassiveOnItsCard {
        tree.tree()
            .passive_on_its_card(&self.build, DrawnPlace(drawn_place), level)
            .into()
    }

    /// How many changes each level of the build has, the passives of an ascendancy told by the
    /// tree, read at the first call only, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_change_counts_along_the_tree(&self, tree: &KeptTree) -> &LevelChangeCounts {
        self.change_counts_along_the_tree
            .get_or_init(|| self.build.changing_levels(tree.tree()).change_counts.into())
    }

    /// The passives the build takes that the tree doesn't draw for it, in plain Rust for
    /// `cargo test`.
    #[must_use]
    pub fn shown_passives_not_drawn(&self, tree: &KeptTree) -> PassivesNotDrawn {
        tree.tree().passives_not_drawn(&self.build).into()
    }

    /// What changes at a level of the build, read from its file alone, in plain Rust for
    /// `cargo test`.
    #[must_use]
    pub fn shown_changes(&self, level: u32) -> ShownChanges {
        self.build.shown_changes_at(level, &WithoutTheTree).into()
    }

    /// What changes at a level of the build, the passives of an ascendancy told by the tree, in
    /// plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_changes_along_the_tree(&self, tree: &KeptTree, level: u32) -> ShownChanges {
        self.build.shown_changes_at(level, tree.tree()).into()
    }

    /// The skills of the build at a level, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_skills(&self, level: u32) -> ShownSkills {
        self.build.skill_rows_at(level).into()
    }

    /// The cells of the inventory with a hint at a level, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_inventory(&self, level: u32, charms: &CharmNames) -> ShownInventory {
        self.build.hinted_cells_at(level, charms).into()
    }

    /// The hints that come after a level, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_upcoming_hints(&self, level: u32, charms: &CharmNames) -> ShownUpcomingHints {
        self.build.upcoming_hints_after(level, charms).into()
    }
}

#[wasm_bindgen]
impl KeptBuild {
    /// What the page shows of the build: its name, its levels, its colophon…
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(getter)]
    pub fn shown(&self) -> Result<Ts<ShownBuild>, JsError> {
        Ok(Ts::from_rust(&self.shown)?)
    }

    /// The name of the file the build downloads as: its name made one a file can have, or
    /// `untitledName`, the words the page shows for a build without a name, then `.build`.
    #[wasm_bindgen(js_name = fileName)]
    #[must_use]
    pub fn file_name(&self, untitled_name: &str) -> String {
        self.downloaded_file_name(untitled_name)
    }

    /// The bytes of the file the build downloads as: those of the file as it was opened, a copy
    /// in JavaScript, asked for at each download.
    #[wasm_bindgen(js_name = fileBytes)]
    #[must_use]
    pub fn file_bytes(&self) -> Vec<u8> {
        self.downloaded_file_bytes().to_vec()
    }

    /// What the tree of the game draws for the build, whatever the level: the passives the game
    /// offers to its ascendancy, each as its class or its ascendancy has it, a passive without
    /// a link only when the build takes it, and the links between them.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = drawnTree)]
    pub fn drawn_tree(&self, tree: &KeptTree) -> Result<Ts<DrawnTree>, JsError> {
        Ok(Ts::from_rust(&self.shown_tree(tree))?)
    }

    /// The passives of the build on the tree of the game at a level, each by its place among
    /// those `drawnTree` gives, with its state and its weapon sets, and the points it has spent
    /// there.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = treeAt)]
    pub fn tree_at(&self, tree: &KeptTree, level: u32) -> Result<Ts<TreeAtLevel>, JsError> {
        Ok(Ts::from_rust(&self.shown_tree_at(tree, level))?)
    }

    /// What the card of the passive drawn at `drawnPlace` among those `drawnTree` gives says
    /// of the build at a level, whatever its weapon set: taken since a level, taken later at
    /// one, or not taken, with the notes of the author on the entries that take it there; asked
    /// on hover, for one passive. Not taken for a place no passive drawn has.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = passiveOnItsCard)]
    pub fn passive_on_its_card(
        &self,
        tree: &KeptTree,
        drawn_place: usize,
        level: u32,
    ) -> Result<Ts<ShownPassiveOnItsCard>, JsError> {
        Ok(Ts::from_rust(&self.shown_passive_on_its_card(
            tree,
            drawn_place,
            level,
        ))?)
    }

    /// The passives the build takes that the tree of the game doesn't draw for it, an entry
    /// each, in the order of the file, with the levels of its entry and why: an id the tree
    /// doesn't have, or a passive the game offers to another ascendancy than the build's. The
    /// lines of « Passives » in its warnings.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = passivesNotDrawn)]
    pub fn passives_not_drawn(&self, tree: &KeptTree) -> Result<Ts<PassivesNotDrawn>, JsError> {
        Ok(Ts::from_rust(&self.shown_passives_not_drawn(tree))?)
    }

    /// How many changes each level of the build where something changes has, as the levels of
    /// `shown` count them, but along the tree of the game, the passives of an ascendancy taken
    /// at a level a group of their own; the markers are the same, since passives taken make
    /// none. Read from every level of the build at the first call, as at its opening, and kept
    /// for the next ones: the page has one tree.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = changeCountsAlongTheTree)]
    pub fn change_counts_along_the_tree(
        &self,
        tree: &KeptTree,
    ) -> Result<Ts<LevelChangeCounts>, JsError> {
        Ok(Ts::from_rust(
            self.shown_change_counts_along_the_tree(tree),
        )?)
    }

    /// What changes at a level of the build, the lines of its window of « N changes », in the
    /// order of the categories, the first of them and how many others; none at a level where
    /// nothing does, or that the build doesn't cover. Read from the file alone, for the page
    /// that has no tree yet: the passives of an ascendancy count with their weapon set.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = changesAt)]
    pub fn changes_at(&self, level: u32) -> Result<Ts<ShownChanges>, JsError> {
        Ok(Ts::from_rust(&self.shown_changes(level))?)
    }

    /// What changes at a level of the build, as `changesAt` gives it, but the passives of an
    /// ascendancy taken there, which the tree of the game tells, in a group of their own.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = changesAlongTheTree)]
    pub fn changes_along_the_tree(
        &self,
        tree: &KeptTree,
        level: u32,
    ) -> Result<Ts<ShownChanges>, JsError> {
        Ok(Ts::from_rust(
            &self.shown_changes_along_the_tree(tree, level),
        )?)
    }

    /// The entries of the skills that apply at a level, in the order of the file, each with
    /// those of its supports that apply there too; none at a level the build doesn't cover.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = skillsAt)]
    pub fn skills_at(&self, level: u32) -> Result<Ts<ShownSkills>, JsError> {
        Ok(Ts::from_rust(&self.shown_skills(level))?)
    }

    /// The cells of the inventory with a hint at a level, in the order of the file of their first
    /// hint, each with the hint it shows and the others; none at a level the build doesn't cover.
    ///
    /// # Errors
    ///
    /// When the charms aren't the object of [`CharmsOfTheGame`], or the result can't be made a
    /// JavaScript object, which it never is.
    #[wasm_bindgen(js_name = inventoryAt)]
    pub fn inventory_at(
        &self,
        level: u32,
        charms: &Ts<CharmsOfTheGame>,
    ) -> Result<Ts<ShownInventory>, JsError> {
        let charms = CharmNames::from(charms.to_rust()?);
        Ok(Ts::from_rust(&self.shown_inventory(level, &charms))?)
    }

    /// The hints that come after a level, by the level they come at, then in the order of the
    /// file, each on its cell; none after the highest level the build covers.
    ///
    /// # Errors
    ///
    /// When the charms aren't the object of [`CharmsOfTheGame`], or the result can't be made a
    /// JavaScript object, which it never is.
    #[wasm_bindgen(js_name = upcomingHintsAfter)]
    pub fn upcoming_hints_after(
        &self,
        level: u32,
        charms: &Ts<CharmsOfTheGame>,
    ) -> Result<Ts<ShownUpcomingHints>, JsError> {
        let charms = CharmNames::from(charms.to_rust()?);
        Ok(Ts::from_rust(&self.shown_upcoming_hints(level, &charms))?)
    }
}
