import { MAP_LAYERS } from './map-layers.js';
import { state, save } from './store.js';

const SVG = 'http://www.w3.org/2000/svg';
export const MAP_WIDTH = 1100;
export const MAP_HEIGHT = 700;
const CELL = 50;
const TOKEN_RADIUS = 22;
const DOUBLE_TAP_MS = 350;
const DRAG_THRESHOLD_PX = 6;
const ENEMY_COLOR = '#8a2b22';
const MAX_EXTRA_ENEMIES = 8;

function svg(tag, attributes = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function gridPath() {
  let path = '';
  for (let x = 0; x <= MAP_WIDTH; x += CELL) path += `M${x} 0V${MAP_HEIGHT}`;
  for (let y = 0; y <= MAP_HEIGHT; y += CELL) path += `M0 ${y}H${MAP_WIDTH}`;
  return path;
}

function placeToken(node, { x, y, isDown }) {
  node.setAttribute('transform', `translate(${(x + 0.5) * CELL} ${(y + 0.5) * CELL})`);
  node.classList.toggle('is-down', Boolean(isDown));
}

function makeToken(token) {
  const parts = [svg('circle', { r: TOKEN_RADIUS, fill: token.color })];
  if (token.face) {
    const size = TOKEN_RADIUS * 2;
    parts.push(svg('image', {
      href: `img/face/${token.face}.webp`, x: -TOKEN_RADIUS, y: -TOKEN_RADIUS,
      width: size, height: size, 'clip-path': 'url(#token-clip)',
    }));
  } else {
    const label = svg('text', { y: 6, 'text-anchor': 'middle' });
    label.textContent = token.id;
    parts.push(label);
  }
  parts.push(svg('circle', { r: TOKEN_RADIUS, class: 'token-ring', stroke: token.color }));
  parts.push(svg('path', { d: 'M-14 -14L14 14M14 -14L-14 14', class: 'token-cross' }));
  return svg('g', { class: token.color === ENEMY_COLOR ? 'token is-enemy' : 'token' }, parts);
}

function enableDragging(node, token, mapId, root) {
  let grab = null;
  let lastTapAt = 0;

  const toCell = (event) => {
    const box = root.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * (MAP_WIDTH / CELL) - 0.5,
      y: ((event.clientY - box.top) / box.height) * (MAP_HEIGHT / CELL) - 0.5,
    };
  };
  const position = () => state.tokens[mapId]?.[token.id] ?? { x: token.x, y: token.y };
  const moveTo = (next) => {
    state.tokens[mapId] = { ...state.tokens[mapId], [token.id]: next };
    placeToken(node, next);
  };

  node.addEventListener('pointerdown', (event) => {
    if (grab) return;
    event.stopPropagation();
    node.setPointerCapture(event.pointerId);
    grab = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, hasMoved: false };
  });
  node.addEventListener('pointermove', (event) => {
    if (grab?.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY);
    grab.hasMoved ||= distance > DRAG_THRESHOLD_PX;
    if (grab.hasMoved) moveTo({ ...position(), ...toCell(event) });
  });
  const release = (event) => {
    if (grab?.pointerId !== event.pointerId) return;
    event.stopPropagation();
    const { hasMoved } = grab;
    grab = null;
    const current = position();
    if (hasMoved) {
      const columns = MAP_WIDTH / CELL - 1;
      const rows = MAP_HEIGHT / CELL - 1;
      const snap = (cell, max) => Math.min(max, Math.max(0, Math.round(cell)));
      moveTo({ ...current, x: snap(current.x, columns), y: snap(current.y, rows) });
    } else if (event.timeStamp - lastTapAt < DOUBLE_TAP_MS) {
      moveTo({ ...current, isDown: !current.isDown });
      lastTapAt = 0;
    } else {
      lastTapAt = event.timeStamp;
    }
    // Поднимать фишку поверх других можно только сейчас: перенос узла во время касания обрывает его.
    if (hasMoved) node.parentNode.append(node);
    save();
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, release);
}

function extraEnemies(mapId) {
  return Array.from({ length: state.extraEnemies[mapId] ?? 0 }, (_, index) => (
    { id: `+${index + 1}`, x: 7 + index, y: 8, color: ENEMY_COLOR }
  ));
}

function makePlace({ target, title, ...box }) {
  return svg('rect', { ...box, rx: 7, class: 'place', role: 'button', tabindex: 0, 'aria-label': title, 'data-target': target });
}

export function hasTokens(mapId) {
  return MAP_LAYERS[mapId].tokens.length > 0;
}

export function addEnemy(mapId) {
  state.extraEnemies[mapId] = Math.min(MAX_EXTRA_ENEMIES, (state.extraEnemies[mapId] ?? 0) + 1);
  save();
}

export function areEnemiesHidden(mapId) {
  return Boolean(state.hiddenEnemies[mapId]);
}

export function toggleEnemies(mapId) {
  state.hiddenEnemies[mapId] = !areEnemiesHidden(mapId);
  document.querySelector('.overlay')?.classList.toggle('no-enemies', areEnemiesHidden(mapId));
  save();
}

export function resetTokens(mapId) {
  delete state.tokens[mapId];
  delete state.extraEnemies[mapId];
  save();
}

export function createOverlay({ id, gridColor, places = [] }) {
  const { labels, tokens } = MAP_LAYERS[id];
  const root = svg('svg', { viewBox: `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`, class: 'overlay' });
  root.append(svg('defs', {}, [
    svg('clipPath', { id: 'token-clip' }, [svg('circle', { r: TOKEN_RADIUS })]),
  ]));
  if (gridColor) root.append(svg('path', { d: gridPath(), stroke: gridColor, class: 'layer-grid' }));

  const labelLayer = svg('g', { class: 'layer-labels' });
  labelLayer.innerHTML = labels;
  labelLayer.append(...places.map(makePlace));
  const tokenLayer = svg('g', { class: 'layer-tokens' });
  for (const token of [...tokens, ...extraEnemies(id)]) {
    const node = makeToken(token);
    placeToken(node, state.tokens[id]?.[token.id] ?? token);
    enableDragging(node, token, id, root);
    tokenLayer.append(node);
  }
  root.append(labelLayer, tokenLayer);
  root.classList.toggle('no-enemies', areEnemiesHidden(id));
  return root;
}
