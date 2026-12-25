// Ordnet Produkte aller Läden in dieselben großen Kategorien ein und sucht darin.
const GRUPPEN = [['Getränke', '🥤'], ['Bier', '🍺'], ['Süßes', '🍫'], ['Knabberzeug', '🥨'], ['Obst & Gemüse', '🍎'], ['Fleisch & Wurst', '🥩'], ['Fisch', '🐟'], ['Milch, Käse & Eier', '🧀'], ['Brot & Frühstück', '🍞'], ['Kaffee & Tee', '☕'], ['Nudeln, Reis & Fertiges', '🍝'], ['Eis & Desserts', '🍦'], ['Konserven', '🥫'], ['Soßen & Gewürze', '🧂'], ['Backzutaten', '🧁'], ['Weiteres', '🛒']];
// Diese Ladenkategorien sagen nichts über das Produkt, dort entscheidet der Name.
const UNKLAR = /angebote|kühl|haltbar|gourmet|best moments|naturgut|milprima|framstag|gebäck$|weitere$|vegan|protein|feinkost|^getränke$|snacks/i;
const NACH_ART = [
  [/^bier$/i, 'Bier'], [/kaffee|cappuccino|kakao|\btee\b|^filter$|heißgetränk/i, 'Kaffee & Tee'], [/getränk|säfte|saft$|eistee|limonade|sirup|^wasser|softdrink|energy/i, 'Getränke'],
  [/chips|knabber|nüsse & getrock/i, 'Knabberzeug'], [/bonbon|fruchtgummi|gebäck-|praline|schoko-|schokoriegel|tafelschoko|traubenzucker|süßigkeit/i, 'Süßes'], [/^(obst|gemüse)( & gemüse)?$/i, 'Obst & Gemüse'],
  [/konserven|im glas|sauerkons/i, 'Konserven'], [/dessert$/i, 'Eis & Desserts'], [/back(aromen|misch|zut)|dekoration|kuvertüre|margarine|mehl|nüsse & mehr|trockenfr|zucker/i, 'Backzutaten'],
  [/käse|milch/i, 'Milch, Käse & Eier'], [/wurst|fleisch/i, 'Fleisch & Wurst'], [/fisch/i, 'Fisch'], [/brot|kuchen|flocken|honig|konfitüre|müsli|creme|aufstrich|backwaren/i, 'Brot & Frühstück'],
  [/reis|nudeln|hülsen|knödel|samen|gerichte|suppen (zum|an)|beilagen/i, 'Nudeln, Reis & Fertiges'], [/brühe|essig|würz|öle|kräuter|salz|einlagen|soße|sauce|fix|fonds|ketchup|dressing|senf/i, 'Soßen & Gewürze']];
