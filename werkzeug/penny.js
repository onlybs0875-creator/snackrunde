// Holt die Wochenangebote (diese und nächste Woche) von penny.de/angebote: node penny.js <Zieldatei>. Es ist nur eine Seite.
const fs = require('fs');
const KEIN_ESSEN = /Drogerie|Pflanzen|Haushalt|Sport|Multimedia|Feuerwerk|Party|Kochen/i;
const ALKOHOL = /sekt|wein|secco|champagner|vin de|vino|primitivo|lugana|bitter$|aperitivo|liqueur|likör|ouzo|vermouth|whisk|vodka|wodka|gin\b|\brum\b|rum$|pils|bier|beer|alkoholisch|spritz|feigling|klopfer|smirnoff|mixery|mia$|auslese|sauvignon|bacard/i;
function produkte(html) {
  const m = new Map();
  for (const [, text] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) for (const g of JSON.parse(text)['@graph'] ?? []) {
    if (g['@type'] !== 'OfferCatalog' || KEIN_ESSEN.test(g.name)) continue;
    for (const { item: p } of g.itemListElement) {
      const o = p.offers, name = p.name.replace(/\u00ad/g, '').trim(), cent = Math.round(parseFloat(o.price) * 100), frei = /(^|\s)0,0(?!\d)|alkoholfrei/i.test(name), id = 'penny-' + p.url.split('/').pop() + '-' + o.validFrom;
      if (!name || !(cent > 0) || m.has(id) || (ALKOHOL.test(name) && !frei)) continue;
      m.set(id, { id, name, cent, alt: 0, pfand: 0, grund: (p.description ?? '').replace(/(\d)\.(\d)/g, '$1,$2').replace(/(= [\d,]+)\)/, '$1 €)'), bild: /^https:\/\/cdn\.penny\.de\//.test(p.image) ? p.image.replace('imwidth=600', 'imwidth=400') : '', art: g.name, app: /App/.test(o.description ?? ''), von: o.validFrom, bis: o.validThrough });
    }
  }
  return [...m.values()];
}
async function hole(ziel) {
  const a = await fetch('https://www.penny.de/angebote', { headers: { 'user-agent': 'Snackrunde' }, signal: AbortSignal.timeout(30000) }); if (!a.ok) throw new Error('Penny ' + a.status);
  const l = produkte(await a.text()); if (l.length < 20) throw new Error(`Unplausibel: ${l.length} Produkte. Der alte Stand bleibt.`);
  fs.writeFileSync(ziel + '.neu', JSON.stringify({ stand: new Date().toISOString(), arten: [...new Set(l.map(p => p.art))], produkte: l })); fs.renameSync(ziel + '.neu', ziel); console.log(`FERTIG ${l.length} Angebote`);
}
module.exports = { produkte };
if (require.main === module) hole(process.argv[2]).catch(f => { console.error(f.message); process.exit(1); });
