# Facts for the agents

The facts of this project that the shared review agents read: their method and the rules of each ecosystem live in [claude-skills](https://github.com/sylent-dev/claude-skills), installed in `~/.claude/agents/` and `~/.claude/agent-references/`. One `##` section per topic: an agent runs `grep -n '^## ' docs/agents.md`, then reads only its sections, and applies its generic rule when one is missing. When a fact here contradicts a rule of an ecosystem file, this file wins.

A fact already written elsewhere is referred to, not copied. Sections read so far: `dependency-reviewer` reads Project, Stack, Reviewed files, Read when and Dependencies.

## Project

Pathweaver, a website whose core is Rust compiled to WebAssembly and whose interface is SvelteKit, built as static files and deployed on Cloudflare at https://pathweaver.sylent.tools. Its visitors open build files and links written by strangers (`.build` files, pasted JSON, share links), and keep a library in their browser. Its code is under the GNU AGPL 3.0 only, its brand apart (`LICENSE-BRAND.md`): a new dependency must have a license compatible with it (`docs/technical-choices.md`, License). What is at stake: a stranger's file or link that runs script in a visitor's page or reads what the visitor keeps, and the website taken down (a rule of the host or a license of the data broken).

## Stack

- Type: static website with a WebAssembly core, deployed on Cloudflare (`docs/technical-choices.md`, `docs/cloudflare-usage.md`).
- Languages: Rust (a workspace of crates, the bridge `crates/wasm`), TypeScript, Svelte 5, SvelteKit (`@sveltejs/adapter-static`), Fluent (`web/locales/`).
- Dependency ecosystems: `cargo`, `npm` (two folders: `web/` and `deploy/`), `github-actions` (`.github/dependabot.yml`).

## Reviewed files

`crates/`, `Cargo.toml` files, `clippy.toml`, `rust-toolchain.toml`, `web/` (`src/`, `scripts/`, the configuration files, `locales/`), `deploy/`, `.github/` (workflows and `actions/setup-web`).

## Read when

- A version upgrade set aside, or one to note for later: `docs/backlog.md`.
- A hand test to name: `docs/tests/README.md` (`open-builds.md`, `website-online.md`).
- The libraries and why each one is there: `docs/technical-choices.md`.
- Wrangler, the deployment or the headers: `docs/cloudflare-usage.md`.
- The scripts of the game data (`web/scripts/game-data/`): `docs/game-data.md`.

## Dependencies

- Rust manifests: `Cargo.toml` at the root (`[workspace.dependencies]`: the versions of every crate) and the `Cargo.toml` of each crate. `crates/wasm` is the WebAssembly module the visitors load, with the core it links (`crates/build-file`): their `[dependencies]` reach the visitors. `rust-toolchain.toml` follows the `stable` channel (not pinned); `rust-version` is the minimum (`CLAUDE.md`, Development).
- npm manifests: two folders, each with its own lock file and its own Dependabot pull requests.
  - `web/package.json`: the interface. Every package is a `devDependency`, those bundled into the pages too (`svelte`, `@sveltejs/kit`, `@fluent/bundle`): where a package runs is read from its imports, never from its section. `engines` asks for Node.js 24 or later and `web/.npmrc` sets `engine-strict`; the CI reads the Node.js version from `web/package.json`. Dependabot groups the updates of the week into one pull request (group `web`).
  - `deploy/package.json`: `wrangler` alone, which uploads `web/build` to Cloudflare from the Deploy workflow, with the token of the deployment.
- CI (`.github/workflows/ci.yml`): the job Rust (format, Clippy on the machine and on `wasm32-unknown-unknown`, tests) and the job of the minimum Rust version run when `crates/`, the `Cargo` files, `clippy.toml`, `rust-toolchain.toml`, `.github/workflows/` or `.github/actions/` change; the job Interface (`npm run lint`, `check`, the Vitest tests with Playwright's Chromium, `build`) when `web/` or the Rust code change. A pull request that changes only `deploy/` runs none of them.
- Deploy workflow (`.github/workflows/deploy.yml`): on a pull request that changes `deploy/`, `web/package.json`, `web/vite.config.ts`, `web/static/`, `.github/actions/` or the workflow, it builds the website and tries the upload (`wrangler deploy --dry-run`), without reading `web/static/_headers`. Every merge into `main` deploys the website at once: there is no release to wait for.
- Actions: referenced by their major tag (`@v7`), not pinned to a commit.
- Move together:
  - `wasm-bindgen` is pinned to an exact version, and its command-line tool must be at the same one (`CLAUDE.md`, Development): the CI installs the tool at the version of `Cargo.lock` (`.github/actions/setup-web`), `web/scripts/build-wasm.ts` refuses a mismatch, and the owner installs the new tool on their machine (`cargo install wasm-bindgen-cli --version <version> --locked`). `tsify`, and `serde-wasm-bindgen` that it pulls, follow `wasm-bindgen`.
  - `@fluent/syntax` follows `@fluent/bundle`.
  - `svelte`, `@sveltejs/kit`, `@sveltejs/vite-plugin-svelte`, `svelte-check` and `vite` move together; `vitest` and `@vitest/browser-playwright` share one version.
  - `@types/node` follows the Node.js of `engines`.
- Sensitive, and their hand test (`docs/tests/`): the files dropped, the clipboard, the storage of the browser, the canvas, `@sveltejs/adapter-static` (the static build): `open-builds.md`, or `npm run dev` and open a build of `inputs/builds/`; `wrangler` and what changes the website as deployed (headers, addresses): `website-online.md` once deployed.
