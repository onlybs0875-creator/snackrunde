const KEY = 'snackrunde-uebersicht';
let koerbe = JSON.parse(localStorage.getItem(KEY) || '[]');
const uhr = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
// Gleiches Produkt aus demselben Laden zum selben Preis wird zusammengezählt.
function einkauf() {
  const m = new Map();
  for (const p of koerbe.flatMap(k => k.posten)) { const s = JSON.stringify([p.ort.toLowerCase(), p.name.toLowerCase(), p.cent, p.pfand]), x = m.get(s); if (x) x.menge += p.menge; else m.set(s, { ...p }); }
  return [...m.values()].sort((a, b) => a.ort.localeCompare(b.ort, 'de') || a.name.localeCompare(b.name, 'de'));
}
const zeile = p => `<li><span>${p.menge} × ${esc(p.name)}</span><span>${euro(summe([p]))}</span></li>`;
const bloecke = l => nachLaden(l).map(([o, ps]) => `<div class="laden"><strong>${esc(o)}</strong><span>${euro(summe(ps))}</span></div><ul>${ps.map(zeile).join('')}</ul>`).join('');
function zeichne() {
  localStorage.setItem(KEY, JSON.stringify(koerbe));
  $('#koerbe').innerHTML = koerbe.map(k => `<div class="karte ${k.bezahlt ? 'fertig' : ''}" data-wer="${esc(k.wer)}"><div class="titel"><div><h2>${esc(k.name)} hat</h2><span class="klein">Geschickt ${uhr(k.am)}</span></div><div class="preis">${euro(summe(k.posten))}</div></div>
    ${bloecke(k.posten)}<div class="tun"><button class="rand" data-tu="bezahlt" aria-pressed="${!!k.bezahlt}">${k.bezahlt ? '✓ Hat bezahlt' : 'Hat bezahlt'}</button><button class="link" data-tu="weg">Löschen</button></div></div>`).join('')
    || '<div class="leer">Noch kein Korb da. Tipp auf „Freunde einladen“ und schick den Link herum. Wenn dir jemand seinen Korb schickt, tipp den Link an, dann erscheint er hier.</div>';
  const alle = koerbe.flatMap(k => k.posten), offen = koerbe.filter(k => !k.bezahlt).reduce((a, k) => a + summe(k.posten), 0), l = einkauf();
  $('#kasse').innerHTML = `<h2>Einkaufsliste für alle</h2>${l.length ? bloecke(l) : '<div class="klein">Hier steht später alles zusammen.</div>'}
    <div class="reihe"><span>Noch nicht bezahlt</span><span>${euro(offen)}</span></div><div class="reihe gesamt"><span>Gesamt</span><span id="gesamt">${euro(summe(alle))}</span></div>
    <button class="rand" id="einfuegen">Link von Hand einfügen</button>${l.length ? '<button class="link" id="kopieren">Einkaufsliste kopieren</button><button class="link" id="leeren">Neue Runde starten</button>' : ''}`;
}
function nimm(text) {
  const k = entpacke(text); if (!k) return null;
  const i = koerbe.findIndex(x => x.wer === k.wer), alt = koerbe[i];
  if (alt && alt.am > k.am) { toast(`Von ${k.name} hast du schon einen neueren Korb.`); return k; }
  if (alt?.am === k.am) { toast(`Der Korb von ${k.name} ist schon da.`); return k; }
  if (alt) koerbe.splice(i, 1);
  koerbe.unshift(k); zeichne(); toast(alt ? `${k.name} hat den Korb geändert.` : `Korb von ${k.name} ist da.`); return k;
}
function ausAdresse() {
  if (!location.hash.startsWith('#korb=')) return;
  const h = location.hash; history.replaceState(null, '', location.pathname);
  if (!nimm(h)) toast('Der Link ist unvollständig. Lass ihn dir nochmal schicken.');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('dialog')) return;
  const wer = b.closest('[data-wer]')?.dataset.wer, k = koerbe.find(x => x.wer === wer);
  if (b.dataset.tu === 'bezahlt') { k.bezahlt = !k.bezahlt; zeichne(); }
  if (b.dataset.tu === 'weg') frage(`<h2>Korb von ${esc(k.name)} löschen?</h2>`, () => { koerbe = koerbe.filter(x => x !== k); zeichne(); }, 'Löschen');
  if (b.id === 'leeren') frage('<h2>Neue Runde starten?</h2><p>Alle Körbe werden gelöscht.</p>', () => { koerbe = []; zeichne(); }, 'Alles löschen');
  if (b.id === 'einladen') teile('Such dir Getränke, Snacks oder etwas von Uber Eats aus und schick mir deinen Korb:', new URL('./', location.href).href);
  if (b.id === 'einfuegen') frage('<h2>Link einfügen</h2><label>Link aus der Nachricht<input name="link" id="ziel" autocomplete="off"></label>', d => nimm(d.get('link')) ? '' : 'Das ist kein gültiger Korb-Link.', 'Einfügen');
  if (b.id === 'kopieren') { try { await navigator.clipboard.writeText([...nachLaden(einkauf()).flatMap(([o, ps]) => [`${o} (${euro(summe(ps))})`, ...ps.map(p => `${p.menge} × ${p.name}: ${euro(summe([p]))}`), '']), `Gesamt: ${$('#gesamt').textContent}`].join('\n')); toast('Einkaufsliste kopiert'); } catch { toast('Kopieren klappt in diesem Browser nicht.'); } }
});
addEventListener('hashchange', ausAdresse);
// Ist die Übersicht zweimal offen, gilt immer der letzte Stand.
addEventListener('storage', e => { if (e.key === KEY) { koerbe = JSON.parse(e.newValue || '[]'); zeichne(); } });
zeichne(); ausAdresse();
