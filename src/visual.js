import {esc} from './view.js';

const WINDOWS = {
  lung: {title:'Akciğer', center:-600, width:1500},
  tissue: {title:'Yumuşak doku', center:40, width:350},
  bone: {title:'Kemik', center:400, width:1800},
};
const targets = [
  {name:'Hava',value:-1000}, {name:'Yağ',value:-100}, {name:'Su',value:0}, {name:'Kemik örneği',value:700},
];

function grayscale(value, {center,width}) {
  return Math.round(Math.max(0,Math.min(1,(value-center)/width+.5))*255);
}

function renderWindow(name) {
  const selected = WINDOWS[name];
  return `<div class="phantom" aria-label="Şematik BT fantomu">
    ${targets.map(({name:label,value})=>{
      const tone=grayscale(value,selected);
      return `<div class="phantom-item"><div class="phantom-sample" style="--sample:${tone}" aria-hidden="true"></div><span>${esc(label)}<strong>${value} HU</strong></span></div>`;
    }).join('')}
    </div><p class="window-note">Merkez ${selected.center} HU · Genişlik ${selected.width} HU. Ölçülen değerler her pencerede aynı.</p>`;
}

export function windowExercise(id) {
  if (id!=='bt-hu') return '';
  return `<section class="panel tool-panel window-exercise" aria-labelledby="window-title">
    <h3 id="window-title">BT penceresini değiştir</h3>
    <p>Hangi pencerede yağ ile su daha kolay ayrılır? Tahmin ettikten sonra pencereler arasında geç.</p>
    <fieldset><legend class="sr-only">Gösterim penceresi</legend>${Object.entries(WINDOWS).map(([id,{title}])=>`<label><input type="radio" name="window" value="${id}" data-window ${id==='lung' ? 'checked' : ''}><span>${title}</span></label>`).join('')}</fieldset>
    <div id="window-output" aria-live="polite">${renderWindow('lung')}</div>
    <details><summary>Yorumunu kontrol et</summary><p>Bu örnekte yumuşak doku penceresinin dar aralığı, yağ ve suya daha farklı iki gri ton verir. Renk farkının değişmesi ölçümün değiştiği anlamına gelmez.</p></details>
  </section>`;
}

export function changeWindow(name) {
  if (Object.hasOwn(WINDOWS,name)) document.querySelector('#window-output').innerHTML=renderWindow(name);
}
