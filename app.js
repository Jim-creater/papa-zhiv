import { GALLERIES } from './data.js';
import { initMusic } from './music.js';
import { hasTokens } from './map-overlay.js';
import { setLayers, setTapListener, show } from './stage.js';
import { save, state } from './store.js';

const byId = (id) => document.getElementById(id);
const MUSIC_TAB = { id: 'music', title: 'Музыка' };
const lastItemOf = new Map(GALLERIES.map((gallery) => [gallery.id, gallery.items[0]]));
const tabButtons = new Map();
let activeTab = null;

const galleryOf = (itemId) => GALLERIES.find(({ items }) => items.some(({ id }) => id === itemId)) ?? GALLERIES[1];

function showItem(gallery, item) {
  lastItemOf.set(gallery.id, item);
  state.itemId = item.id;
  save();
  for (const thumb of byId('strip').children) {
    const isCurrent = thumb.dataset.id === item.id;
    thumb.setAttribute('aria-pressed', String(isCurrent));
    if (isCurrent) thumb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  byId('layers-button').hidden = !item.isMap;
  byId('reset-tokens').disabled = !item.isMap || !hasTokens(item.id);
  show(item);
}

function buildStrip(gallery) {
  const thumbs = gallery.items.map((item) => {
    const thumb = Object.assign(document.createElement('button'), {
      type: 'button', className: `thumb thumb-${gallery.id}`, title: item.title ?? item.name,
    });
    thumb.dataset.id = item.id;
    thumb.append(Object.assign(new Image(), { src: item.thumb, alt: item.title ?? item.name, draggable: false }));
    thumb.addEventListener('click', () => showItem(gallery, item));
    return thumb;
  });
  byId('strip').replaceChildren(...thumbs);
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
  if (isMusic) {
    byId('strip').replaceChildren();
    byId('layers-button').hidden = true;
    return;
  }
  const gallery = GALLERIES.find(({ id }) => id === tabId);
  buildStrip(gallery);
  showItem(gallery, lastItemOf.get(tabId));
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
    });
  }
  setLayers(state.layers);
  byId('layers-button').addEventListener('click', () => {
    const isOpening = byId('layers').hidden;
    byId('layers').hidden = !isOpening;
    byId('layers-button').setAttribute('aria-expanded', String(isOpening));
  });
  byId('reset-tokens').addEventListener('click', () => {
    delete state.tokens[state.itemId];
    const gallery = galleryOf(state.itemId);
    showItem(gallery, lastItemOf.get(gallery.id));
  });
}

function initKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (byId('layers').hidden) setPanelHidden(false);
      else closeLayers();
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const gallery = GALLERIES.find(({ id }) => id === activeTab);
    if (!step || !gallery) return;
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
    const images = GALLERIES.flatMap(({ items }) => items.flatMap(({ image, thumb }) => [`img/${image}.webp`, thumb]));
    for (const url of images) await fetch(url);
  } catch (error) {
    console.warn('Не удалось сохранить картинки для работы без интернета', error);
  }
}

buildTabs();
initLayers();
initKeyboard();
initMusic();
setTapListener(() => {
  if (byId('layers').hidden) setPanelHidden(!byId('panel').hidden);
  else closeLayers();
});
byId('hide').addEventListener('click', () => setPanelHidden(true));
document.addEventListener('pointerdown', keepScreenOn, { once: true });
document.addEventListener('visibilitychange', keepScreenOn);

const startGallery = galleryOf(state.itemId);
lastItemOf.set(startGallery.id, startGallery.items.find(({ id }) => id === state.itemId) ?? startGallery.items[0]);
openTab(startGallery.id);
cacheForOffline();
