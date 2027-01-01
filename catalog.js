const catalog = document.getElementById('catalog');

function makeCard(item, isCurrent, onPick) {
  const card = Object.assign(document.createElement('button'), { type: 'button', className: 'card' });
  if (isCurrent) card.setAttribute('aria-current', 'true');
  const picture = Object.assign(new Image(), { src: `img/thumb/${item.image}.webp`, alt: '', loading: 'lazy', draggable: false });
  const title = Object.assign(document.createElement('span'), { textContent: item.title ?? item.name });
  card.append(picture, title);
  card.addEventListener('click', () => onPick(item));
  return card;
}

function makeGroup(galleryId, { title, items }, currentId, onPick) {
  const section = Object.assign(document.createElement('section'), { className: 'catalog-group' });
  const cards = Object.assign(document.createElement('div'), { className: `cards cards-${galleryId}` });
  cards.append(...items.map((item) => makeCard(item, item.id === currentId, onPick)));
  section.append(Object.assign(document.createElement('h2'), { textContent: title }), cards);
  return section;
}

export const isCatalogOpen = () => !catalog.hidden;

export function closeCatalog() {
  catalog.hidden = true;
  catalog.replaceChildren();
}

export function openCatalog({ id, groups }, currentId, onPick) {
  catalog.replaceChildren(...groups.map((entry) => makeGroup(id, entry, currentId, onPick)));
  catalog.hidden = false;
  const current = catalog.querySelector('[aria-current]');
  current?.scrollIntoView({ block: 'center' });
  current?.focus({ preventScroll: true });
}
