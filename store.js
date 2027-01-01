const KEY = 'papa-zhiv';
const DEFAULTS = {
  itemId: 'cover',
  layers: { tokens: true, labels: true, grid: true },
  tokens: {},
  extraEnemies: {},
  hiddenEnemies: {},
};

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch (error) {
    console.warn('Сохранённые настройки не прочитались, беру начальные', error);
    return { ...DEFAULTS };
  }
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Браузер не даёт сохранять: после перезагрузки фишки встанут на старт', error);
  }
}
