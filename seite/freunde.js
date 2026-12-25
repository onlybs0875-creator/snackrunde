const KEY = 'snackrunde-korb';
const z = { wer: crypto.randomUUID(), name: '', posten: [], eigene: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') };
// Läden mit Datei haben geladene Preise. Bei den anderen trägt man Produkte selbst ein, die App merkt sie sich.
const LAEDEN = [
  { id: 'Alle', titel: 'Alle Läden', alle: true },
  { id: 'Edeka', datei: 'edeka.json', quelle: 'Edeka24' }, { id: 'Penny', datei: 'penny.json', quelle: 'Penny-Angebote' }, { id: 'Aldi', datei: 'aldi.json', quelle: 'Angebote von Aldi Nord' },
  { id: 'Rewe', web: 'https://www.rewe.de/shop/' }, { id: 'dm', web: 'https://www.dm.de/ernaehrung' }, { id: 'Uber Eats', web: 'https://www.ubereats.com/de' }, { id: 'Andere' }];
const LEER = { produkte: [], arten: [] }, kataloge = {};
const heute = () => new Date().toLocaleDateString('sv'), tag = d => +d.slice(8) + '.' + +d.slice(5, 7) + '.';
let laden = LAEDEN[0], kat = LEER, tab = 'shop', nur = '', gruppe = '', art = '', nurOrt = '', sichtbar = 60;
const mengeAus = v => Math.max(1, Math.min(99, Math.floor(+v) || 1));
const mengenfeld = n => `<span class="menge"><button data-tu="minus" aria-label="${n > 1 ? 'Eins weniger' : 'Entfernen'}">−</button><input type="number" min="1" max="99" value="${n}" aria-label="Menge"><button data-tu="plus" aria-label="Eins mehr">+</button></span>`;
const bild = p => p.bild ? `<img class="bild" src="${esc(p.bild)}" alt="" loading="lazy">` : `<div class="bild ersatz">${esc(p.name[0])}</div>`;
const pfand = p => p.pfand ? `zzgl. ${euro(p.pfand)} Pfand` : '';
const angebot = p => p.von > heute() ? `<span class="marker">Ab ${tag(p.von)}</span>` : p.app ? '<span class="marker">Nur mit Penny-App</span>' : p.alt > p.cent ? `<span class="marker">${Math.round(100 - 100 * p.cent / p.alt)} % günstiger</span>` : '';

let billigstes = '';
function kachel(p) {
  const da = z.posten.find(x => x.id === p.id);
  return `<article class="produkt" data-id="${esc(p.id)}">${angebot(p)}${bild(p)}<h3>${esc(p.name)}</h3>${laden.alle ? `<div class="ort">${esc(p.ort)}${p.id === billigstes ? ' <b>Am billigsten</b>' : ''}</div>` : ''}<div class="klein">${[p.grund, pfand(p), p.app && p.von > heute() && 'nur mit Penny-App', p.bis && `gilt bis ${tag(p.bis)}`].filter(Boolean).map(esc).join(', ') || '&nbsp;'}</div>
    <div class="geld"><span class="preis">${euro(p.cent)}</span>${p.alt > p.cent ? `<span class="klein alt">${euro(p.alt)}</span>` : ''}</div>
    ${da ? mengenfeld(da.menge) : `<button class="voll" data-tu="plus" aria-label="${esc(p.name)} hinzufügen">Hinzufügen</button>`}${p.eigen ? '<button class="link" data-tu="aendern">Ändern</button>' : ''}</article>`;
}
const zuLaden = p => LAEDEN.find(l => l.id === p.ort && !l.alle) || LAEDEN.at(-1);
const gueltig = p => !p.bis || p.bis >= heute();
const alleProdukte = () => [...z.eigene.filter(p => laden.alle || zuLaden(p) === laden).map(p => ({ art: '', ...p })), ...kat.produkte.filter(gueltig)];
const finde = id => alleProdukte().find(p => p.id === id) || z.posten.find(p => p.id === id);
const kuerze = l => l.map(x => x === 'Alle' ? '' : x).filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' und $1');
const jetzt = p => !p.von || p.von <= heute();
// Welcher Laden hat es, und was kostet es dort mindestens? Der billigste steht oben.
function vergleiche(l) {
  const m = new Map(); for (const p of l) { const a = m.get(p.ort), besser = !a || (jetzt(p) !== jetzt(a.p) ? jetzt(p) : p.cent < a.p.cent); m.set(p.ort, { p: besser ? p : a.p, n: (a?.n || 0) + 1 }); }
  return [...m].map(([ort, x]) => ({ ort, ...x })).sort((a, b) => jetzt(b.p) - jetzt(a.p) || a.p.cent - b.p.cent);
}
const kacheln = (l, sicht) => GRUPPEN.map(([g, bild]) => [g, bild, l.reduce((n, p) => n + (wissen(p).gruppe === g), 0)]).filter(x => x[2]).map(([g, bild, n]) => `<button ${sicht}="${esc(g)}" ${sicht === 'value' ? 'name="gruppe"' : ''} aria-pressed="${g === gruppe}"><i aria-hidden="true">${bild}</i><span>${esc(g)}</span><small>${n.toLocaleString('de-DE')}</small></button>`).join('');
function zeichneShop() {
  const worte = suchworte($('#suche').value), s = $('#sortierung').value, waren = alleProdukte(), mitPreisen = LAEDEN.filter(l => kataloge[l.id]).map(l => l.id);
  $('#laeden').innerHTML = LAEDEN.map(l => { const n = l.alle ? 0 : z.posten.filter(p => zuLaden(p) === l).reduce((a, p) => a + p.menge, 0); return `<button data-laden="${l.id}" aria-pressed="${l === laden}">${l.titel || l.id}${n ? ` <b>${n}</b>` : ''}</button>`; }).join('');
  $('#stand').textContent = laden.alle ? '' : kat.stand ? `${laden.quelle}, Stand ${new Date(kat.stand).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}` : laden.datei ? 'Preise nicht erreichbar' : '';
  const suchbar = laden.alle || !!laden.datei, start = laden.alle && !worte.length && !gruppe && !nur;
  $('#ohne').hidden = suchbar; $('.suchfeld').hidden = !suchbar; $('#filter').hidden = !suchbar || start; $('#start').hidden = !start;
  $('#suche').placeholder = laden.alle ? 'Produkt in allen Läden suchen' : `Bei ${laden.id} suchen`; $('#standard').textContent = laden.alle ? 'Billigste zuerst' : worte.length ? 'Beste Treffer' : 'Nach Kategorie'; $('#sortierung [value=auf]').hidden = !!laden.alle;
  if (!suchbar) $('#ohne').innerHTML = `<p>${laden.id === 'Andere' ? 'Trag hier Produkte aus jedem anderen Laden ein.' : `${laden.id} gibt seine Preise nicht frei. Schau dort nach und trag das Produkt hier ein.`} Die App merkt es sich fürs nächste Mal.</p>
    <div class="tun"><button class="voll" data-tu="eigenes">+ Produkt eintragen</button>${laden.web ? `<a class="link" target="_blank" rel="noopener noreferrer" href="${laden.web}">${laden.id} öffnen</a>` : ''}</div>`;
  $('.wahl').hidden = !waren.some(p => p.alt > p.cent);
  const punkte = new Map(), gefunden = waren.filter(p => { if (nur && !(p.alt > p.cent)) return false; if (!worte.length) return true; const n = treffer(p, worte); punkte.set(p, n); return n; });
  const best = Math.max(0, ...punkte.values()), inGruppe = gefunden.filter(p => !gruppe || wissen(p).gruppe === gruppe), haupt = inGruppe.filter(p => !worte.length || punkte.get(p) >= Math.min(best, 3)), orte = laden.alle && worte.length ? vergleiche(haupt.length ? haupt : inGruppe) : [];
  if (nurOrt && !orte.some(o => o.ort === nurOrt)) nurOrt = '';
  const l = inGruppe.filter(p => (!nurOrt || p.ort === nurOrt) && (!art || p.art === art)), grund = p => wissen(p).basis || Infinity, stufe = p => Math.min(punkte.get(p) ?? 0, 3);
  const nach = { auf: (x, y) => x.cent - y.cent, ab: (x, y) => y.cent - x.cent, grund: (x, y) => grund(x) - grund(y) || x.cent - y.cent, name: (x, y) => x.name.localeCompare(y.name, 'de') }[s];
  if (nach) l.sort((x, y) => (s === 'grund' ? stufe(y) - stufe(x) : 0) || nach(x, y)); else if (laden.alle) l.sort((x, y) => stufe(y) - stufe(x) || jetzt(y) - jetzt(x) || x.cent - y.cent); else if (worte.length) l.sort((x, y) => punkte.get(y) - punkte.get(x));
  billigstes = orte.length && jetzt(orte[0].p) ? orte[0].p.id : '';
  $('#vergleich').hidden = !orte.length;
  $('#vergleich').innerHTML = orte.length ? `<h2>Hier gibt es das</h2>${orte.map((o, i) => `<button data-ort="${esc(o.ort)}" aria-pressed="${o.ort === nurOrt}"><span><strong>${esc(o.ort)}</strong>${i || !jetzt(o.p) ? '' : ' <b>Am billigsten</b>'}<small>${esc(o.p.name)}${jetzt(o.p) ? '' : `, gilt ab ${tag(o.p.von)}`}</small></span><span class="preis">${o.n > 1 ? '<small>ab</small> ' : ''}${euro(o.p.cent)}</span></button>`).join('')}
    ${(f => f.length ? `<p class="klein">Nicht gefunden bei ${esc(kuerze(f))}.</p>` : '')(mitPreisen.filter(x => !orte.some(o => o.ort === x)))}` : '';
  if (start) $('#start').innerHTML = `<p class="klein">Durchsucht ${esc(kuerze(mitPreisen)) || 'gleich alle Läden, Preise laden noch'}. Das Billigste steht oben.</p><h2>Oder nach Kategorie</h2><div class="gruppen">${kacheln(waren, 'data-gruppe')}</div>`;
  const zahl = {}; if (gruppe) inGruppe.forEach(p => { if (p.art) zahl[p.art] = (zahl[p.art] || 0) + 1; }); const arten = Object.keys(zahl).sort((a, b) => zahl[b] - zahl[a]);
  // Unterkategorien gibt es nur innerhalb eines Ladens, jeder benennt sie anders.
  $('#arten').hidden = laden.alle || arten.length < 2; $('#arten').innerHTML = $('#arten').hidden ? '' : `<button data-art="" aria-pressed="${!art}">Alles</button>` + arten.map(a => `<button data-art="${esc(a)}" aria-pressed="${a === art}">${esc(a)} <small>${zahl[a]}</small></button>`).join('');
  $('#kategorie').innerHTML = gruppe ? `<span>${GRUPPEN.find(g => g[0] === gruppe)[1]} ${esc(gruppe)}</span>` : '<span>Alle Kategorien</span>'; $('#kategorie').classList.toggle('an', !!gruppe);
  $('#treffer').textContent = start ? '' : `${l.length.toLocaleString('de-DE')} ${l.length === 1 ? 'Produkt' : 'Produkte'}`; $('#mehr').hidden = start || l.length <= sichtbar;
  if (worte.length && !gefunden.length && !nur) $('#filter').hidden = true;
  document.querySelectorAll('[data-nur]').forEach(b => b.setAttribute('aria-pressed', b.dataset.nur === nur));
  const gesucht = $('#suche').value.trim();
  $('#gitter').innerHTML = start ? '' : l.slice(0, sichtbar).map(kachel).join('') || (suchbar ? `<div class="leer">${gesucht ? `„${esc(gesucht)}“ gibt es gerade ${laden.alle ? `in keinem der Läden, die ich durchsuchen kann${mitPreisen.length ? ` (${esc(kuerze(mitPreisen))})` : ''}` : `nicht bei ${laden.id}`}${gruppe ? ` in ${esc(gruppe)}` : ''}. Dein Markt kann es trotzdem haben.` : 'Hier gibt es gerade nichts.'}<br>${gesucht && !laden.alle ? '<button class="voll" data-tu="ueberall">In allen Läden suchen</button> ' : ''}<button class="rand" data-tu="eigenes">Selbst eintragen</button></div>` : '');
}
// Setzt alle Filter im Shop neu.
function waehle(neu = {}) { gruppe = neu.gruppe ?? ''; art = ''; nurOrt = ''; sichtbar = 60; zeichneShop(); }
function setzeLaden(id) { laden = LAEDEN.find(l => l.id === id); setzeKat(); nur = ''; $('#sortierung').value = ''; waehle(); }
function setzeKat() { kat = laden.alle ? { arten: [], produkte: Object.values(kataloge).flatMap(k => k.produkte) } : kataloge[laden.id] || LEER; }
function fragKategorie() {
  const f = $('#dialog form'); f.innerHTML = `<h2>Kategorie wählen</h2><div class="gruppen"><button value="" name="gruppe" aria-pressed="${!gruppe}"><i aria-hidden="true">✨</i><span>Alle Kategorien</span></button>${kacheln(alleProdukte(), 'value')}</div><div class="knoepfe"><button class="rand">Schließen</button></div>`;
  f.onsubmit = e => { if (e.submitter?.name === 'gruppe') waehle({ gruppe: e.submitter.value }); }; $('#dialog').oncancel = null; $('#dialog').showModal(); f.scrollTop = 0;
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
function fragEigenes(alt, vorschlag = '') {
  const hier = tab === 'shop' && !laden.alle ? laden.id : 'Andere', fest = alt || hier !== 'Andere', geld = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
  frage(`<h2>${alt ? 'Produkt ändern' : 'Produkt eintragen'}</h2><label>Was möchtest du?<input name="was" maxlength="80" value="${esc(alt?.name ?? vorschlag)}" placeholder="${hier === 'Uber Eats' ? 'Margherita, groß' : 'Eistee Pfirsich'}"></label>
    ${fest ? '' : `<label>Laden<input name="ort" maxlength="60" list="orte" placeholder="Lidl"></label><datalist id="orte">${LAEDEN.filter(l => !l.alle).map(l => `<option value="${l.id}">`).join('')}</datalist>`}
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
      const eingabe = d.get('ort')?.trim() ?? hier, ort = LAEDEN.find(l => !l.alle && l.id.toLowerCase() === eingabe.toLowerCase())?.id || eingabe || 'Andere';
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
  if (b.dataset.laden) { $('#suche').value = ''; return setzeLaden(b.dataset.laden); }
  if (b.dataset.tu === 'ueberall') return setzeLaden('Alle');
  if (b.id === 'kategorie') return fragKategorie();
  if (b.dataset.gruppe) { waehle({ gruppe: b.dataset.gruppe }); return scrollTo(0, 0); }
  if ('art' in b.dataset) { art = b.dataset.art; sichtbar = 60; return zeichneShop(); }
  if (b.dataset.ort) { nurOrt = nurOrt === b.dataset.ort ? '' : b.dataset.ort; sichtbar = 60; return zeichneShop(); }
  if (b.dataset.tab) { tab = b.dataset.tab; scrollTo(0, 0); return zeichne(); }
  if ('nur' in b.dataset) { nur = b.dataset.nur; sichtbar = 60; return zeichneShop(); }
  if (b.id === 'mehr') { sichtbar += 60; return zeichneShop(); }
  if (b.id === 'name') return fragName();
  if (b.dataset.tu === 'eigenes') return fragEigenes(null, tab === 'shop' ? $('#suche').value.trim() : '');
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
$('#shop').addEventListener('input', e => { if (e.target.type !== 'number') { sichtbar = 60; if (e.target.id === 'suche') { nurOrt = ''; art = ''; if (!e.target.value) gruppe = ''; } zeichneShop(); } });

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
  setzeKat();
  if (!$('#dialog').open && !document.activeElement?.matches('input[type=number]')) zeichne();
}
zeichne(); ladeKataloge();
document.addEventListener('visibilitychange', () => { if (!document.hidden) ladeKataloge(); });