const NACH_NAME = [
  [/kaffee|espresso|crema\b|barissimo|cappuccino|\btee\b|teekanne|ländertee|kakao|nescafé|jacobs|lavazza|melitta|dallmayr|tassimo|senseo/i, 'Kaffee & Tee'], [/eintopf|suppe|gericht|pizza|lasagne|maultasch|tortell|nudel|spaghetti|linguine|farfalle|reis\b|ravioli|teigware|snack-pot|la mia|partybox|pickers|pommes|kroketten|knödel|gnocchi|baguette|burger|pelmeni|piccolini|snack-?box|street food|frosta|youcook|spätzle|pasta/i, 'Nudeln, Reis & Fertiges'],
  [/\beis\b|eiscreme|cremissimo|viennetta|magnum|ben & jerry|tiramisu|pudding|mousse|dessert|cornetto|pistazieneis|tartufo/i, 'Eis & Desserts'], [/fisch|lachs|garnele|hering|forelle|thunfisch|gambas|karpfen|matjes|filegro|dorade|zander|scampi|kaviar/i, 'Fisch'],
  [/ketchup|mayonnaise|senf|soße|sauce|gewürz|\bsalz|alpensalz|essig|öl\b|brühe|vegeta|maggi fix|pesto|dressing|dip\b|salatcreme|hollandaise|aioli/i, 'Soßen & Gewürze'], [/chips|flips|crack|salz(stange|etts)|saltletts|nuss(mi|ker)|nüsse|erdn|pistazien|popcorn|knusperk|pringles|snack-hits|cashew|mandel(n|kerne)|nachos|tortilla/i, 'Knabberzeug'],
  [/energy|cola|limo|saft|wasser|eistee|\bspezi\b|schorle|smoothie|fanta|sprite|volvic|drink\b|brause\b|schwipschwap|orangina|nektar|happy day|frappuccino|tonic|bittergetränk|alkoholfrei|pepsi|naturelle/i, 'Getränke'],
  [/schoko|praline|haribo|gummi|keks|cookie|bonbon|waffel|riegel|marzipan|lebkuchen|kinder |merci|toffifee|knoppers|mikado|\bmilka\b|lindt|ferrero|choceur|celebrations|m&m|konfekt|macaron|cake|kuchen|berliner|torte|stollen|spekulatius|plätzchen|glückskeks|dickmann|lachgummi|torrone|sahne-(rolle|platte)|plunder/i, 'Süßes'],
  [/käse|milch|joghurt|quark|butter(?!gem)|sahne(?!-)|mascarpone|activia|sour cream|streichzart|extrazart|feta|mozzarella|camembert|\beier\b|skyr|gouda|frischk|philadelphia|buko|bresso|albray|actimel|zwerge|babybel|milkana|finello|liebe\b|rama|streichfett|gervais|emmentaler|parmesan|ricotta|schmand|becel|kerrygold|alpro/i, 'Milch, Käse & Eier'],
  [/fleisch|wurst|würst|schinken|salami|speck|hähnchen|puten|pute\b|rind|schwein|braten|schnitzel|steak|hack|gans\b|ente\b|lamm|gulasch|rouladen|mortadella|filet|kassler|kasseler|genießerteller|raclette-platte|fondue|keule|haxe|patties|falsches filet|bacon|frikadelle|nugget|wild|gänse|enten|köttbullar|vitello/i, 'Fleisch & Wurst'],
  [/brot|brötchen|toast|haferflocken|crunchiz|müsli|honig|konfitüre|marmelade|nutella|cerealien|crunchy|fruchtaufstrich|croissant|olivenstange/i, 'Brot & Frühstück'], [/konserve|dose |im glas|apfelmus|rotkohl|grünkohl|sauerkraut|knax|erbsen|\w*mais\b|antipast|bruschetta|beanz|bohnen|\bmais\b|gurken? im|spargelspitzen/i, 'Konserven'],
  [/apfel|äpfel|birne|orange|mandarine|clementine|banane|traube|beere|kiwi|mango|avocado|tomate|gurke|paprika|salat|möhre|karotte|kartoffel|zwiebel|kohl|brokkoli|pilz|champignon|zitrone|limette|ananas|granatapfel|litschi|zucchini|kräuter|dill|petersilie|spinat|lauch|sellerie|gemüse|obst|datteln|pomelo|ingwer|knoblauch|melone/i, 'Obst & Gemüse'], [/mehl|zucker|backpulver|hefe|vanille/i, 'Backzutaten']];
const merke = new WeakMap(), kern = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`´]/g, '').replace(/ß/g, 'ss');
function wissen(p) {
  let w = merke.get(p); if (w) return w;
  const art = p.art || '', voll = p.name.normalize('NFC'), gruppe = art && !UNKLAR.test(art) && NACH_ART.find(([r]) => r.test(art))?.[1] || (/^bier$/i.test(art) ? 'Bier' : NACH_NAME.find(([r]) => r.test(voll))?.[1]) || (/getränke/i.test(art) ? 'Getränke' : /snacks/i.test(art) ? 'Süßes' : /fleisch/i.test(art) ? 'Fleisch & Wurst' : 'Weiteres');
  const name = kern(p.name), g = p.grund || ''; let m, basis = 0;
  if ((m = g.match(/([\d.]+),(\d\d) €\/\s*(?:kg|l)\b/i) || g.match(/(?:kg|l|Liter)\s*=\s*([\d.]+),(\d\d)/i))) basis = +m[1].replace('.', '') * 100 + +m[2]; else if (/(pro|je) kg\b/.test(g)) basis = p.cent;
  w = { name, worte: name.split(/[^a-z0-9%]+/), art: kern(art), artWorte: kern(art + ' ' + gruppe).split(/[^a-z0-9]+/), gruppenWorte: kern(gruppe).split(/[^a-z0-9]+/), gruppe, basis }; merke.set(p, w); return w;
}
// 3 = ganzes Wort oder Wortende im Namen (Hirtenkäse) oder genau die Kategorie, 2 = Wortanfang oder in der Kategorie, 1 = irgendwo im Wort, 0 = passt nicht. Passt auch die große Kategorie, zählt es eins mehr.
function treffer(p, suche) {
  const w = wissen(p); let s = 4;
  for (const x of suche) { let t = w.art === x || w.worte.some(y => y.endsWith(x)) ? 3 : w.worte.some(y => y.startsWith(x)) || w.artWorte.includes(x) ? 2 : w.name.includes(x) || w.artWorte.some(y => y.startsWith(x)) ? 1 : 0; if (!t) return 0; if (w.gruppenWorte.includes(x) && w.name.includes(x) || w.art === x) t++; s = Math.min(s, t); }
  return s;
}
const suchworte = t => kern(t).split(/[^a-z0-9%]+/).filter(Boolean);
if (typeof module !== 'undefined') module.exports = { GRUPPEN, wissen, treffer, suchworte };
