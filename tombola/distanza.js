// Officina Laerte - tombola a distanza: chi fa il banco prepara le cartelle e le manda con un link.
// Le cartelle e il nome stanno nella parte del link dopo il cancelletto (#): il browser non la invia a nessun server.
// Usa TOMBOLA (tombola.js) e SMORFIA (smorfia.js). Due pagine: a-distanza.html (banco) e cartella.html (giocatore).
'use strict';
const DIST = (() => {
  const due = n => String(n).padStart(2, '0');
  const pulisci = s => String(s).replace(/[^\p{L}\p{M}\p{N} '’&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  // una cartella = 15 numeri di due cifre, riga per riga; le colonne si ricavano dal numero
  const codifica = cards => cards.map(c => c.map(r => r.filter(x => x !== null).map(due).join('')).join('')).join('');
  function decodifica(s) {
    if (!/^\d+$/.test(s) || s.length % 30 || s.length > 180) return null;
    const out = [];
    for (let k = 0; k < s.length; k += 30) {
      const card = [];
      for (let r = 0; r < 3; r++) {
        const row = Array(9).fill(null);
        for (let i = 0; i < 5; i++) {
          const p = k + (r * 5 + i) * 2, n = +s.slice(p, p + 2);
          if (n < 1 || n > 90) return null;
          const c = n === 90 ? 8 : Math.floor(n / 10);
          if (row[c] !== null) return null;
          row[c] = n;
        }
        card.push(row);
      }
      if (new Set(card.flat().filter(x => x !== null)).size !== 15) return null;
      out.push(card);
    }
    return out;
  }
  const frammento = (nome, cards) => codifica(cards) + (nome ? '.' + encodeURIComponent(nome) : '');
  function leggi(hash) {
    const h = hash.replace(/^#/, ''), p = h.indexOf('.');
    const cards = decodifica(p < 0 ? h : h.slice(0, p)); if (!cards) return null;
    let nome = ''; try { nome = p < 0 ? '' : pulisci(decodeURIComponent(h.slice(p + 1))); } catch (e) { /* nome illeggibile: si gioca lo stesso */ }
    return { nome, cards };
  }
  // quante cartelle servono: si pescano da serie complete, così due giocatori non hanno mai la stessa cartella
  function cartelle(n) { const l = []; while (l.length < n) l.push(...TOMBOLA.serie()); return l.slice(0, n); }
  const PREMI = ['', '', 'ambo', 'terno', 'quaterna', 'cinquina'];
  // miglior risultato di una cartella con un insieme di numeri
  function stato(card, usciti) {
    const righe = card.map(r => r.filter(x => x !== null && usciti.has(x)).length), tot = righe.reduce((a, b) => a + b, 0), max = Math.max(...righe);
    return { righe, tot, max, premio: tot === 15 ? 'tombola' : PREMI[max] };
  }
  const salva = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* navigazione privata: si gioca senza salvare */ } };
  const carica = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  return { pulisci, codifica, decodifica, frammento, leggi, cartelle, stato, salva, carica };
})();

// ================================================================ pagina del banco
(function () {
  const $ = id => document.getElementById(id);
  if (!$('prepara')) return;
  const CHIAVE = 'ol-tombola-banco', BASE = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '') + 'cartella.html?utm_source=whatsapp&utm_campaign=tombola-distanza#';
  let G = { pl: [], u: [] };

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const link = p => BASE + DIST.frammento(p.n, p.c);
  const testo = p => `Ciao ${p.n}! Si gioca a tombola 🎄 Apri il link: ${p.c.length > 1 ? 'ci sono le tue cartelle' : "c'è la tua cartella"}. Quando chiamo un numero, toccalo per segnarlo. ${link(p)}`;

  function elenco() {
    const ul = $('giocatori'); ul.textContent = '';
    G.pl.forEach(p => {
      const li = el('li'); li.appendChild(el('b', '', p.n)); li.appendChild(el('span', 'small muted', p.c.length === 1 ? '1 cartella' : p.c.length + ' cartelle'));
      const wa = el('a', 'btn', 'Manda su WhatsApp'); wa.href = 'https://wa.me/?text=' + encodeURIComponent(testo(p)); wa.target = '_blank'; wa.rel = 'noopener';
      const cp = el('button', 'btn alt', 'Copia il link'); cp.type = 'button';
      cp.addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(link(p)) : Promise.reject()).then(() => { cp.textContent = 'Copiato!'; setTimeout(() => { cp.textContent = 'Copia il link'; }, 2000); }, () => prompt('Copia il link:', link(p))));
      const ap = el('a', 'small', 'Guarda'); ap.href = link(p); ap.target = '_blank'; ap.rel = 'noopener';
      li.append(wa, cp, ap); ul.appendChild(li);
    });
    $('dopo').hidden = !G.pl.length;
  }
  function vincite() {
    const us = new Set(G.u), tb = $('vincite'); tb.textContent = '';
    const l = G.pl.map(p => { const s = p.c.map(c => DIST.stato(c, us)); return { n: p.n, premio: s.some(x => x.premio === 'tombola') ? 'tombola' : s.slice().sort((a, b) => b.max - a.max)[0].premio, max: Math.max(...s.map(x => x.max)), tot: Math.max(...s.map(x => x.tot)) }; });
    l.sort((a, b) => b.tot - a.tot || b.max - a.max).forEach(x => {
      const tr = el('tr'); tr.appendChild(el('td', '', x.n)); tr.appendChild(el('td', x.premio === 'tombola' ? 'vinto' : '', x.premio ? x.premio : 'ancora niente')); tr.appendChild(el('td', '', x.tot + ' su 15')); tb.appendChild(tr);
    });
  }
  function mostra() {
    const ult = G.u[G.u.length - 1] || 0;
    $('estratto').textContent = ult || '–';
    const sig = $('significato'); sig.textContent = '';
    if (ult) { const [nap, it] = SMORFIA[ult - 1]; sig.appendChild(el('b', '', nap)); if (nap.toLowerCase() !== it.toLowerCase()) sig.appendChild(el('span', '', ' · ' + it)); } else sig.textContent = 'Premi «Estrai» per iniziare.';
    $('conta').textContent = `${G.u.length} di 90 estratti`;
    $('ultimi').textContent = G.u.length > 1 ? 'Precedenti: ' + G.u.slice(-6, -1).reverse().join(', ') : '';
    $('tab-live').innerHTML = TOMBOLA.tabellone(new Set(G.u), ult);
    $('estrai').disabled = G.u.length >= 90;
    vincite(); DIST.salva(CHIAVE, G);
  }
  $('prepara').addEventListener('click', () => {
    const nomi = $('nomi').value.split(/[\n,;]+/).map(DIST.pulisci).filter(Boolean);
    const av = $('avviso');
    if (!nomi.length) { av.textContent = 'Scrivi almeno un nome.'; $('nomi').focus(); return; }
    if (nomi.length > 40) { av.textContent = 'Al massimo 40 giocatori per partita.'; return; }
    if (G.pl.length && G.u.length && !confirm('C\'è una partita in corso: preparando cartelle nuove si ricomincia da capo. Va bene?')) return;
    const q = +$('quante').value, tutte = DIST.cartelle(nomi.length * q);
    G = { pl: nomi.map((n, i) => ({ n, c: tutte.slice(i * q, i * q + q) })), u: [] };
    av.textContent = `Pronte ${tutte.length} cartelle diverse per ${nomi.length} ${nomi.length === 1 ? 'giocatore' : 'giocatori'}.`;
    elenco(); mostra(); $('dopo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('estrai').addEventListener('click', () => {
    const rest = []; for (let n = 1; n <= 90; n++) if (!G.u.includes(n)) rest.push(n);
    if (!rest.length) return;
    G.u.push(rest[Math.floor(TOMBOLA.rnd() * rest.length)]); mostra();
  });
  $('ricomincia').addEventListener('click', () => { if (!G.u.length || confirm('Ricominciare le estrazioni? Le cartelle restano le stesse.')) { G.u = []; mostra(); } });

  const prec = DIST.carica(CHIAVE);
  if (prec && Array.isArray(prec.pl) && Array.isArray(prec.u) && prec.pl.length) {
    G = prec; $('nomi').value = G.pl.map(p => p.n).join('\n'); $('quante').value = String(G.pl[0].c.length);
    $('avviso').textContent = 'Abbiamo ripreso la partita che avevi lasciato in questo browser.';
  }
  elenco(); mostra();
})();

