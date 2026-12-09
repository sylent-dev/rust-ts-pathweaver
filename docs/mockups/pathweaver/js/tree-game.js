// The tree of the game as the application reads it (5b1): the `tree.json` and the sheets of the
// version the website serves (web/src/lib/game-data/, docs/game-data.md, The passive tree), drawn with
// the passives of the sample build (web/static/sample.build), where the other windows keep the tree
// of 0.5.2 of tools/make-data.py, its links straight (js/tree.js). The reference of the links and of
// what a build shows of the tree (specs.md, Passive tree; the owner, 2026-12-05): the links curved as
// the game curves them, three of them along half a circle; neither the links the game hides nor those
// from an ascendancy to the rest of the tree; no passive without a link, unless the build takes it.
// The page is served from the root of the repository (serve.py), which these addresses rely on.

const GAME_FOLDER = "../../web/src/lib/game-data/0.5.5";
const SAMPLE_BUILD = "../../web/static/sample.build";
const SHEET_FILES = { icons: "icons.webp", greyedIcons: "icons-greyed.webp", frames: "frames.webp" };

// The frames of a kind of passive, by their name in the tree export: not taken, then taken. The start
// of a class keeps the shape of the style, as in js/tree.js.
const GAME_FRAMES = {
  small: ["PSSkillFrame", "PSSkillFrameActive"],
  attribute: ["PSSkillFrame", "PSSkillFrameActive"],
  notable: ["NotableFrameUnallocated", "NotableFrameAllocated"],
  keystone: ["KeystoneFrameUnallocated", "KeystoneFrameAllocated"],
  jewelSocket: ["JewelFrameUnallocated", "JewelFrameAllocated"],
};
const GAME_ASCENDANCY_FRAMES = {
  small: ["AscendancyFrameNormalUnallocated", "AscendancyFrameNormalAllocated"],
  notable: ["AscendancyFrameNotableUnallocated", "AscendancyFrameNotableAllocated"],
  ascendancyStart: ["AscendancyStartNode", "AscendancyStartNode"],
};
// The passives the game offers to the Oracle alone have frames of their own in the export.
const GAME_ORACLE_FRAMES = {
  ...GAME_FRAMES,
  small: ["OracleFrameUnallocated", "OracleFrameAllocated"],
  notable: ["OracleFrameNotableUnallocated", "OracleFrameNotableAllocated"],
};
// The kinds of `tree.json` by the names js/tree.js gives the shapes and the radii of the style.
const STYLE_KIND = { jewelSocket: "jewel", classStart: "start", ascendancyStart: "start" };
const styleKind = passive => STYLE_KIND[passive.kind] ?? passive.kind;

// The tree, once its files are read: `passives` in the order of the file, `links` by their indices
// with their curve, `linked` the indices of the passives a link joins, `sheets` the index of the art
// and `art` its images; `sample` the ascendancy and the passives of the sample build.
let GAME = null;

async function loadGameTree() {
  const read = async address => (await fetch(address)).json();
  const [tree, sheets, sample] = await Promise.all([read(`${GAME_FOLDER}/tree.json`), read(`${GAME_FOLDER}/passive-sheets/sheets.json`), read(SAMPLE_BUILD)]);
  const art = Object.fromEntries(await Promise.all(Object.entries(SHEET_FILES).map(async ([name, file]) => {
    const image = new Image();
    image.src = `${GAME_FOLDER}/passive-sheets/${file}`;
    await image.decode();
    return [name, image];
  })));
  const passives = Object.entries(tree.passives).map(([id, passive]) => ({ id, ...passive }));
  const place = new Map(passives.map((passive, index) => [passive.id, index]));
  const links = tree.links.map(link => {
    const [a, b] = [place.get(link.from), place.get(link.to)];
    return { a, b, curve: link.curveCentre ? curveOf(link, passives[a], passives[b]) : null };
  });
  // Each passive of the sample as js/tree.js reads one: its index, its levels, its weapon set.
  const taken = sample.passives.map(entry => [place.get(entry.id), ...entry.level_interval, entry.weapon_set ?? 0]);
  const linked = new Set(links.flatMap(({ a, b }) => [a, b]));
  GAME = { passives, links, linked, sheets, art, sample: { ascendancy: sample.ascendancy, taken } };
  mountGameTrees();
}

