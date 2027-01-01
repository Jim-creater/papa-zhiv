import { GALLERIES } from './data.js';
import { closeCatalog, isCatalogOpen, openCatalog } from './catalog.js';
import { initMusic } from './music.js';
import { addEnemy, areEnemiesHidden, hasTokens, resetTokens, toggleEnemies } from './map-overlay.js';
import { setLayers, setTapListener, show } from './stage.js';
import { save, state } from './store.js';

const byId = (id) => document.getElementById(id);
const PARALLEL_DOWNLOADS = 4;
const FITS_IN_STRIP = 6;
const MUSIC_TAB = { id: 'music', title: 'Музыка' };
const lastItemOf = new Map(GALLERIES.map((gallery) => [gallery.id, gallery.items[0]]));
const tabButtons = new Map();
let activeTab = null;

const galleryOf = (itemId) => GALLERIES.find(({ items }) => items.some(({ id }) => id === itemId)) ?? GALLERIES[1];

function updateMapTools(item) {
  const isBattleMap = Boolean(item.isMap) && hasTokens(item.id);
  const isHidden = isBattleMap && areEnemiesHidden(item.id);
  const button = byId('enemies');
  button.hidden = !isBattleMap || !state.layers.tokens;
  button.classList.toggle('is-off', isHidden);
  button.setAttribute('aria-label', isHidden ? 'Показать врагов' : 'Спрятать врагов');
  byId('layers-button').hidden = !item.isMap;
  byId('add-enemy').disabled = !isBattleMap || isHidden;
  byId('reset-tokens').disabled = !isBattleMap;
}

function showItem(gallery, item) {
  lastItemOf.set(gallery.id, item);
  state.itemId = item.id;
  save();
  for (const thumb of byId('strip').querySelectorAll('.thumb')) {
    const isCurrent = thumb.dataset.id === item.id;
    thumb.setAttribute('aria-pressed', String(isCurrent));
    if (isCurrent) thumb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  updateMapTools(item);
  show(item);
}

function makeThumb(gallery, item) {
  const thumb = Object.assign(document.createElement('button'), {
    type: 'button', className: `thumb thumb-${gallery.id}`, title: item.title ?? item.name,
  });
  thumb.dataset.id = item.id;
  thumb.append(Object.assign(new Image(), { src: item.thumb, alt: item.title ?? item.name, draggable: false }));
  thumb.addEventListener('click', () => {
    setCatalogOpen(false);
    showItem(gallery, item);
  });
  return thumb;
}

function buildStrip(gallery) {
  const hasGroups = gallery.groups.length > 1;
  byId('strip').replaceChildren(...gallery.groups.flatMap(({ title, items }) => [
    ...(hasGroups ? [Object.assign(document.createElement('span'), { className: 'strip-group', textContent: title })] : []),
    ...items.map((item) => makeThumb(gallery, item)),
  ]));
}

function setCatalogOpen(isOpen) {
  if (isOpen) {
    const gallery = GALLERIES.find(({ id }) => id === activeTab);
    openCatalog(gallery, state.itemId, (item) => {
      setCatalogOpen(false);
      showItem(gallery, item);
    });
  } else closeCatalog();
  byId('stage').inert = isOpen;
  byId('all').setAttribute('aria-expanded', String(isOpen));
}

function openTab(tabId) {
  if (tabId === activeTab) return;
  activeTab = tabId;
  for (const [id, button] of tabButtons) {
    if (id === tabId) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  const isMusic = tabId === MUSIC_TAB.id;
  // Плеер лежит под экраном и не трогается: если его скрыть или перенести, музыка оборвётся.
  byId('stage').hidden = isMusic;
  byId('music').inert = !isMusic;
  byId('hide').hidden = isMusic;
  closeLayers();
  setCatalogOpen(false);
  if (isMusic) {
    byId('all').hidden = true;
    byId('strip').replaceChildren();
    byId('layers-button').hidden = true;
    byId('enemies').hidden = true;
    return;
  }
  const gallery = GALLERIES.find(({ id }) => id === tabId);
  byId('all').hidden = gallery.items.length <= FITS_IN_STRIP;
  buildStrip(gallery);
  showItem(gallery, lastItemOf.get(tabId));
}

function openItem(itemId) {
  const gallery = galleryOf(itemId);
  const item = gallery.items.find(({ id }) => id === itemId) ?? gallery.items[0];
  lastItemOf.set(gallery.id, item);
  if (activeTab === gallery.id) showItem(gallery, item);
  else openTab(gallery.id);
}

function buildTabs() {
  for (const { id, title } of [...GALLERIES, MUSIC_TAB]) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: title });
    button.addEventListener('click', () => openTab(id));
    tabButtons.set(id, button);
    byId('tabs').append(button);
  }
}

