const face = (image, name, role) => ({ id: image, image, name, role, thumb: `img/face/${image}.webp` });
const scene = (image, title) => ({ id: image, image, title, thumb: `img/thumb/${image}.webp` });
const map = (image, title, gridColor) => ({ ...scene(image, title), isMap: true, gridColor });
const group = (title, ...items) => ({ title, items });
const gallery = (id, title, ...groups) => ({ id, title, groups, items: groups.flatMap(({ items }) => items) });

const DARK_GRID = 'rgb(11 26 42 / .3)';
const LIGHT_GRID = 'rgb(255 255 255 / .24)';

// Координаты подписей на карте города, в единицах карты 1100 × 700.
const CITY_PLACES = [
  { target: 'loc_kareta', title: 'Соляные ворота', x: 82, y: 80, width: 177, height: 112 },
  { target: 'map_1_pereulok', title: 'Стылый переулок', x: 326, y: 210, width: 188, height: 112 },
  { target: 'loc_plakun', title: 'Мастерская «Плакун»', x: 523, y: 80, width: 234, height: 112 },
  { target: 'loc_gorohovaya', title: 'Гороховая, 7', x: 848, y: 50, width: 154, height: 112 },
  { target: 'loc_kabak', title: 'Кабак «Три крысы»', x: 448, y: 570, width: 144, height: 112 },
  { target: 'map_2_led', title: 'Большой канал', x: 518, y: 440, width: 244, height: 60 },
  { target: 'loc_opera', title: 'Старая Опера', x: 846, y: 510, width: 168, height: 112 },
];

export const GALLERIES = [
  gallery('maps', 'Карты', group(
    'Карты',
    { ...map('map_0_gorod', 'Косая Гавань', null), places: CITY_PLACES },
    map('map_1_pereulok', 'Стылый переулок', DARK_GRID),
    map('map_2_led', 'Большой канал', DARK_GRID),
    map('map_3_kulisy', 'За кулисами', LIGHT_GRID),
    map('map_4_scena', 'Сцена Оперы', LIGHT_GRID),
  )),
  gallery(
    'scenes', 'Сцены',
    group(
      'Акт 1',
      { ...scene('cover', 'Заставка'), name: 'Папа жив', role: 'Косая Гавань, самая длинная ночь года' },
      scene('loc_kareta', 'Карета'),
      scene('loc_zasada', 'Стылый переулок'),
    ),
    group(
      'Акт 2',
      scene('loc_plakun', 'Мастерская «Плакун»'),
      scene('loc_gorohovaya', 'Гороховая, 7'),
      scene('loc_kuhnya', 'Кухня на Гороховой'),
      scene('loc_kabinet', 'Кабинет Папы'),
      scene('loc_kabak', 'Кабак «Три крысы»'),
      scene('loc_podval', 'Подвал кабака'),
      scene('loc_stul', 'Матросы у стола'),
      scene('loc_chase', 'Погоня по каналу'),
    ),
    group(
      'Акт 3',
      scene('loc_opera', 'Старая Опера'),
      scene('loc_poklon', 'Папа приехал'),
      scene('loc_sud', 'Суд Папы'),
      scene('loc_tanec', 'Танец'),
      scene('loc_kulisy', 'За кулисами'),
      scene('loc_tost', 'Тост'),
    ),
    group(
      'Акт 4',
      scene('loc_katafalk', 'Катафалк'),
      scene('loc_boi', 'Бой на сцене'),
      scene('loc_slovo', 'Последнее слово'),
    ),
    group(
      'Эпилог',
      scene('loc_rassvet', 'Рассвет'),
      scene('loc_kniga', 'Книжная лавка'),
    ),
  ),
  gallery(
    'faces', 'Лица',
    group(
      'Герои',
      face('pc_druid', 'Друид', 'Пёс с Гороховой'),
      face('pc_bard', 'Менестрель', 'Голос из-за двери'),
      face('pc_orc', 'Полуорк', 'Тот, кто вернулся с Соляной'),
    ),
    group(
      'Облики',
      face('pc_dog', 'Чёрный пёс', 'облик друида'),
      face('pc_bear', 'Медведь', 'облик друида'),
      face('pc_spider', 'Паук', 'облик друида'),
    ),
    group(
      'Сходка',
      face('npc_papa', 'Папа Грош', 'хозяин города'),
      face('npc_marta', 'Марта Счёт', 'казначей'),
      face('npc_gvozd', 'Руфус Гвоздь', 'командир бойцов'),
      face('npc_vesta', 'Тихая', 'воры и шпионы'),
      face('npc_kormilica', 'Кормилица', 'нищие'),
      face('npc_nevod', 'Невод', 'лодочники'),
      face('npc_efim', 'Ефим', 'привратник Оперы'),
      face('npc_savva', 'Савва', 'уличный скрипач'),
    ),
    group(
      'Город',
      face('npc_plakun', 'Мастер Плакун', 'гробовщик'),
      face('npc_frosya', 'Фрося', 'кухарка Папы'),
      face('npc_osip', 'Осип', 'хозяин «Трёх крыс»'),
      face('npc_docnova', 'Доц’нова', 'писательница'),
      face('npc_lotar', 'Капитан Лотар Брандт', 'городская стража'),
    ),
    group(
      'Враги',
      face('npc_rzhavye', '«Ржавые»', 'банда из порта'),
      face('npc_shchepka', 'Щепка', 'самый молодой из «Ржавых»'),
      face('npc_knut', 'Кнут', 'матрос'),
      face('npc_strazha', 'Конная стража', 'люди капитана Брандта'),
      face('npc_mimi', 'Мими', 'танцовщица'),
      face('npc_boicy', 'Синие шарфы', 'бойцы Гвоздя'),
    ),
  ),
  gallery('items', 'Улики', group(
    'Улики',
    scene('item_podushka', 'Подушечка в мастерской'),
    scene('item_surguch', 'Синий сургуч'),
    scene('item_grosh', 'Кукольный грош'),
  )),
];

