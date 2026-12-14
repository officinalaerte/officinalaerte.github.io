// Officina Laerte - voce che chiama i numeri, estrazione automatica e schermo intero (TV) per l'estrattore della tombola.
// Funziona su ogni pagina che ha .estrattore, #estrai, #estratto e la SMORFIA. Nessun dato esce dal browser.
'use strict';
(function () {
  const $ = id => document.getElementById(id);
  const sez = document.querySelector('.estrattore'), estrai = $('estrai'), palla = $('estratto');
  if (!sez || !estrai || !palla) return;
  const parla = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  const tv = document.createElement('div'); tv.className = 'tv';
  sez.parentNode.insertBefore(tv, sez);
  const bar = document.createElement('div'); bar.className = 'toolbar tv-bar';
  bar.innerHTML = (parla ? '<label><input type="checkbox" id="voce"> Leggi i numeri ad alta voce</label>' : '')
    + '<label for="ogni">Un numero ogni</label><select id="ogni"><option value="5">5 secondi</option><option value="8" selected>8 secondi</option><option value="12">12 secondi</option><option value="20">20 secondi</option></select>'
    + '<button type="button" class="btn alt" id="auto" aria-pressed="false">Estrazione automatica</button>'
    + '<button type="button" class="btn alt" id="pieno">Schermo intero (TV)</button>';
  tv.appendChild(bar); tv.appendChild(sez);

  // ---------------------------------------------------------------- voce
  let voceIt = null;
  const cercaVoce = () => { voceIt = speechSynthesis.getVoices().find(v => /^it/i.test(v.lang)) || null; };
  if (parla) { cercaVoce(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', cercaVoce); }
  const di = t => {
    if (!parla || !$('voce').checked) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = .9; if (voceIt) u.voice = voceIt;
    speechSynthesis.speak(u);
  };
  let ultimo = palla.textContent;
  new MutationObserver(() => {
    const t = palla.textContent; if (t === ultimo) return; ultimo = t;
    const n = +t; if (n >= 1 && n <= 90) di(`${n}. ${SMORFIA[n - 1][1]}.`);
  }).observe(palla, { childList: true, characterData: true, subtree: true });
  if (parla) $('voce').addEventListener('change', e => { if (e.target.checked) di('Si comincia. Preparate le cartelle.'); else speechSynthesis.cancel(); });

  // ---------------------------------------------------------------- estrazione automatica
  const auto = $('auto'); let timer = 0, blocco = null;
  const ferma = () => {
    clearInterval(timer); timer = 0; auto.textContent = 'Estrazione automatica'; auto.setAttribute('aria-pressed', 'false');
    if (blocco) { blocco.release().catch(() => {}); blocco = null; }
  };
  const passo = () => { if (estrai.disabled) { ferma(); return; } estrai.click(); };
  const parti = () => {
    timer = setInterval(passo, +$('ogni').value * 1000); auto.textContent = 'Pausa'; auto.setAttribute('aria-pressed', 'true'); passo();
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(b => { if (timer) blocco = b; else b.release(); }).catch(() => {});
  };
  auto.addEventListener('click', () => (timer ? ferma() : parti()));
  $('ogni').addEventListener('change', () => { if (timer) { clearInterval(timer); timer = setInterval(passo, +$('ogni').value * 1000); } });
  if ($('ricomincia')) $('ricomincia').addEventListener('click', ferma);

  // ---------------------------------------------------------------- schermo intero
  const pieno = $('pieno'), entra = tv.requestFullscreen || tv.webkitRequestFullscreen;
  if (!entra) pieno.hidden = true;
  else {
    pieno.addEventListener('click', () => {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const p = entra.call(tv); if (p && p.catch) p.catch(() => {}); }
    });
    const agg = () => { pieno.textContent = (document.fullscreenElement || document.webkitFullscreenElement) ? 'Esci da schermo intero' : 'Schermo intero (TV)'; };
    document.addEventListener('fullscreenchange', agg); document.addEventListener('webkitfullscreenchange', agg);
  }
})();
