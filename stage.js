import { createOverlay, MAP_WIDTH, MAP_HEIGHT } from './map-overlay.js';

const MAX_SCALE = 5;
const TAP_DISTANCE_PX = 8;
const TAP_MS = 400;
const PLATE_SPLIT = 0.56;
const PLATE_HEIGHT_PX = 200;

const stage = document.getElementById('stage');
const sheet = document.getElementById('sheet');
const plate = document.getElementById('plate');
const fitButton = document.getElementById('fit');

const pointers = new Map();
const view = { scale: 1, x: 0, y: 0 };
let aspect = MAP_WIDTH / MAP_HEIGHT;
let tap = null;
let onTap = () => {};

// Портрет стоит слева, имя справа. На вертикальном экране имя уходит под портрет.
function imageArea() {
  const { clientWidth: width, clientHeight: height } = stage;
  if (plate.hidden) return { width, height, isSideBySide: false };
  const isSideBySide = width > height;
  return isSideBySide
    ? { width: width * PLATE_SPLIT, height, isSideBySide }
    : { width, height: height - PLATE_HEIGHT_PX, isSideBySide };
}

function layout() {
  const area = imageArea();
  const width = Math.min(area.width, area.height * aspect);
  const height = width / aspect;
  const left = area.isSideBySide ? area.width - width : (area.width - width) / 2;
  Object.assign(sheet.style, {
    width: `${width}px`, height: `${height}px`, left: `${left}px`, top: `${(area.height - height) / 2}px`,
  });
  plate.classList.toggle('is-side', area.isSideBySide);
  applyView();
}

function applyView() {
  const limitX = (sheet.offsetWidth * (view.scale - 1)) / 2;
  const limitY = (sheet.offsetHeight * (view.scale - 1)) / 2;
  view.x = Math.min(limitX, Math.max(-limitX, view.x));
  view.y = Math.min(limitY, Math.max(-limitY, view.y));
  sheet.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  fitButton.hidden = view.scale === 1;
}

function resetView() {
  Object.assign(view, { scale: 1, x: 0, y: 0 });
  applyView();
}

function zoomAt(clientX, clientY, factor) {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale * factor));
  const ratio = scale / view.scale;
  const box = sheet.getBoundingClientRect();
  view.x += (clientX - (box.left + box.width / 2)) * (1 - ratio);
  view.y += (clientY - (box.top + box.height / 2)) * (1 - ratio);
  view.scale = scale;
  applyView();
}

function gesture() {
  const [first, second = first] = [...pointers.values()];
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    spread: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

function isControl(event) {
  return event.target.closest('button') !== null;
}

stage.addEventListener('pointerdown', (event) => {
  if (isControl(event)) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  tap = pointers.size === 1 ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
});

stage.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) return;
  const before = gesture();
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const after = gesture();
  view.x += after.x - before.x;
  view.y += after.y - before.y;
  if (before.spread > 0) zoomAt(after.x, after.y, after.spread / before.spread);
  else applyView();
});

function endPointer(event) {
  if (!pointers.delete(event.pointerId) || !tap) return;
  const isTap = event.type === 'pointerup'
    && event.timeStamp - tap.at < TAP_MS
    && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < TAP_DISTANCE_PX;
  tap = null;
  if (isTap) onTap(document.elementFromPoint(event.clientX, event.clientY));
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, endPointer);
stage.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoomAt(event.clientX, event.clientY, Math.exp(-event.deltaY / 400));
}, { passive: false });

fitButton.addEventListener('click', resetView);
new ResizeObserver(layout).observe(stage);

export function setTapListener(listener) {
  onTap = listener;
}

export function setLayers(layers) {
  for (const [name, isVisible] of Object.entries(layers)) sheet.classList.toggle(`no-${name}`, !isVisible);
}

export async function show(item) {
  const image = new Image();
  image.src = `img/${item.image}.webp`;
  image.alt = item.title ?? item.name;
  image.draggable = false;
  sheet.dataset.pending = item.id;
  try {
    await image.decode();
  } catch (error) {
    console.error(`Картинка ${image.src} не загрузилась`, error);
    if (sheet.dataset.pending === item.id) {
      sheet.replaceChildren(Object.assign(document.createElement('p'), {
        className: 'missing', textContent: 'Картинка не загрузилась. Проверьте интернет и нажмите на неё ещё раз.',
      }));
    }
    return;
  }
  if (sheet.dataset.pending !== item.id) return;

  aspect = item.isMap ? MAP_WIDTH / MAP_HEIGHT : image.naturalWidth / image.naturalHeight;
  plate.hidden = !item.name;
  document.getElementById('plate-name').textContent = item.name ?? '';
  document.getElementById('plate-role').textContent = item.role ?? '';
  sheet.replaceChildren(image, ...(item.isMap ? [createOverlay(item)] : []));
  Object.assign(view, { scale: 1, x: 0, y: 0 });
  layout();
  const isMotionOk = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isMotionOk) return;
  // Сам экран остаётся непрозрачным: под ним лежит вкладка с музыкой.
  for (const layer of [sheet, plate]) layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
}
