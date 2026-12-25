// Holt Lebensmittel, alkoholfreie Getränke und Bier von edeka24.de: node edeka.js <Zieldatei> [höchstens so viele Kategorien]
// Hält sich an die robots.txt: nur freigegebene Seiten, eine nach der anderen, 5 Sekunden Pause, keine Sitzungs-Adressen.
const fs = require('fs');
const BASIS = 'https://www.edeka24.de', PAUSE = 5000, warte = ms => new Promise(r => setTimeout(r, ms));
const ZEICHEN = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é' };
// Der Shop verschlüsselt manche Namen doppelt (&amp;amp;), darum zweimal auflösen.
const zeichen = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => ZEICHEN[n] ?? m);
const text = s => zeichen(zeichen(s.replace(/<[^>]+>/g, ' '))).replace(/\s+/g, ' ').trim();
const cent = s => { const m = s?.match(/(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})/); return m ? +m[1].replace(/\./g, '') * 100 + +m[2] : null; };

function kategorien(html) {
  const m = new Map();
  for (const [, pfad, name] of html.matchAll(/href="https:\/\/(?:www\.)?edeka24\.de(\/(?:Lebensmittel\/[^\/"?]+|Getraenke-2\/Alkoholfreie-Getraenke)\/[^\/"?]+\/)(?:\?[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g)) if (text(name) && !m.has(pfad)) m.set(pfad, text(name));
  if (html.includes('edeka24.de/Getraenke-2/Bier/')) m.set('/Getraenke-2/Bier/', 'Bier');
  // Snacks und Getränke zuerst, damit sie in der Auswahl oben stehen.
  const rang = p => p.startsWith('/Getraenke') ? 0 : p.includes('/Suess-Salzig/') ? 1 : 2;
  return [...m].map(([pfad, name]) => ({ pfad, name })).sort((a, b) => rang(a.pfad) - rang(b.pfad));
}
function produkte(html) {
  return html.split(/<div class="product-item"/).slice(1).map(t => {
    const preis = t.match(/<div class="price[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? '', notiz = text(t.match(/<p class="price-note">([\s\S]*?)<\/p>/)?.[1] ?? '');
    const bild = t.match(/<img src="(https:\/\/olivia3-images\.maexware-kundencloud\.de\/[^"]+)"/)?.[1];
    return { id: t.match(/id="productList_(\w+)"/)?.[1], name: text(t.match(/<h2>([\s\S]*?)<\/h2>/)?.[1] ?? ''), cent: cent(text(preis)), alt: cent(t.match(/class="oldPrice[^"]*">([\s\S]*?)<\/span>/)?.[1]) || 0, pfand: cent(notiz.match(/([\d.,]+)\s*€\s*Pfand/)?.[1]) || 0, grund: notiz.match(/^[\d.,]+ €\/\s*[\w ]+?(?= zzgl|$)/)?.[0] ?? '', bild: bild ?? '' };
  });
}
async function lade(pfad) {
  for (let i = 0; ; i++) {
    await warte(i ? 60000 : PAUSE);
    try { const a = await fetch(BASIS + pfad, { headers: { 'user-agent': 'Snackrunde' }, signal: AbortSignal.timeout(30000) }); if (a.ok) return await a.text(); throw new Error(pfad + ' ' + a.status); } catch (f) { if (i >= 2) throw f; }
  }
}
async function hole(ziel, hoechstens = Infinity) {
  const kat = kategorien(await lade('/')).slice(0, hoechstens), alle = new Map(); let kaputt = 0;
  if (!kat.length) throw new Error('Keine Kategorien gefunden, der Shop hat sich wohl geändert.');
  for (const [i, k] of kat.entries()) {
    const gesehen = new Set();
    for (let s = 0; s < 40; s++) {
      const l = produkte(await lade(k.pfad + (s ? '?pgNr=' + s : ''))), neu = l.filter(p => p.id && !gesehen.has(p.id));
      kaputt += l.filter(p => !p.id || !p.name || !p.cent).length;
      neu.forEach(p => { gesehen.add(p.id); if (p.name && p.cent && !/\bMHD\b/.test(p.name) && !alle.has(p.id)) alle.set(p.id, { ...p, art: k.name }); });
      if (l.length < 30 || !neu.length) break;
    }
    console.log(`${i + 1}/${kat.length} ${k.name}: ${gesehen.size}`);
  }
  if (alle.size < 20 || kaputt > alle.size * 0.02) throw new Error(`Unplausibel: ${alle.size} Produkte, ${kaputt} unlesbar. Der alte Stand bleibt.`);
  fs.writeFileSync(ziel + '.neu', JSON.stringify({ stand: new Date().toISOString(), arten: [...new Set([...alle.values()].map(p => p.art))], produkte: [...alle.values()] })); fs.renameSync(ziel + '.neu', ziel);
  console.log(`FERTIG ${alle.size} Produkte, ${kaputt} unlesbar`);
}
module.exports = { text, kategorien, produkte, cent, lade };
if (require.main === module) hole(process.argv[2], +process.argv[3] || undefined).catch(f => { console.error(f.message); process.exit(1); });
