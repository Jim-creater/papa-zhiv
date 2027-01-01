import { PLAYLISTS } from './data.js';

const START_TIMEOUT_MS = 4000;
const byId = (id) => document.getElementById(id);
const rows = new Map();

let player = null;
let isReady = false;
let current = null;
let videoIndex = 0;
let startTimer = 0;

function setHint(text) {
  byId('hint').textContent = text;
  byId('hint').hidden = !text;
}

function setPlaying(isPlaying) {
  byId('now').classList.toggle('is-playing', isPlaying);
  byId('now').setAttribute('aria-label', `${isPlaying ? 'Пауза' : 'Играть'}: ${current?.name ?? ''}`);
  for (const [track, row] of rows) {
    row.setAttribute('aria-pressed', String(track === current));
    row.classList.toggle('is-playing', track === current && isPlaying);
  }
}

function startVideo() {
  setHint('');
  clearTimeout(startTimer);
  startTimer = setTimeout(() => {
    setHint('Не заиграло? Нажмите один раз на само видео. Дальше треки будут включаться из списка.');
  }, START_TIMEOUT_MS);
  player.loadVideoById(current.videoIds[videoIndex]);
}

function stopMusic() {
  clearTimeout(startTimer);
  setHint('');
  if (isReady) player.stopVideo();
  setPlaying(false);
}

function selectTrack(track) {
  if (track === current && track.videoIds.length) {
    togglePlayback();
    return;
  }
  current = track;
  videoIndex = 0;
  const isSilence = track.videoIds.length === 0;
  byId('track-name').textContent = track.name;
  byId('track-artist').textContent = track.artist;
  byId('now-name').textContent = track.name;
  byId('now').hidden = isSilence;
  setPlaying(false);
  if (isSilence) stopMusic();
  else if (isReady) startVideo();
  else setHint('Подключаюсь к YouTube. Если это надолго, проверьте интернет.');
}

export function togglePlayback() {
  if (!isReady || !current?.videoIds.length) return;
  if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
  else player.playVideo();
}

function onStateChange({ data: playerState }) {
  if (playerState === YT.PlayerState.PLAYING) {
    clearTimeout(startTimer);
    setHint('');
    // Касание самого видео до выбора сцены запускает первый трек списка.
    current ??= PLAYLISTS[0].tracks[0];
    setPlaying(true);
  } else if (playerState === YT.PlayerState.PAUSED) {
    setPlaying(false);
  } else if (playerState === YT.PlayerState.ENDED && current?.videoIds.length) {
    player.seekTo(0);
    player.playVideo();
  }
}

function onError({ data: code }) {
  clearTimeout(startTimer);
  if (!current) return;
  videoIndex += 1;
  if (videoIndex < current.videoIds.length) {
    startVideo();
    return;
  }
  setPlaying(false);
  setHint(`YouTube не отдаёт этот трек (код ${code}). Включите соседний.`);
}

function buildPlaylists() {
  for (const { title, tracks } of PLAYLISTS) {
    const heading = Object.assign(document.createElement('h2'), { textContent: title });
    const list = document.createElement('ol');
    for (const track of tracks) {
      const row = Object.assign(document.createElement('button'), { type: 'button', className: 'row' });
      const scene = Object.assign(document.createElement('span'), { className: 'row-scene', textContent: track.scene });
      const name = Object.assign(document.createElement('span'), {
        className: 'row-track', textContent: `${track.name} · ${track.artist}`,
      });
      row.append(scene, name);
      row.setAttribute('aria-pressed', 'false');
      row.addEventListener('click', () => selectTrack(track));
      rows.set(track, row);
      const entry = document.createElement('li');
      entry.append(row);
      list.append(entry);
    }
    byId('playlist').append(heading, list);
  }
}

function connectYouTube() {
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('youtube', {
      width: '100%',
      height: '100%',
      videoId: PLAYLISTS[0].tracks[0].videoIds[0],
      playerVars: { playsinline: 1, rel: 0, origin: location.origin },
      events: {
        onReady: () => {
          isReady = true;
          setHint('');
          if (current?.videoIds.length) startVideo();
        },
        onStateChange,
        onError,
      },
    });
  };
  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  script.onerror = () => setHint('Нет связи с YouTube. Карты работают и без него, для музыки нужен интернет.');
  document.head.append(script);
}

export function initMusic() {
  buildPlaylists();
  connectYouTube();
  byId('now').addEventListener('click', togglePlayback);
}
