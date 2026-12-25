// Entscheidet für alle Läden gleich, was in die Liste kommt: Bier ja, Wein, Sekt und Schnaps nein, alkoholfreies immer.
const BIER = /bier\b|\bbeer\b(?<!ginger.beer)|pils(ener|ner)?\b|radler\b|mixery|desperados|biermix|weizen-mix|kellerbier|corona extra/i;
// Diese Wörter zählen nur, wenn das Produkt schon in einer Alkohol-Gruppe steht.
const BIERMARKE = /heineken|pschorr|krombacher|paulaner|warsteiner|veltins|bitburger|beck.?s|jever|erdinger|franziskaner|augustiner|tegernseer|kölsch|guinness|astra|holsten|hasseröder|radeberger|köstritzer|könig pils|flensburger|gösser|mönchshof|sternburg|5,0|oettinger|schöfferhofer|benediktiner|licher|rothaus|grolsch|carlsberg|tuborg|budweiser|san miguel|peroni|\bhell(es)?\b|\blager\b|\bexport\b/i;
const ALKOHOL = /sekt\b|(?<!sch)wein(?!essig|sauer|trauben|berg)|secco|champagner|\bvin\b|\bvino\b|primitivo|lugana|auslese|veltliner|merlot|riesling|sauvignon|crémant|cava\b|(magen|san)bitter$|aperitivo|aperol|lillet|berentzen|liqueur|likör(?! mousse)|ouzo|vermouth|martini|whisk|vodka|wodka|\bgin\b|\brum\b|captain morgan|havana|tequila|cognac|weinbrand|bacard[ií]|alkoholisch|spritz\b|feigling|klopfer|smirnoff|freixenet|jägermeister|korn\b/i;
const FREI = /(^|\s)0,0(?!\d)|alkoholfrei/i;
// null = weglassen, 'Bier' = eigene Kategorie, '' = Kategorie des Ladens behalten
function sorte(name, alkoholGruppe = false) {
  if (BIER.test(name) || (alkoholGruppe && BIERMARKE.test(name))) return 'Bier';
  return (alkoholGruppe || ALKOHOL.test(name)) && !FREI.test(name) ? null : '';
}
module.exports = { sorte };