// The arc of a curved link, in the units of the game: its centre, its radius, the angles of its two
// ends and the way round. A canvas turns clockwise by default, y down as in the game; a link takes the
// short way round, and the three along half a circle, whose side their centre alone doesn't tell, the
// way `tree.json` writes for them (`halfTurn`, read by its converter in the tree of Path of Building:
// docs/game-data.md, The passive tree).
function curveOf(link, from, to) {
  const { x, y } = link.curveCentre;
  const [start, end] = [from, to].map(passive => Math.atan2(passive.y - y, passive.x - x));
  const turn = (end - start + Math.PI * 2) % (Math.PI * 2);
  const anticlockwise = link.halfTurn ? link.halfTurn === "anticlockwise" : turn > Math.PI;
  return { x, y, radius: Math.hypot(from.x - x, from.y - y), start, end, anticlockwise };
}
// What a build of an ascendancy shows of the tree: the passives of every class and those of its
// ascendancy, at the centre, without those the game offers to another ascendancy alone nor those
// without a link the build doesn't take (the sixteen notables « DeliriumAnoint… » and the six jewel
// sockets of the 22 `isBlighted` of the export); and the links between them the game draws. `taken`
// holds the indices of the passives the build takes at any level.
function gameScene(ascendancy, taken) {
  const { passives, links, linked } = GAME;
  const shown = passives.map((passive, index) => (passive.ascendancy ?? ascendancy) === ascendancy
    && (passive.unlockedBy?.ascendancy ?? ascendancy) === ascendancy
    && (linked.has(index) || taken.has(index)));
  return { shown, links: links.filter(({ a, b }) => shown[a] && shown[b] && isLinkDrawn(passives[a], passives[b])) };
}
// Between two passives shown: not the links the game hides (those of the Smith of Kitava), nor those
// from an ascendancy to the rest of the tree (from the start of a class, and those of the Pathfinder
// to the passives of other classes).
const isLinkDrawn = (a, b) => !a.hidesItsLinks && !b.hidesItsLinks && (a.ascendancy === undefined) === (b.ascendancy === undefined);

