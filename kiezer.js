// De prijsdata heeft geen categorieën, dus we raden ze uit de productnaam.
// In het Nederlands zegt het einde van een woord wat iets is: "tomatensoep" is soep.
// De volgorde telt: de eerste categorie die past, wint.
const CATEGORIEEN = [
  ["Huishouden en verzorging", /^(wc|vaatwas\p{L}*|afwas\p{L}*|wasmiddel|waspoeder|wasverzachter|keukenrol|shampoo|deodorant|luiers)$|(zeep|tandpasta|reiniger|zakken|folie|papier|tandenborstel)$/u],
  ["Diepvries", /^(diepvries\p{L}*|ijs|ijsjes?|friet|frites)$|(roomijs|waterijs|schepijs|pizza|kroket|kroketten|bitterballen)$/u],
  ["Brood en beleg", /^(hummus|houmous|americain|penotti|wraps?|bagels?|croissants?)$|(brood|broodjes?|bolletjes|boterham|boterhammen|crackers|beschuit|beleg|pindakaas|hagelslag|hagel|jam|stroop|leverworst|smeerworst|chocopasta|chocoladepasta|hazelnootpasta|notenpasta|.salade)$/u],
  ["Snoep, koek en chips", /^(reep|repen|pinda|cake)$|(chips|koek|koeken|koekjes|chocolade|snoep|snoepjes|zoutjes|noten|nootjes|popcorn|wafels|taart|gebak|drop|kauwgom|winegums|speculaas)$/u],
  ["Dranken", /^(cola|sinas|tonic|rosé|pils)$|(sap|drank|drink|limonade|siroop|water|bier|wijn|thee|koffie|koffiebonen|koffiepads|smoothie)$/u],
  ["Voorraadkast", /^(pasta|mie|bloem|peper|mais|maïs|honing|mayo|penne|fusilli)$|(soep|saus|spaghetti|macaroni|rijst|noedels|couscous|meel|suiker|zout|olie|azijn|kruiden|bouillon|bouillonblokjes|muesli|cornflakes|havermout|granola|havervlokken|ontbijtgranen|mayonaise|ketchup|mosterd|dressing|erwten|linzen|puree|moes)$|^(?!sperzie|snij|tuin)\p{L}*bonen$/u],
  ["Vlees, vis en vega", /^(kip|vis|tofu|tempeh)$|(vlees|gehakt|filet|haas|worst|worstjes|ham|spek|kipstukjes|burger|burgers|schnitzel|shoarma|biefstuk|karbonade|drumsticks|vissticks|zalm|tonijn|garnalen|kibbeling|haring|makreel|balletjes)$/u],
  ["Zuivel en eieren", /^(ei|skyr)$|(melk|yoghurt|kwark|vla|kaas|boter|margarine|room|eieren)$/u],
  ["Groente en fruit", /^(ui|uien|peer|peren|kiwi|mango|prei|fruit|salade)$|(appel|appels|appelen|banaan|bananen|druiven|aardbei|aardbeien|bessen|frambozen|kersen|mandarijn|mandarijnen|citroen|citroenen|limoen|meloen|ananas|avocado|perzik|perziken|pruimen|tomaat|tomaten|tomaatjes|komkommer|paprika|knoflook|sla|kool|wortel|wortels|wortelen|broccoli|spinazie|champignons|courgette|aubergine|andijvie|witlof|rucola|radijs|bonen|groente|groenten|spruiten|pompoen)$/u]
];

function bepaalCategorie(naam) {
  const woorden = naam.toLowerCase().split(/[^\p{L}]+/u);
  const gevonden = CATEGORIEEN.find(([, patroon]) => woorden.some(w => patroon.test(w)));
  return gevonden ? gevonden[0] : "Overig";
}

// Het kiesscherm: per winkel een product zoeken en aantikken
const scherm = maak("dialog", "kiezer");
document.body.append(scherm);
let huidig; // { product, winkel, tekst, sorteer, aantal, klaar }

// De regels in een opengeklapt product: wat heb je per winkel gekozen?
function maakKeuzes(product) {
  const blok = maak("div", "gekozen");
  WINKELS.forEach(function (winkel) {
    const k = gekozenProduct(product, winkel);
    const regel = maak("p", "");
    regel.append(maak("strong", "", winkel + ": "), k ? k.naam + ", " + euro(k.centen / 100 / product.aantal) : "nog niet gekozen");
    if (k) regel.append(maak("small", "", (k.eenheid ? euro(k.stukprijs) + " per " + k.eenheid + ". " : "") + bronTekst(winkel)));
    blok.append(regel);
  });
  blok.append(maakKnop("Kies producten", () => openKiezer(product)));
  return blok;
}

function openKiezer(product) {
  huidig = { product, winkel: WINKELS[0], tekst: (product.naam + " " + (product.merk || "")).trim(), sorteer: "match", aantal: 20, categorie: bepaalCategorie(product.naam) };
  bouwScherm();
  scherm.showModal();
}

