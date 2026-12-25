const KEY = 'snackrunde-korb';
const z = { wer: crypto.randomUUID(), name: '', posten: [], eigene: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') };
// Läden mit Datei haben geladene Preise. Bei den anderen trägt man Produkte selbst ein, die App merkt sie sich.
const LAEDEN = [
  { id: 'Edeka', datei: 'edeka.json', quelle: 'Edeka24' }, { id: 'Penny', datei: 'penny.json', quelle: 'Penny-Angebote' }, { id: 'Aldi', datei: 'aldi.json', quelle: 'Angebote von Aldi Nord' },
  { id: 'Rewe', web: 'https://www.rewe.de/shop/' }, { id: 'dm', web: 'https://www.dm.de/ernaehrung' }, { id: 'Uber Eats', web: 'https://www.ubereats.com/de' }, { id: 'Andere' }];
const LEER = { produkte: [], arten: [] }, kataloge = {};
const heute = () => new Date().toLocaleDateString('sv'), tag = d => +d.slice(8) + '.' + +d.slice(5, 7) + '.';
let laden = LAEDEN[0], kat = LEER, tab = 'shop', nur = '', sichtbar = 60;
const mengeAus = v => Math.max(1, Math.min(99, Math.floor(+v) || 1));
const mengenfeld = n => `<span class="menge"><button data-tu="minus" aria-label="${n > 1 ? 'Eins weniger' : 'Entfernen'}">−</button><input type="number" min="1" max="99" value="${n}" aria-label="Menge"><button data-tu="plus" aria-label="Eins mehr">+</button></span>`;
const bild = p => p.bild ? `<img class="bild" src="${esc(p.bild)}" alt="" loading="lazy">` : `<div class="bild ersatz">${esc(p.name[0])}</div>`;
const pfand = p => p.pfand ? `zzgl. ${euro(p.pfand)} Pfand` : '';
const angebot = p => p.von > heute() ? `<span class="marker">Ab ${tag(p.von)}</span>` : p.app ? '<span class="marker">Nur mit Penny-App</span>' : p.alt > p.cent ? `<span class="marker">${Math.round(100 - 100 * p.cent / p.alt)} % günstiger</span>` : '';

function kachel(p) {
  const da = z.posten.find(x => x.id === p.id);
  return `<article class="produkt" data-id="${esc(p.id)}">${angebot(p)}${bild(p)}<h3>${esc(p.name)}</h3><div class="klein">${[p.grund, pfand(p), p.app && p.von > heute() && 'nur mit Penny-App', p.bis && `gilt bis ${tag(p.bis)}`].filter(Boolean).map(esc).join(', ') || '&nbsp;'}</div>
    <div class="geld"><span class="preis">${euro(p.cent)}</span>${p.alt > p.cent ? `<span class="klein alt">${euro(p.alt)}</span>` : ''}</div>
    ${da ? mengenfeld(da.menge) : `<button class="voll" data-tu="plus" aria-label="${esc(p.name)} hinzufügen">Hinzufügen</button>`}${p.eigen ? '<button class="link" data-tu="aendern">Ändern</button>' : ''}</article>`;
}
const zuLaden = p => LAEDEN.find(l => l.id === p.ort) || LAEDEN.at(-1);
const gueltig = p => !p.bis || p.bis >= heute();
const alleProdukte = () => [...z.eigene.filter(p => zuLaden(p) === laden).map(p => ({ art: '', ...p })), ...kat.produkte.filter(gueltig)];
const finde = id => alleProdukte().find(p => p.id === id) || z.posten.find(p => p.id === id);
function zeichneShop() {
  const worte = $('#suche').value.toLowerCase().split(/\s+/).filter(Boolean), a = $('#art').value, s = $('#sortierung').value;
  $('#laeden').innerHTML = LAEDEN.map(l => { const n = z.posten.filter(p => zuLaden(p) === l).reduce((a, p) => a + p.menge, 0); return `<button data-laden="${l.id}" aria-pressed="${l === laden}">${l.id}${n ? ` <b>${n}</b>` : ''}</button>`; }).join('');
  $('#stand').textContent = kat.stand ? `${laden.quelle}, Stand ${new Date(kat.stand).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}` : laden.datei ? 'Preise nicht erreichbar' : '';
  $('#ohne').hidden = !!laden.datei; $('#suche').hidden = $('#filter').hidden = !laden.datei;
  if (!laden.datei) $('#ohne').innerHTML = `<p>${laden.id === 'Andere' ? 'Trag hier Produkte aus jedem anderen Laden ein.' : `${laden.id} gibt seine Preise nicht frei. Schau dort nach und trag das Produkt hier ein.`} Die App merkt es sich fürs nächste Mal.</p>
    <div class="tun"><button class="voll" data-tu="eigenes">+ Produkt eintragen</button>${laden.web ? `<a class="link" target="_blank" rel="noopener noreferrer" href="${laden.web}">${laden.id} öffnen</a>` : ''}</div>`;
  $('.wahl').hidden = !kat.produkte.some(p => p.alt > p.cent);
  const l = alleProdukte().filter(p => (!nur || p.alt > p.cent) && (!a || p.art === a) && worte.every(w => (p.name + ' ' + p.art).toLowerCase().includes(w)));
  if (s === 'auf') l.sort((x, y) => x.cent - y.cent);
  if (s === 'ab') l.sort((x, y) => y.cent - x.cent);
  if (s === 'name') l.sort((x, y) => x.name.localeCompare(y.name, 'de'));
  $('#treffer').textContent = `${l.length.toLocaleString('de-DE')} Produkte`; $('#mehr').hidden = l.length <= sichtbar;
  document.querySelectorAll('[data-nur]').forEach(b => b.setAttribute('aria-pressed', b.dataset.nur === nur));
  $('#gitter').innerHTML = l.slice(0, sichtbar).map(kachel).join('') || (laden.datei ? '<p class="leer">Nichts gefunden. Unter „Meine Liste“ kannst du alles auch selbst eintragen.</p>' : '');
}
function zeichneListe() {
  const ware = z.posten.reduce((a, p) => a + p.cent * p.menge, 0), alles = summe(z.posten), n = z.posten.reduce((a, p) => a + p.menge, 0), leer = n ? '' : 'disabled';
  $('#posten').innerHTML = nachLaden(z.posten).map(([o, ps]) => `<div class="laden"><h2>${esc(o)}</h2><span>${euro(summe(ps))}</span></div>` + ps.map(p => `<div class="zeile" data-id="${esc(p.id)}">${bild(p)}<div><h3>${esc(p.name)}</h3>
      <div class="klein">${esc(p.eigen ? 'Selbst eingetragen' : p.grund)}</div>${!gueltig(p) ? '<div class="weg">Angebot abgelaufen</div>' : p.weg ? '<div class="weg">Nicht mehr im Angebot, letzter bekannter Preis</div>' : p.von > heute() ? `<div class="weg">Preis gilt erst ab ${tag(p.von)}</div>` : ''}${p.app ? '<div class="klein">Preis nur mit Penny-App</div>' : ''}
      <div class="tun">${mengenfeld(p.menge)}<button class="link" data-tu="weg">Löschen</button>${p.eigen ? '<button class="link" data-tu="aendern">Ändern</button>' : ''}</div></div>
      <div class="rechts"><div class="preis">${euro(p.cent * p.menge)}</div><div class="klein">${euro(p.cent)} pro Stück</div>${p.pfand ? `<div class="klein">zzgl. ${euro(p.pfand * p.menge)} Pfand</div>` : ''}</div></div>`).join('')).join('')
    || '<div class="leer">Deine Liste ist leer.<br><button class="voll" data-tab="shop">Produkte aussuchen</button></div>';
  $('#kasse').innerHTML = `<h2>So viel Geld brauchst du</h2><div class="reihe"><span>Artikel (${n})</span><span>${euro(ware)}</span></div><div class="reihe"><span>Pfand</span><span>${euro(alles - ware)}</span></div>
    <div class="reihe gesamt"><span>Gesamt</span><span id="summe">${euro(alles)}</span></div><div class="klein">Im Markt können Preise abweichen. Nimm lieber etwas mehr mit.${z.posten.some(p => p.ort === 'Penny' && !p.eigen) ? ' Penny nennt kein Pfand, bei Flaschen und Dosen kommt es noch dazu.' : ''}</div>
    <button class="voll" id="schicken" ${leer}>Liste schicken</button><button class="rand" id="kopieren" ${leer}>Liste kopieren</button>
    ${n ? '<button class="link" id="leeren">Liste leeren</button>' : ''}<button class="link" id="name">${z.name ? `Name: ${esc(z.name)}` : 'Namen eintragen'}</button>`;
}
function kopf() {
  localStorage.setItem(KEY, JSON.stringify(z));
  $('#zahl').textContent = z.posten.reduce((a, p) => a + p.menge, 0); $('#gesamt').textContent = euro(summe(z.posten));
  $('.leiste').hidden = tab !== 'shop' || !z.posten.length;
}
function zeichne() {
  kopf();
  document.querySelectorAll('main>section').forEach(s => { s.hidden = s.id !== tab; });
  document.querySelectorAll('nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === tab));
  tab === 'shop' ? zeichneShop() : zeichneListe();
}
function fragName(danach) {
  frage(`<h2>Wie heißt du?</h2><label>Dein Name<input name="name" maxlength="30" autocomplete="given-name" value="${esc(z.name)}"></label><p class="klein">Der Name steht über deiner Liste, wenn du sie schickst.</p>`, d => {
    const n = d.get('name').trim(); if (!n) return 'Bitte gib deinen Namen ein.';
    z.name = n; zeichne(); danach?.();
  }, 'Weiter');
}
function fragEigenes(alt) {
  const hier = tab === 'shop' ? laden.id : 'Andere', fest = alt || hier !== 'Andere', geld = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
  frage(`<h2>${alt ? 'Produkt ändern' : 'Produkt eintragen'}</h2><label>Was möchtest du?<input name="was" maxlength="80" value="${esc(alt?.name)}" placeholder="${hier === 'Uber Eats' ? 'Margherita, groß' : 'Eistee Pfirsich'}"></label>
    ${fest ? '' : `<label>Laden<input name="ort" maxlength="60" list="orte" placeholder="Lidl"></label><datalist id="orte">${LAEDEN.map(l => `<option value="${l.id}">`).join('')}</datalist>`}
    <label>Preis pro Stück in €<input name="preis" inputmode="decimal" placeholder="1,49" value="${geld(alt?.cent)}"></label><label>Pfand pro Stück in € (freiwillig)<input name="pfand" inputmode="decimal" placeholder="0,25" value="${geld(alt?.pfand)}"></label>
    ${alt ? '<label class="haken"><input type="checkbox" name="vergessen"> Produkt nicht mehr merken</label>' : '<label>Menge<input name="menge" type="number" min="1" max="99" value="1"></label>'}`, d => {
    const name = d.get('was').trim(), cent = centAus(d.get('preis')), pf = d.get('pfand').trim() ? centAus(d.get('pfand')) : 0;
    if (!name) return 'Bitte trag ein, was du möchtest.';
    if (cent == null) return 'Bitte gib einen Preis wie 1,49 ein.';
    if (pf == null) return 'Bitte gib das Pfand wie 0,25 ein.';
    if (alt) {
      for (const p of [...z.eigene, ...z.posten]) if (p.id === alt.id) Object.assign(p, { name, cent, pfand: pf });
      if (d.get('vergessen')) z.eigene = z.eigene.filter(p => p.id !== alt.id);
    } else {
      const eingabe = d.get('ort')?.trim() ?? hier, ort = LAEDEN.find(l => l.id.toLowerCase() === eingabe.toLowerCase())?.id || eingabe || 'Andere';
      const p = { id: 'eigen-' + crypto.randomUUID(), eigen: true, name, cent, pfand: pf, ort };
      z.eigene.unshift(p); z.posten.push({ ...p, menge: mengeAus(d.get('menge')) });
    }
    zeichne();
  }, alt ? 'Speichern' : 'Hinzufügen');
}
const listenText = () => [...nachLaden(z.posten).flatMap(([o, ps]) => [`${o} (${euro(summe(ps))})`, ...ps.map(p => `${p.menge} × ${p.name}: ${euro(summe([p]))}`), '']), `Gesamt: ${euro(summe(z.posten))}`].join('\n');
function schicke() {
  if (!z.name) return fragName(() => toast('Tipp jetzt nochmal auf „Liste schicken“.'));
  teile(`${z.name} hat ${z.posten.reduce((a, p) => a + p.menge, 0)} Sachen auf der Liste, zusammen ${euro(summe(z.posten))}:`, new URL('uebersicht.html', location.href.split('#')[0]) + '#korb=' + packe({ ...z, am: Date.now() }));
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('dialog')) return;
  if (b.dataset.laden) { laden = LAEDEN.find(l => l.id === b.dataset.laden); kat = kataloge[laden.id] || LEER; nur = ''; sichtbar = 60; $('#suche').value = ''; fuelleArten(); return zeichneShop(); }
  if (b.dataset.tab) { tab = b.dataset.tab; scrollTo(0, 0); return zeichne(); }
  if ('nur' in b.dataset) { nur = b.dataset.nur; sichtbar = 60; return zeichneShop(); }
  if (b.id === 'mehr') { sichtbar += 60; return zeichneShop(); }
  if (b.id === 'name') return fragName();
  if (b.dataset.tu === 'eigenes') return fragEigenes();
  if (b.id === 'schicken') return schicke();
  if (b.id === 'leeren') return frage('<h2>Liste leeren?</h2>', () => { z.posten = []; zeichne(); }, 'Leeren');
  if (b.id === 'kopieren') { try { await navigator.clipboard.writeText(listenText()); toast('Liste kopiert'); } catch { toast('Kopieren klappt in diesem Browser nicht.'); } return; }
  const k = b.closest('[data-id]'), tu = b.dataset.tu; if (!k) return;
  const id = k.dataset.id; if (tu === 'aendern') return fragEigenes(finde(id));
  const i = z.posten.findIndex(p => p.id === id), p = z.posten[i];
  if (tu === 'plus') { if (p) p.menge = mengeAus(p.menge + 1); else z.posten.push({ ...finde(id), menge: 1 }); }
  if (tu === 'minus' && --p.menge < 1 || tu === 'weg') z.posten.splice(i, 1);
  neu(k, id, tu);
});
// Im Shop nur die eine Kachel neu zeichnen, damit Bilder und Fokus ruhig bleiben.
function neu(k, id, tu) {
  if (tab === 'shop') { kopf(); k.insertAdjacentHTML('afterend', kachel(finde(id))); const n = k.nextElementSibling; k.remove(); (n.querySelector(`[data-tu=${tu}]`) || n.querySelector('[data-tu]')).focus({ preventScroll: true }); }
  else { zeichne(); [...document.querySelectorAll('.zeile')].find(x => x.dataset.id === id)?.querySelector(`[data-tu=${tu}]`)?.focus({ preventScroll: true }); }
}
document.addEventListener('change', e => { if (!e.target.closest('.menge')) return; const k = e.target.closest('[data-id]'); z.posten.find(p => p.id === k.dataset.id).menge = mengeAus(e.target.value); neu(k, k.dataset.id, 'plus'); });
$('#shop').addEventListener('input', e => { if (e.target.type !== 'number') { sichtbar = 60; zeichneShop(); } });