// Второй ролик включается сам, если первый удалили или закрыли для встраивания.
const track = (scene, name, artist, videoIds) => ({ scene, name, artist, videoIds });

export const PLAYLISTS = [
  {
    title: 'По порядку', tracks: [
      track('Герои читают листы', 'Diamond', 'Klint', ['igKA9E5SHLg', 'NxB4mcaLlfo']),
      track('Карета, последний разговор', 'The Boss', 'James Brown', ['yQfbrsWXuRg', 'jC2ZY2loo74']),
      track('Бой 1: переулок', 'Hot Pants', 'Bobby Byrd', ['qX2e96gb0cA', 'iARuzhUGmrI']),
      track('Дорога по городу', 'Golden Brown', 'The Stranglers', ['Q3KrQGA4oBg', 'ji1TIBybjp4']),
      track('Мастерская Плакуна', 'What’s He Building?', 'Tom Waits', ['04qPdGNA_KM', 'qAkZT_4vL_Y']),
      track('Кабак «Три крысы»', 'Zorba the Greek', 'John Murphy, David Hughes', ['xXuPvTdIqCw', 'gVIOWkk3c0E']),
      track('Бой 2: погоня по льду', 'Fuckin’ in the Bushes', 'Oasis', ['hQONUdzwfC4', 'lK5sIE1PEwQ']),
      track('Вход в Оперу', 'Вальс № 2', 'Шостакович', ['WaKdPgkTZ7M', 'mmCnQDUSO4I']),
      track('Разговор с Гвоздём', 'Angel', 'Massive Attack', ['66A_3uwuZ_I', 'Y69nZWqsCy0']),
      track('Танец с Папой', 'Вальс из «Маскарада»', 'Хачатурян', ['d7TU9TPF-D0', 'fPp3Qh-GRqs']),
      track('Бой 3: тихие раунды', 'Танец феи Драже', 'Чайковский', ['gFjveJ5sgeQ', 'B9zRToy-mwk']),
      track('Бой 3: громкие раунды', 'В пещере горного короля', 'Григ', ['kLp_Hh6DKWc', 'OqvHWUZZdP0']),
      track('Катафалк и расписки', 'Тишина', 'выключает музыку', []),
      track('Бой 4: три гроша', 'I’m a Man', 'Black Strobe', ['30mH-TRfbpk', 'LbPRGDwlfqs']),
      track('Последнее слово', 'On the Nature of Daylight', 'Max Richter', ['rVN1B-tUpgs', 'InyT9Gyoz_o']),
      track('Титры', 'Dreadlock Holiday', '10cc', ['ci2_vHkS5Uk', 'fUNTk5xsxk4']),
    ],
  },
  {
    title: 'Фон и запас', tracks: [
      track('Зимняя ночь', 'Метель и огонь', '8 часов', ['81iRGxYAmMk', 'itv3i0_r4gg']),
      track('Гул кабака', 'Crowded Local Tavern', '3 часа', ['EULoybB2Nsw', 'KecVJnJcSI4']),
      track('Гул бала', 'Baroque Noble Party', '1 час', ['qj0boS-gQTY']),
      track('Запасной бой: «Стул»', 'Discombobulate', 'Hans Zimmer', ['vgRVJksQocM', '4gcoQb1qXkE']),
      track('Запасная погоня', 'Growing Up Londinium', 'Daniel Pemberton', ['e2LLS33eQvk', 'Rpml6_nvxQ8']),
    ],
  },
];
