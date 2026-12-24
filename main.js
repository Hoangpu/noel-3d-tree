import { ChristmasTreeScene } from './tree-scene.js';
import { ChristmasMusicBox, SONGS } from './music-box.js';

const stageEl = document.getElementById('canvas-container');
const playBtn = document.getElementById('play-toggle-btn');
const playBtnLabel = document.getElementById('play-btn-label');
const musicDisc = document.getElementById('music-disc');
const songTitleEl = document.getElementById('current-song-title');
const statusSubEl = document.getElementById('music-status-sub');
const volumeSlider = document.getElementById('volume-slider');
const songPills = document.querySelectorAll('.song-pill');
const paletteBtns = document.querySelectorAll('.chip-btn[data-palette]');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const hudToggleBtn = document.getElementById('hud-toggle-btn');
const countdownEl = document.getElementById('countdown-text');
const visualizerBars = document.querySelectorAll('.v-bar');
const dockEl = document.getElementById('music-box-dock');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let musicBox;
const treeScene = new ChristmasTreeScene(stageEl, {
  reducedMotion: reducedMotionQuery.matches,
  onTreePluck: (heightNorm) => {
    musicBox.pluckByHeight(heightNorm);
  },
});

let dockGlow = 0;

musicBox = new ChristmasMusicBox({
  onNote: (noteEvent) => {
    treeScene.triggerMusicalPulse(noteEvent);
    dockGlow = Math.min(1, dockGlow + noteEvent.velocity * 0.48);
  },
  onStateChange: ({ isPlaying, song }) => {
    songTitleEl.textContent = song.title;
    statusSubEl.textContent = isPlaying
      ? song.subtitle
      : 'Bấm Phát nhạc hoặc chạm vào cây thông để ngân vang tiếng chuông';

    playBtnLabel.textContent = isPlaying ? 'Tạm dừng' : 'Phát nhạc';
    playBtn.classList.toggle('is-playing', isPlaying);
    musicDisc.classList.toggle('is-spinning', isPlaying);
  },
});

// Initialize default song title & subtitle
songTitleEl.textContent = SONGS.jingle.title;

playBtn.addEventListener('click', () => {
  musicBox.toggle();
});

volumeSlider.addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  musicBox.setVolume(val);
});

for (const pill of songPills) {
  pill.addEventListener('click', () => {
    const key = pill.dataset.song;
    for (const p of songPills) {
      p.classList.toggle('is-selected', p === pill);
    }
    musicBox.selectSong(key);
    if (!musicBox.isPlaying) {
      musicBox.play();
    }
  });
}

for (const btn of paletteBtns) {
  btn.addEventListener('click', () => {
    const palette = btn.dataset.palette;
    for (const b of paletteBtns) {
      b.classList.toggle('is-active', b === btn);
    }
    document.body.dataset.palette = palette;
    treeScene.setPalette(palette);
  });
}

let motionPaused = false;
motionToggleBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  treeScene.setMotionPaused(motionPaused);
  motionToggleBtn.textContent = motionPaused ? 'Tiếp tục xoay' : 'Tạm dừng xoay';
});

reducedMotionQuery.addEventListener('change', (e) => {
  treeScene.setReducedMotion(e.matches);
});

let hudHidden = false;
hudToggleBtn.addEventListener('click', () => {
  hudHidden = !hudHidden;
  document.body.classList.toggle('hud-hidden', hudHidden);
  hudToggleBtn.textContent = hudHidden ? 'Hiện giao diện' : 'Ẩn giao diện';
});

// Handy keyboard shortcuts: Space to toggle music, 1-4 to switch melodies, H to toggle HUD
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    musicBox.toggle();
  } else if (e.key >= '1' && e.key <= '4') {
    const idx = Number(e.key) - 1;
    if (songPills[idx]) songPills[idx].click();
  } else if (e.key === 'h' || e.key === 'H') {
    hudToggleBtn.click();
  }
});

// Live Christmas Eve / Christmas Day countdown badge
function updateChristmasCountdown() {
  const now = new Date();
  const year = now.getFullYear();
  const xmasStart = new Date(year, 11, 25, 0, 0, 0);
  const xmasEnd = new Date(year, 11, 26, 0, 0, 0);

  if (now >= xmasStart && now < xmasEnd) {
    countdownEl.textContent = 'Giáng Sinh An Lành • Merry Christmas!';
    return;
  }

  const target = now < xmasStart ? xmasStart : new Date(year + 1, 11, 25, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((target - now) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (days === 0) {
    countdownEl.textContent = `Đếm ngược Noel: ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  } else {
    countdownEl.textContent = `Còn ${days} ngày ${pad(hours)}:${pad(mins)}:${pad(secs)} tới Noel`;
  }
}

updateChristmasCountdown();
setInterval(updateChristmasCountdown, 1000);

// Smooth UI visualizer loop driven by CSS custom properties
function updateHudVisualizer() {
  const levels = musicBox.getVisualizerLevels(visualizerBars.length);
  for (let i = 0; i < visualizerBars.length; i++) {
    visualizerBars[i].style.setProperty('--bar-level', levels[i].toFixed(3));
  }

  dockGlow *= 0.9;
  dockEl.style.setProperty('--beat-glow', dockGlow.toFixed(3));
  requestAnimationFrame(updateHudVisualizer);
}

requestAnimationFrame(updateHudVisualizer);
