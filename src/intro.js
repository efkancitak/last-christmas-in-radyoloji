import {xrayTree} from './xray.js';

// Zaman çizelgesi (saniye): tarama 0.7–2.3, renklenme 2.35–3.35,
// ışıklar alttan yukarı, yıldız 6.55, yazı 7.35, çıkış 10.1
export const introDuration = 10800;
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
    <div class="xr-intro-controls">
      <p class="xr-intro-status" data-intro-status role="status"></p>
      <button type="button" class="xr-intro-button" data-intro-start hidden>Sesli başlat</button>
      <button type="button" class="xr-intro-button" data-action="close-intro">Geç</button>
    </div>
  </dialog>`;
}

export function prepareIntroAudio(modal, startVisuals) {
  const button = modal.querySelector('[data-intro-start]');
  const status = modal.querySelector('[data-intro-status]');
  const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioEngine) {
    status.textContent = 'Bu tarayıcı açılış sesini desteklemiyor.';
    return () => {};
  }

  const context = new AudioEngine();
  const controller = new AbortController();
  let recording;
  let started = false;

  async function start() {
    if (started || controller.signal.aborted) return;
    status.textContent = '';
    try {
      recording ??= fetch('./assets/christmas-intro.mp3', {signal:controller.signal})
        .then(response => {
          if (!response.ok) throw new Error('Intro audio unavailable');
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(error => { recording = undefined; throw error; });
      const [, clip] = await Promise.all([context.resume(), recording]);
      if (started || controller.signal.aborted) return;

      const source = context.createBufferSource();
      source.buffer = clip;
      source.connect(context.destination);
      source.start(context.currentTime + firstLightAt);
      started = true;
      button.hidden = true;
      startVisuals();
    } catch {
      if (started || controller.signal.aborted) return;
      button.hidden = false;
      status.textContent = 'Açılış sesi başlatılamadı. Tekrar dene.';
    }
  }

  button.hidden = context.state === 'running';
  button.addEventListener('click', start);
  start();
  return () => {
    controller.abort();
    context.close().catch(() => {});
  };
}