function fuelleArten() {
  const zahl = {}, wahl = $('#art').value; kat.produkte.filter(gueltig).forEach(p => { zahl[p.art] = (zahl[p.art] || 0) + 1; });
  $('#art').innerHTML = '<option value="">Alle Kategorien</option>' + kat.arten.filter(x => zahl[x]).map(x => `<option value="${esc(x)}">${esc(x)} (${zahl[x]})</option>`).join(''); $('#art').value = zahl[wahl] ? wahl : '';
}
async function ladeKataloge() {
  let neues = false;
  await Promise.all(LAEDEN.filter(l => l.datei).map(async l => {
    try {
      const a = await fetch(l.datei, { cache: 'no-cache' }); if (!a.ok) return; const k = await a.json(); if (k.stand <= kataloge[l.id]?.stand) return; // nie einen neueren Stand überschreiben
      k.produkte.forEach(p => { p.ort = l.id; }); kataloge[l.id] = k; neues = true;
      const nach = new Map(k.produkte.map(p => [p.id, p]));
      for (const p of z.posten) if (!p.eigen && p.ort === l.id) { const n = nach.get(p.id); if (n) Object.assign(p, n, { weg: false }); else p.weg = true; }
    } catch { /* Ohne Netz bleibt der letzte Stand. */ }
  }));
  if (!neues) return;
  kat = kataloge[laden.id] || LEER; fuelleArten();
  if (!$('#dialog').open && !document.activeElement?.matches('input[type=number]')) zeichne();
}
zeichne(); ladeKataloge();
document.addEventListener('visibilitychange', () => { if (!document.hidden) ladeKataloge(); });