function setPanelHidden(isHidden) {
  byId('panel').hidden = isHidden;
  closeLayers();
}

function closeLayers() {
  byId('layers').hidden = true;
  byId('layers-button').setAttribute('aria-expanded', 'false');
}

function initLayers() {
  for (const checkbox of byId('layers').querySelectorAll('[data-layer]')) {
    checkbox.checked = state.layers[checkbox.dataset.layer];
    checkbox.addEventListener('change', () => {
      state.layers[checkbox.dataset.layer] = checkbox.checked;
      setLayers(state.layers);
      save();
      updateMapTools(lastItemOf.get(activeTab));
    });
  }
  setLayers(state.layers);
  byId('layers-button').addEventListener('click', () => {
    const isOpening = byId('layers').hidden;
    byId('layers').hidden = !isOpening;
    byId('layers-button').setAttribute('aria-expanded', String(isOpening));
  });
  for (const [buttonId, changeTokens] of [['add-enemy', addEnemy], ['reset-tokens', resetTokens]]) {
    byId(buttonId).addEventListener('click', () => {
      changeTokens(state.itemId);
      openItem(state.itemId);
    });
  }
}

function initKeyboard() {
  document.addEventListener('keydown', (event) => {
    const place = event.target.closest?.('.place');
    if (place && (event.key === 'Enter' || event.key === ' ')) {
      openItem(place.dataset.target);
      return;
    }
    if (event.key === 'Escape') {
      if (isCatalogOpen()) setCatalogOpen(false);
      else if (byId('layers').hidden) setPanelHidden(false);
      else closeLayers();
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const gallery = GALLERIES.find(({ id }) => id === activeTab);
    if (!step || !gallery || isCatalogOpen()) return;
    const next = gallery.items[gallery.items.indexOf(lastItemOf.get(gallery.id)) + step];
    if (next) showItem(gallery, next);
  });
}

// Без этого iPad гаснет посреди боя. Браузер снимает запрет, когда вкладку сворачивают.
async function keepScreenOn() {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    await navigator.wakeLock.request('screen');
  } catch (error) {
    console.info('Браузер не разрешил держать экран включённым', error);
  }
}

async function cacheForOffline() {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    const images = [...new Set(GALLERIES.flatMap(({ items }) => items.flatMap(({ image, thumb }) => [`img/${image}.webp`, `img/thumb/${image}.webp`, thumb])))];
    const downloadNext = async () => {
      while (images.length > 0) await fetch(images.shift());
    };
    await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, downloadNext));
  } catch (error) {
    console.warn('Не удалось сохранить картинки для работы без интернета', error);
  }
}

buildTabs();
initLayers();
initKeyboard();
initMusic();
setTapListener((tapped) => {
  const place = tapped?.closest('.place');
  if (!byId('layers').hidden) closeLayers();
  else if (place) openItem(place.dataset.target);
  else setPanelHidden(!byId('panel').hidden);
});
byId('enemies').addEventListener('click', () => {
  toggleEnemies(state.itemId);
  updateMapTools(lastItemOf.get(activeTab));
});
byId('all').addEventListener('click', () => setCatalogOpen(!isCatalogOpen()));
byId('hide').addEventListener('click', () => {
  setCatalogOpen(false);
  setPanelHidden(true);
});
document.addEventListener('pointerdown', keepScreenOn, { once: true });
document.addEventListener('visibilitychange', keepScreenOn);

openItem(state.itemId);
cacheForOffline();