// ================================================================ pagina del giocatore
(function () {
  const box = document.getElementById('mie'); if (!box) return;
  const $ = id => document.getElementById(id);
  const arrivo = DIST.leggi(location.hash), rotto = !arrivo && location.hash.length > 1;
  const P = arrivo || { nome: '', cards: DIST.cartelle(1) };
  // nessuna cartella nel link: se ne regala una a caso, e il link la ricorda
  if (!arrivo) history.replaceState(null, '', location.pathname + location.search + '#' + DIST.codifica(P.cards));
  const chiave = 'ol-cartella-' + DIST.codifica(P.cards);
  const segnati = new Set((DIST.carica(chiave) || []).filter(n => Number.isInteger(n)));
  $('chi').textContent = arrivo ? (P.nome ? `${P.cards.length > 1 ? 'Le cartelle' : 'La cartella'} di ${P.nome}` : 'La tua cartella') : 'Una cartella a sorpresa';
  $('come').textContent = arrivo ? 'Tocca i numeri quando vengono chiamati. Se sbagli, toccali di nuovo.' : (rotto ? 'Il link che hai aperto non era completo. ' : '') + 'Questa l\'abbiamo pescata noi: usala per giocare dal telefono. Per ricevere quella della tua partita, apri il link che ti ha mandato chi fa il banco.';

  const grida = (premio) => {
    const t = `${premio.toUpperCase()}! 🎉${P.nome ? ' ' + P.nome : ''}`;
    $('grida').hidden = !premio; if (premio) { $('grida').textContent = `Grida «${premio}!» su WhatsApp`; $('grida').href = 'https://wa.me/?text=' + encodeURIComponent(t); }
  };
  function stato() {
    const s = P.cards.map(c => DIST.stato(c, segnati));
    const top = s.some(x => x.premio === 'tombola') ? 'tombola' : s.slice().sort((a, b) => b.max - a.max)[0].premio;
    $('stato').textContent = top === 'tombola' ? 'TOMBOLA! Dillo subito a tutti!' : top ? `Hai fatto ${top}!` : segnati.size ? `${segnati.size} ${segnati.size === 1 ? 'numero segnato' : 'numeri segnati'}` : 'Nessun numero segnato, per ora.';
    $('stato').className = top ? 'vinto' : '';
    grida(top || '');
  }
  P.cards.forEach((card, k) => {
    const t = document.createElement('table'); t.className = 'cartella gioca';
    const cap = t.createCaption(); cap.textContent = P.cards.length > 1 ? `Cartella ${k + 1}` : 'Cartella';
    const tb = t.createTBody();
    card.forEach(row => {
      const tr = tb.insertRow();
      row.forEach(n => {
        const td = tr.insertCell(); if (n === null) { td.className = 'v'; return; }
        const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(segnati.has(n)));
        b.addEventListener('click', () => { segnati.has(n) ? segnati.delete(n) : segnati.add(n); b.setAttribute('aria-pressed', String(segnati.has(n))); DIST.salva(chiave, [...segnati]); stato(); });
        td.appendChild(b);
      });
    });
    box.appendChild(t);
  });
  $('pulisci').addEventListener('click', () => {
    if (segnati.size && !confirm('Togliere tutti i segni e cominciare un\'altra partita?')) return;
    segnati.clear(); DIST.salva(chiave, []); box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); stato();
  });
  window.addEventListener('hashchange', () => location.reload());
  stato();
})();