function zoek() {
  const woorden = huidig.tekst.toLowerCase().split(/\s+/).filter(Boolean);
  // Hoeveel zoekwoorden staan als los woord in de naam? "melk" gaat zo vóór "melkchocolade"
  const score = naam => woorden.filter(w => (" " + naam.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ").includes(" " + w + " ")).length;
  const prijsPer = r => r[3] ? r[2] / r[3] : Infinity;
  return VOORBEELDPRODUCTEN
    .filter(r => r[0] === huidig.winkel && magMee(r) && woorden.every(w => r[1].toLowerCase().includes(w)))
    .sort(huidig.sorteer === "match"
      ? (a, b) => score(b[1]) - score(a[1]) || a[1].length - b[1].length
      : (a, b) => String(a[4]).localeCompare(String(b[4])) || prijsPer(a) - prijsPer(b));
}

function bewaarKeuze(naam) {
  const zoekterm = huidig.product.naam.toLowerCase();
  keuzes[zoekterm] = keuzes[zoekterm] || {};
  const gewist = keuzes[zoekterm][huidig.winkel] === naam; // nog eens tikken = keuze wissen
  keuzes[zoekterm][huidig.winkel] = gewist ? "" : naam;
  try {
    localStorage.setItem(KEUZE_SLEUTEL, JSON.stringify(keuzes));
  } catch (fout) {
    alert("Bewaren is niet gelukt.");
  }
  toonOverzicht();
  if (gewist) return bouwScherm();
  const volgende = WINKELS[WINKELS.indexOf(huidig.winkel) + 1];
  if (!volgende) return scherm.close();
  huidig.winkel = volgende;
  huidig.aantal = 20;
  bouwScherm();
}

// Ook na sluiten met Esc of de terugknop de lijst bijwerken
scherm.onclose = () => tonen();

function bouwScherm() {
  const kop = maak("div", "kop");
  kop.append(maak("h2", "", "Kies: " + huidig.product.naam), maakKnop("Sluiten", () => scherm.close()));

  const tabs = maak("div", "tabs");
  WINKELS.forEach(function (winkel) {
    const tab = maakKnop(winkel + (gekozenProduct(huidig.product, winkel) ? " ✓" : ""), function () {
      huidig.winkel = winkel;
      huidig.aantal = 20;
      bouwScherm();
    });
    if (winkel === huidig.winkel) tab.className = "actief";
    tabs.append(tab);
  });

  const veld = maak("input", "");
  veld.type = "search";
  veld.value = huidig.tekst;
  veld.placeholder = "Verfijn, bijvoorbeeld: halfvolle";

  const sorteer = maak("select", "");
  sorteer.add(new Option("Beste match eerst", "match"));
  sorteer.add(new Option("Laagste prijs per kilo, liter of stuk", "prijs"));
  sorteer.value = huidig.sorteer;

  const chips = maak("div", "chips");
  const resultaten = maak("div", "resultaten");
  function toonResultaten() {
    resultaten.innerHTML = "";
    const treffers = zoek();
    const telling = {};
    treffers.forEach(function (r) {
      r.categorie ??= bepaalCategorie(r[1]);
      telling[r.categorie] = (telling[r.categorie] || 0) + 1;
    });
    // Heeft deze winkel niets in de gekozen categorie, dan tonen we alles
    const actief = telling[huidig.categorie] ? huidig.categorie : "Alles";
    chips.innerHTML = "";
    ["Alles", ...CATEGORIEEN.map(c => c[0]), "Overig"].forEach(function (naam) {
      const aantal = naam === "Alles" ? treffers.length : telling[naam];
      if (!aantal) return;
      const chip = maakKnop(naam + " (" + aantal + ")", function () {
        huidig.categorie = naam;
        huidig.aantal = 20;
        toonResultaten();
      });
      if (naam === actief) chip.className = "actief";
      chips.append(chip);
    });
    const alle = actief === "Alles" ? treffers : treffers.filter(r => r.categorie === actief);
    const gekozen = gekozenProduct(huidig.product, huidig.winkel)?.naam;
    resultaten.append(maak("small", "", alle.length + " producten. " + bronTekst(huidig.winkel)));
    alle.slice(0, huidig.aantal).forEach(function ([, naam, prijs, hoeveelheid, eenheid]) {
      const kaart = maakKnop("", () => bewaarKeuze(naam));
      kaart.className = "kaart" + (naam === gekozen ? " actief" : "");
      kaart.append(maak("span", "", naam), maak("strong", "", euro(prijs)),
        maak("small", "", eenheid ? euro(prijs / hoeveelheid) + " per " + eenheid : "Prijs per eenheid onbekend"));
      resultaten.append(kaart);
    });
    if (alle.length > huidig.aantal) {
      resultaten.append(maakKnop("Toon meer", function () { huidig.aantal += 20; toonResultaten(); }));
    }
  }
  veld.oninput = function () { huidig.tekst = veld.value; huidig.aantal = 20; toonResultaten(); };
  sorteer.onchange = function () { huidig.sorteer = sorteer.value; toonResultaten(); };

  scherm.innerHTML = "";
  scherm.append(kop, tabs, veld, sorteer, chips, resultaten);
  toonResultaten();
}
