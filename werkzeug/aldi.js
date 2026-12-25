// Holt die Angebote von Aldi Nord (diese und nächste Woche): node aldi.js <Zieldatei>. Es sind nur zwei Seiten.
const fs = require('fs');
const ESSEN = /Obst|Gemüse|Fleisch|Fisch|Gebäck|Back|Brot|Käse|Wochen|Kühl|Haltbar|Snack|Süß|Getränke|Gourmet|Feinkost|Lebensmittel|Kaffee|Grill|^Eis\b/i;
const ALKOHOL = /sekt\b|(?<!sch)wein(?!essig|sauer|trauben|berg)|secco|champagner|\bvin\b|vino|primitivo|lugana|aperitivo|aperol|liqueur|likör|ouzo|vermouth|whisk|vodka|wodka|\bgin\b|\brum\b|pils|\bbier|bier\b|\bbeer\b|alkoholisch|spritz\b|cocktail|radler|merlot|riesling|sauvignon|bacardi|korn\b|cognac|weinbrand|tequila|jägermeister|crémant|cava\b/i;
const FREI = /(^|\s)0,0(?!\d)|alkoholfrei/i;
const text = s => (s ?? '').replace(/<sup>[\s\S]*?<\/sup>/g, '').replace(/<[^>]*>/g, '').replace(/&#x([0-9a-f]+);|&#(\d+);/gi, (_, h, d) => String.fromCodePoint(h ? parseInt(h, 16) : +d)).replace(/&quot;/g, '"').replace(/&(nbsp|shy);/g, (_, n) => n === 'shy' ? '' : ' ').replace(/&amp;/g, '&').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
const tagText = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// "21-12" ohne Jahr: gemeint ist das Datum, das am nächsten an heute liegt. Angebote gelten bis Samstag derselben Woche.
function zeitraum(tt, mm, jetzt) {
  const von = [-1, 0, 1].map(j => new Date(jetzt.getFullYear() + j, mm - 1, tt)).sort((a, b) => Math.abs(a - jetzt) - Math.abs(b - jetzt))[0];
  const bis = new Date(von); bis.setDate(von.getDate() + (6 - von.getDay())); return [tagText(von), tagText(bis)];
}
function produkte(html, jetzt = new Date(), raus) {
  const m = new Map();
  for (const g of html.split(/(?=hash="Ab-)/).slice(1)) {
    const d = g.match(/^hash="Ab-\w\w--(\d\d?)-(\d\d?)-/), art = text(g.match(/product-tile-grid-headline"[^>]*>([\s\S]*?)<\/h2>/)?.[1]).replace(/^Frische-Aktion: /, ''); if (!d || !ESSEN.test(art)) continue;
    const [von, bis] = zeitraum(+d[1], +d[2], jetzt);
    for (const k of g.split('<div class="product-tile"').slice(1).map(x => x.split('</a>')[0])) {
      const feld = n => text(k.match(new RegExp(`data-testid="${n}"[^>]*>([\\s\\S]*?)</(?:p|h2|div)>`))?.[1]), wert = n => k.match(new RegExp(`data-testid="${n}"[^>]*>(?:<[^>]*>|[^<\\d])*(\\d+[.,]\\d\\d)`))?.[1], cent = t => t ? Math.round(parseFloat(t.replace(',', '.')) * 100) : 0;
      const marke = feld('brand-name'), kurz = feld('product-name'), name = [marke.replace(/\p{L}{3,}|\b(?:DR|ST)(?=\.)/gu, w => w[0] + w.slice(1).toLowerCase()).replace(/(['’`])S\b/g, '$1s').replace(/ OF /g, ' of '), kurz].filter(Boolean).join(' ');
      const preis = cent(wert('tag-current-price-amount')), alt = cent(wert('tag-cross-price-label')), nr = k.match(/href="https:\/\/www\.aldi-nord\.de\/produkt\/[^"]*?(\d+)\.html"/)?.[1], id = `aldi-${nr}-${von}`;
      if (!kurz || !nr || !preis || m.has(id) || /Nicht verfügbar/.test(feld('image-section-flag') + k.match(/flag-on-image-flag[\s\S]{0,120}/)?.[0])) continue;
      if ((/^Alkoholische/i.test(art) || ALKOHOL.test(name) || /Ab 18 Jahren/.test(k)) && !FREI.test(name)) { raus?.push(`${art}: ${name}`); continue; }
      const menge = text(k.match(/tag-sales-unit"[^>]*>([\s\S]*?)<\/span>/)?.[1]).replace(/^kg-Preis$/, 'Preis pro kg').replace(/^(z\. B\. .*) = (\d+)\.(\d\d)$/, 'Preis pro kg, $1 = $2,$3 €'), basis = text(k.match(/tag-base-price"[^>]*>([\s\S]*?)<\/span>/)?.[1]).replace(/\s*\([^)]*\)/g, '').replace(/(\d)\.(\d)/g, '$1,$2');
      const bild = k.match(/"contentUrl":"([^"]+)"/)?.[1] ?? '';
      m.set(id, { id, name, cent: preis, alt: alt > preis ? alt : 0, pfand: cent(wert('tag-deposit-product')), grund: [menge, basis && !menge.startsWith('Preis pro kg') && `(${basis} €)`].filter(Boolean).join(' '), bild: /^https:\/\/s7g10\.scene7\.com\//.test(bild) ? bild + '?wid=360&fmt=webp-alpha' : /^https:\/\/prd\.an-pcm\.com\//.test(bild) ? bild + '?quality=85&format=webply&width=360&height=360&fit=bounds' : '', art, von, bis });
    }
  }
  return [...m.values()];
}
async function hole(ziel) {
  const alle = new Map();
  for (const s of ['angebote', 'angebote-vorschau']) {
    if (alle.size) await new Promise(r => setTimeout(r, 5000));
    const a = await fetch(`https://www.aldi-nord.de/${s}.html`, { headers: { 'user-agent': 'Snackrunde' }, signal: AbortSignal.timeout(30000) }); if (!a.ok) throw new Error('Aldi ' + a.status);
    const l = produkte(await a.text()); if (l.length < 20) throw new Error(`Unplausibel: ${l.length} Produkte auf ${s}. Der alte Stand bleibt.`);
    for (const p of l) alle.set(p.id, p);
  }
  const l = [...alle.values()]; fs.writeFileSync(ziel + '.neu', JSON.stringify({ stand: new Date().toISOString(), arten: [...new Set(l.map(p => p.art))], produkte: l })); fs.renameSync(ziel + '.neu', ziel); console.log(`FERTIG ${l.length} Angebote`);
}
module.exports = { produkte };
if (require.main === module) hole(process.argv[2]).catch(f => { console.error(f.message); process.exit(1); });