// Draws a scene in a canvas, as drawTree of js/tree.js draws the tree of the mock-up, whose layers,
// tokens and shapes it keeps: the links by state, the art of the game from close enough, the shapes
// of the style from afar, the ring of what is new.
function drawGameTree(canvas, scene, states, sets, view, look) {
  const { passives, sheets, art } = GAME;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const context = canvas.getContext("2d");
  const colour = name => token(canvas, name);
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const screen = ({ x, y }) => [(x - view.x) * view.scale + width / 2, (y - view.y) * view.scale + height / 2];
  const stateOf = index => (states[index] === 3 ? 2 : states[index]);

  // The links taken later of one weapon set alone in its colour, faint (5c3, the owner, 2026-12-06);
  // those of both sets in the colour of the later passives.
  const takenWidth = Number.parseFloat(colour("--tree-edge-width")) || 2;
  const laterSetStrength = Number.parseFloat(colour("--tree-later-set-strength")) || 0.6;
  const linkLayers = [
    [0, 3, colour("--tree-edge"), 1, 1],
    [1, 3, colour("--tree-later"), 1, 1],
    [1, 1, colour("--tree-set-1"), 1, laterSetStrength],
    [1, 2, colour("--tree-set-2"), 1, laterSetStrength],
    [2, 3, colour("--tree-edge-taken"), takenWidth, 1],
    [2, 1, colour("--tree-set-1"), takenWidth, look[1]],
    [2, 2, colour("--tree-set-2"), takenWidth, look[2]],
  ];
  for (const [layer, set, stroke, lineWidth, alpha] of linkLayers) {
    context.beginPath();
    for (const link of scene.links) {
      if (Math.min(stateOf(link.a), stateOf(link.b)) !== layer || (layer >= 1 && (sets[link.a] & sets[link.b] || 3) !== set)) continue;
      const { curve } = link;
      context.moveTo(...screen(passives[link.a]));
      if (curve) context.arc(...screen(curve), curve.radius * view.scale, curve.start, curve.end, curve.anticlockwise);
      else context.lineTo(...screen(passives[link.b]));
    }
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.globalAlpha = alpha;
    context.stroke();
  }
  context.globalAlpha = 1;

  // The pixels of the screen per pixel of the sheets, and whether the art is drawn at this zoom.
  const size = view.scale / sheets.scale;
  const hasArt = sheets.frames.PSSkillFrame.width * size >= ICONS_FROM;
  const framesOf = passive => (passive.ascendancy ? GAME_ASCENDANCY_FRAMES : passive.unlockedBy?.ascendancy ? GAME_ORACLE_FRAMES : GAME_FRAMES)[passive.kind];
  const frameOf = (passive, taken) => hasArt && framesOf(passive) && sheets.frames[framesOf(passive)[taken ? 1 : 0]];
  const isVisible = ([x, y], margin) => x > -margin && y > -margin && x < width + margin && y < height + margin;
  const put = (image, { x, y, width: w, height: h }, [atX, atY]) => context.drawImage(image, x, y, w, h, atX - (w * size) / 2, atY - (h * size) / 2, w * size, h * size);
  const shapes = shapeOf(canvas);
  const radiusOf = (passive, taken) => {
    const frame = frameOf(passive, taken);
    return frame ? (frame.width * size) / 2 : Math.max(1.5, NODE_RADIUS[styleKind(passive)] * view.scale);
  };
  const fills = [colour("--tree-node"), colour("--tree-node"), colour("--tree-taken"), colour("--tree-taken")];
  const strokes = [colour("--tree-node-line"), colour("--tree-later"), colour("--tree-taken"), colour("--tree-taken")];
  context.imageSmoothingQuality = "high";
  for (const state of NODE_STATES.keys()) {
    context.beginPath();
    for (const [index, passive] of passives.entries()) {
      if (!scene.shown[index] || states[index] !== state) continue;
      const at = screen(passive), frame = frameOf(passive, state >= 2);
      if (!isVisible(at, 60)) continue;
      if (!frame) {
        shapes[styleKind(passive)](context, ...at, radiusOf(passive, false));
        continue;
      }
      const icon = sheets.icons[passive.iconIndex];
      if (icon) put(state >= 2 ? art.icons : art.greyedIcons, icon, at);
      put(art.frames, frame, at);
    }
    context.fillStyle = fills[state];
    context.fill();
    context.strokeStyle = strokes[state];
    context.lineWidth = 1;
    context.stroke();
  }

  // What is new at the level: the ring of the accent.
  context.strokeStyle = colour("--accent");
  context.lineWidth = 2;
  context.beginPath();
  for (const [index, passive] of passives.entries()) {
    if (!scene.shown[index] || states[index] !== 3) continue;
    const [x, y] = screen(passive), radius = radiusOf(passive, true) + 5;
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, Math.PI * 2);
  }
  context.stroke();
}

// The windows of the section (sections/tree-links.js), by the data-case of their canvas: the
// ascendancy of the build they draw; `level` for the passives of the sample at that level, and
// without one every passive drawn as taken, so that the links read; the passives their first view
// frames, and the deepest scale that frame may take, in pixels per unit of the game.
const idsIn = ids => passive => ids.includes(passive.id);
// Whether the sample takes the passive at this index in this weapon set alone, at a level or another.
const isOfSet = (index, set) => GAME.sample.taken.some(([place, , , takenIn]) => place === index && takenIn === set);
const ofAscendancy = ascendancy => passive => passive.ascendancy === ascendancy;
const GAME_CASES = {
  sample: { level: 72, frames: (_, index, taken) => taken.has(index) },
  laterSetI: { level: 69, frames: (_, index) => isOfSet(index, 1), maxScale: 0.6 },
  takenSetI: { level: 72, frames: (_, index) => isOfSet(index, 1), maxScale: 0.6 },
  laterSetII: { level: 69, frames: (_, index) => isOfSet(index, 2), maxScale: 0.6 },
  takenSetII: { level: 72, frames: (_, index) => isOfSet(index, 2), maxScale: 0.6 },
  curves: { frames: idsIn(["chaos2", "chaos37"]), maxScale: 0.3 },
  halfAttacks: { frames: idsIn(["area_attacks49", "area_attacks59"]), maxScale: 0.9 },
  halfChaos: { frames: idsIn(["chaos12", "chaos37"]), maxScale: 0.9 },
  halfCriticals: { frames: idsIn(["criticals23", "criticals37"]), maxScale: 0.9 },
  deadeye: { level: 100, frames: ofAscendancy("Ranger1") },
  pathfinder: { ascendancy: "Ranger3", frames: ofAscendancy("Ranger3") },
  smith: { ascendancy: "Warrior3", frames: ofAscendancy("Warrior3") },
  oracle: { ascendancy: "Druid1", frames: idsIn(["oracle_beast_corruption15_"]), maxScale: 0.2 },
};

