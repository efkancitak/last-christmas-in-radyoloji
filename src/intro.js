import {xrayTree} from './xray.js';

// Zaman çizelgesi (saniye): tarama 0.7–2.3, renklenme 2.35–3.35,
// ışıklar alttan yukarı, yıldız 6.55, yazı 7.35, çıkış 10.1
const introDuration = 10800;
const firstLightAt = 3.4;

export function intro() {
  return `<dialog id="intro" class="xr-intro is-waiting" aria-labelledby="intro-title" style="--first-light-at:${firstLightAt}s">
    <div class="xr-lightbox" aria-hidden="true"></div>
    <div class="xr-film" aria-hidden="true">
      <div class="xr-reveal">${xrayTree('intro', {start:firstLightAt, step:0.07})}</div>
      <div class="xr-beam"></div>
      <span class="film-text film-tl">Noel ağacı<br>PA, ayakta</span>
      <span class="film-text film-tr">25.12.2026<br>Radyoloji</span>
      <span class="film-marker">R</span>
    </div>
    <canvas class="xr-snow" aria-hidden="true"></canvas>
    <div class="xr-grain" aria-hidden="true"></div>
    <div class="xr-title">
      <h1 id="intro-title" tabindex="-1" autofocus>Mutlu yıllar <span aria-hidden="true">♥ ♥</span></h1>
      <p>Last Christmas in Radyoloji</p>
    </div>
    <audio src="./assets/christmas-intro-mobile.m4a" preload="auto"></audio>
    <div class="xr-intro-controls">
      <p class="xr-intro-status" data-intro-status role="status"></p>
      <button type="button" class="xr-intro-button" data-intro-start hidden>Başla</button>
    </div>
  </dialog>`;
}

export function prepareIntroAudio(modal, startVisuals, finish) {
  const audio = modal.querySelector('audio');
  const button = modal.querySelector('[data-intro-start]');
  const status = modal.querySelector('[data-intro-status]');
  let started = false;
  let stopped = false;

  function showRetry() {
    button.hidden = false;
    status.textContent = 'Açılış sesi yüklenemedi. Tekrar dene.';
  }

  function start() {
    if (stopped || audio.ended) return;
    status.textContent = '';
    if (audio.error) audio.load();
    audio.play().catch(error => {
      if (stopped || started) return;
      if (error.name === 'NotAllowedError') button.hidden = false;
      else showRetry();
    });
  }

  audio.addEventListener('playing', () => {
    if (stopped) return;
    button.hidden = true;
    status.textContent = '';
    modal.classList.remove('is-buffering');
    if (started) return;
    started = true;
    // The recording contains a 3.4-second lead-in matching firstLightAt.
    startVisuals();
  });
  audio.addEventListener('waiting', () => {
    if (started && !stopped) modal.classList.add('is-buffering');
  });
  audio.addEventListener('pause', () => {
    if (!started || stopped || audio.ended) return;
    modal.classList.add('is-buffering');
    button.hidden = false;
  });
  audio.addEventListener('ended', () => {
    if (!stopped) finish(Math.max(0, introDuration - audio.duration * 1000));
  }, {once:true});
  audio.addEventListener('error', () => {
    if (stopped) return;
    if (started) finish(0);
    else showRetry();
  });

  button.hidden = false;
  button.addEventListener('click', start);
  start();
  return () => {
    stopped = true;
    audio.pause();
  };
}
