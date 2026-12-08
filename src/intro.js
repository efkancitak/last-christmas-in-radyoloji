import {xrayTree} from './xray.js';

// Zaman çizelgesi (saniye): tarama 0.7–2.3, renklenme 2.35–3.35,
// ışıklar 3.4’ten itibaren alttan yukarı, yıldız 6.55, yazı 7.35, çıkış 10.1
export const introDuration = 10800;

export function intro() {
  return `<dialog id="intro" class="xr-intro" aria-labelledby="intro-title">
    <div class="xr-lightbox" aria-hidden="true"></div>
    <div class="xr-film" aria-hidden="true">
      <div class="xr-reveal">${xrayTree('intro', {start:3.4, step:0.07})}</div>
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
    <audio src="./assets/christmas-intro.mp3" preload="auto"></audio>
    <div class="xr-intro-controls">
      <button type="button" class="xr-intro-button" data-action="play-intro-audio" hidden>Sesli izle</button>
      <button type="button" class="xr-intro-button" data-action="close-intro">Geç</button>
    </div>
  </dialog>`;
}