// The views of the windows, by their case: each keeps its own when the page is drawn again.
STATE.gameViews = {};
const GAME_ZOOM_RANGE = [0.005, 1.5];

// Draws a window of the section: its scene and its states after its case.
function drawGameCase(canvas) {
  const { passives, sample } = GAME;
  const key = canvas.dataset.case, { ascendancy = sample.ascendancy, level, frames, maxScale = Infinity } = GAME_CASES[key];
  // Without a level, a passive without a link stays one the build doesn't take.
  const taken = level === undefined ? GAME.linked : new Set(sample.taken.map(([index]) => index));
  const scene = gameScene(ascendancy, taken);
  const states = level === undefined ? new Uint8Array(passives.length).fill(2) : treeStates(sample.taken, passives.length, level);
  const sets = level === undefined ? new Uint8Array(passives.length).fill(3) : setMasks(sample.taken, passives.length);
  if (!STATE.gameViews[key]) {
    const points = passives.filter((passive, index) => frames(passive, index, taken)).map(({ x, y }) => [x, y]);
    const view = fitView(points, canvas.clientWidth, canvas.clientHeight, 80, 0);
    STATE.gameViews[key] = { ...view, scale: Math.min(view.scale, maxScale) };
  }
  drawGameTree(canvas, scene, states, sets, STATE.gameViews[key], restingLook(STATE.set));
}

// A drag or a turn of the wheel asks for a drawing, one per frame of the screen at most, counted by
// the counter of the window when it has one (countFrame of js/tree.js).
const GAME_ASKED = new Set();
function askGameDrawing(canvas) {
  if (GAME_ASKED.size === 0) requestAnimationFrame(() => {
    const canvases = [...GAME_ASKED];
    GAME_ASKED.clear();
    for (const asked of canvases) {
      const start = performance.now();
      drawGameCase(asked);
      const meter = asked.parentElement.querySelector(".app-fps");
      if (meter) countFrame(meter, performance.now() - start);
    }
  });
  GAME_ASKED.add(canvas);
}

// Draws every window of the section, each dragged and zoomed with the wheel around the pointer.
function mountGameTrees() {
  if (!GAME) return;
  for (const canvas of document.querySelectorAll('canvas[data-tree="game"]')) {
    drawGameCase(canvas);
    const view = () => STATE.gameViews[canvas.dataset.case];
    canvas.onwheel = event => {
      event.preventDefault();
      const [dx, dy] = [event.offsetX - canvas.clientWidth / 2, event.offsetY - canvas.clientHeight / 2];
      const { x, y, scale: from } = view();
      const scale = Math.min(GAME_ZOOM_RANGE[1], Math.max(GAME_ZOOM_RANGE[0], from * (event.deltaY < 0 ? 1.2 : 1 / 1.2)));
      Object.assign(view(), { x: x + dx / from - dx / scale, y: y + dy / from - dy / scale, scale });
      askGameDrawing(canvas);
    };
    canvas.onpointerdown = event => {
      canvas.setPointerCapture(event.pointerId);
      let [lastX, lastY] = [event.clientX, event.clientY];
      canvas.onpointermove = move => {
        view().x -= (move.clientX - lastX) / view().scale;
        view().y -= (move.clientY - lastY) / view().scale;
        [lastX, lastY] = [move.clientX, move.clientY];
        askGameDrawing(canvas);
      };
      canvas.onpointerup = () => { canvas.onpointermove = null; };
    };
  }
}

AFTER_RENDER.push(mountGameTrees);
loadGameTree();
