//! A build kept in the module of the core while it is open in the page (`docs/code-quality.md`,
//! The core and the bridge): its file read once, then asked for a whole view of one level at a
//! time, such as the lines of the window of « N changes »; never one passive or one gem at a
//! time, nor every level at once.

use pathweaver_build_file::Build;
use tsify::Ts;
use wasm_bindgen::prelude::{JsError, wasm_bindgen};

use crate::changes::{LevelChange, ShownChanges};
use crate::read::OpenedBuild;
use crate::skills::{ShownSkill, ShownSkills};

/// A build open in the page, kept in the module of the core: a handle in JavaScript, whose
/// `free()` lets the build go once its tab closes (wasm-bindgen frees it too, later, when the
/// garbage collector takes a handle forgotten).
#[wasm_bindgen]
#[derive(Debug)]
pub struct KeptBuild {
    build: Build,
    shown: OpenedBuild,
}

impl KeptBuild {
    /// The build of a file and what the page shows of it.
    pub(crate) fn new(build: Build) -> Self {
        let shown = OpenedBuild::of(&build);
        Self { build, shown }
    }

    /// What the page shows of the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_build(&self) -> &OpenedBuild {
        &self.shown
    }

    /// What changes at a level of the build, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_changes(&self, level: u32) -> ShownChanges {
        let pathweaver_build_file::ShownChanges { changes, more } =
            self.build.shown_changes_at(level);
        ShownChanges {
            changes: changes.iter().map(LevelChange::from).collect(),
            more,
        }
    }

    /// The skills of the build at a level, in plain Rust for `cargo test`.
    #[must_use]
    pub fn shown_skills(&self, level: u32) -> ShownSkills {
        let rows = self.build.skill_rows_at(level);
        ShownSkills {
            skills: rows.iter().map(ShownSkill::from).collect(),
        }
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
    pub fn shown(&self) -> Result<Ts<OpenedBuild>, JsError> {
        Ok(Ts::from_rust(&self.shown)?)
    }

    /// What changes at a level of the build, the lines of its window of « N changes », in the
    /// order of the categories, the first of them and how many others; none at a level where
    /// nothing does, or that the build doesn't cover.
    ///
    /// # Errors
    ///
    /// When the result can't be made a JavaScript object, which it never is.
    #[wasm_bindgen(js_name = changesAt)]
    pub fn changes_at(&self, level: u32) -> Result<Ts<ShownChanges>, JsError> {
        Ok(Ts::from_rust(&self.shown_changes(level))?)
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
}
