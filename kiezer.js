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

// Het kiesscherm: een voorstel voor alle winkels, en per winkel zelf zoeken
const scherm = maak("dialog", "kiezer");
document.body.append(scherm);
let huidig; // het product waarvoor je nu kiest

// Kleine letters zonder accenten, zodat "calve" ook "Calvé" vindt
function kaal(tekst) {
  return tekst.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function rijVan(winkel, naam) {
  const rij = vindRij(winkel, naam);
  return rij && magMee(rij) ? rij : undefined;
}

function treffers(winkel, tekst) {
  const woorden = kaal(tekst).split(/\s+/).filter(Boolean);
  return VOORBEELDPRODUCTEN.filter(r => r[0] === winkel && vindRij(winkel, r[1]) === r && magMee(r) &&
    woorden.every(w => (r.kaal ??= kaal(r[1])).includes(w)));
}

// Hoeveel zoekwoorden staan als los woord in de naam? "melk" gaat zo vóór "melkchocolade"
function score(rij, tekst) {
  const naam = " " + (rij.kaal ??= kaal(rij[1])).replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  return kaal(tekst).split(/\s+/).filter(w => naam.includes(" " + w + " ")).length;
}

const zoekTekst = product => (product.naam + " " + (product.merk || "")).trim();

// Het waarschijnlijkste product: juiste categorie, losse woorden, huismerk, korte naam
const voorstellen = new Map(); // zoeken door alle producten is traag, dus onthouden we het antwoord
function voorstel(winkel, product) {
  const sleutel = [winkel, alleenHuismerk, zoekTekst(product)].join("\n");
  if (!voorstellen.has(sleutel)) voorstellen.set(sleutel, zoekVoorstel(winkel, product));
  return voorstellen.get(sleutel);
}

function zoekVoorstel(winkel, product) {
  const wens = bepaalCategorie(product.naam);
  let beste, hoogste = -1;
  treffers(winkel, zoekTekst(product)).forEach(function (r) {
    r.categorie ??= bepaalCategorie(r[1]);
    const punten = (wens !== "Overig" && r.categorie === wens ? 100 : 0) +
      10 * score(r, zoekTekst(product)) + (HUISMERK[winkel]?.test(r[1]) ? 1 : 0);
    if (punten > hoogste || (punten === hoogste && r[1].length < beste[1].length)) {
      beste = r;
      hoogste = punten;
    }
  });
  return beste;
}

function prijsInfo([, , prijs, hoeveelheid, eenheid]) {
  return euro(prijs) + (eenheid ? " · " + euro(prijs / hoeveelheid) + " per " + eenheid : "");
}

// concept: naam = product, null = niet meenemen, "" = niets gevonden
function maakConcept(product) {
  const concept = {};
  deelnemers().forEach(function (winkel) {
    const bewaard = keuzeVan(product, winkel);
    concept[winkel] = bewaard === null ? null
      : ((bewaard && rijVan(winkel, bewaard)) || voorstel(winkel, product))?.[1] ?? "";
  });
  return concept;
}

function bewaarConcept(product, concept) {
  const term = product.naam.toLowerCase();
  const doel = alleenHuismerk ? huismerkKeuzes : keuzes; // zo blijven je A-merken bewaard
  const nieuw = { ...doel[term] };
  Object.keys(concept).forEach(w => { if (concept[w] !== "") nieuw[w] = concept[w]; });
  doel[term] = nieuw;
  try {
    localStorage.setItem(alleenHuismerk ? "huismerkKeuzes" : KEUZE_SLEUTEL, JSON.stringify(doel));
  } catch (fout) {
    alert("Bewaren is niet gelukt.");
  }
}

function openKiezer(product) {
  huidig = { product, term: product.naam.toLowerCase(), concept: maakConcept(product), winkel: null };
  bouwScherm();
  scherm.showModal();
}

// Stap 2: eerst wat nog open staat, daaronder wat al gekozen is
function toonKiezen() {
  const vak = document.getElementById("scherm-kiezen");
  vak.innerHTML = "";
  if (prijsStaat !== "klaar") return;
  if (!lijst.length) return vak.append(maak("p", "leeg", "Zet eerst producten op je lijst."), hoofdknop("Naar je lijst", () => ga("lijst")));
  vak.append(maakFilter());
  // Ook als een winkel erbij kwam en daar nog een voorstel voor is
  const teDoen = p => isOpen(p) || (isGekozen(p) && deelnemers().some(w => keuzeVan(p, w) === undefined && voorstel(w, p)));
  const open = lijst.filter(teDoen), klaar = lijst.filter(p => !open.includes(p));

  if (!open.length) {
    const regel = maak("p", "uitleg gelukt");
    regel.append(teken("klaar"), "Alles is gekozen. Je kunt vergelijken.");
    vak.append(regel);
  } else vak.append(maak("p", "uitleg", "Kloppen deze artikelen? Pas aan wat niet klopt."));

  open.forEach(function (product) {
    const concept = maakConcept(product);
    const blok = maak("section", "kiesblok");
    blok.append(maak("h2", "", product.naam));
    deelnemers().forEach(function (winkel) {
      const rij = concept[winkel] && rijVan(winkel, concept[winkel]);
      const regel = maak("div", "keuze" + (rij ? "" : " niet"));
      const tekst = maak("span", "");
      tekst.append(maak("strong", "", winkel), maak("small", "", rij ? rij[1] : concept[winkel] === null ? "Niet meenemen" : "Niets gevonden"));
      regel.append(tekst);
      if (rij) regel.append(maak("b", "", euro(rij[2])));
      blok.append(regel);
    });
    const knoppen = maak("div", "knoppen");
    const iets = Object.values(concept).some(Boolean);
    const aanpassen = maakKnop(iets ? "Aanpassen" : "Zelf zoeken", () => openKiezer(product));
    aanpassen.className = "zijknop";
    aanpassen.dataset.sleutel = "aanpassen-" + product.naam;
    knoppen.append(aanpassen);
    if (iets) {
      const akkoord = maakKnop("Dit klopt", function () { bewaarConcept(product, concept); tonen(); });
      akkoord.className = "hoofdknop";
      akkoord.dataset.sleutel = "akkoord"; // na akkoord springt de focus naar het volgende product
      akkoord.setAttribute("aria-label", "Dit klopt voor " + product.naam);
      knoppen.append(akkoord);
    }
    blok.append(knoppen);
    vak.append(blok);
  });

  if (klaar.length) {
    const rijen = maak("ul", "rijen");
    klaar.forEach(function (product) {
      const knop = maakKnop("", () => openKiezer(product));
      knop.className = "gekozen";
      knop.dataset.sleutel = "gekozen-" + product.naam;
      const tekst = maak("span", "");
      tekst.append(maak("strong", "", product.naam),
        maak("small", "", deelnemers().filter(w => gekozenProduct(product, w)).map(kort).join(", ") || "Nergens meenemen"));
      knop.append(tekst, teken("verder"));
      const regel = maak("li", "");
      regel.append(knop);
      rijen.append(regel);
    });
    vak.append(maak("h2", "tussenkop", "Al gekozen"), rijen);
  }
  vak.append(maak("p", "bron", bronTekst()));
}

function bouwScherm() {
  scherm.innerHTML = "";
  if (huidig.winkel) return bouwZoekscherm();
  const kop = maak("div", "kop");
  kop.append(maak("h2", "", huidig.product.naam), maakKnop("Sluiten", () => scherm.close()));
  scherm.append(kop, maak("p", "", "Controleer de voorstellen. Ze tellen pas mee na Akkoord."),
    maak("small", "", bronTekst()));

  deelnemers().forEach(function (winkel) {
    const rij = rijVan(winkel, huidig.concept[winkel]);
    const nieuw = rij && keuzeVan(huidig.product, winkel) !== rij[1];
    const blok = maak("div", "voorstel" + (nieuw ? " nieuw" : ""));
    blok.append(maak("strong", "", winkel + (nieuw ? " · voorstel" : rij ? " · gekozen" : "")),
      maak("div", "", rij ? rij[1] : "Geen product"));
    if (rij) blok.append(maak("small", "", prijsInfo(rij)));
    const knoppen = maak("div", "knoppen");
    knoppen.append(maakKnop(rij ? "Ander product" : "Zelf zoeken", function () {
      Object.assign(huidig, { winkel, tekst: zoekTekst(huidig.product), sorteer: "match",
        aantal: 20, categorie: bepaalCategorie(huidig.product.naam) });
      bouwScherm();
    }));
    if (rij) knoppen.append(maakKnop("Niet meenemen", function () {
      huidig.concept[winkel] = null;
      bouwScherm();
    }));
    blok.append(knoppen);
    scherm.append(blok);
  });

  const akkoord = maakKnop("Akkoord", function () {
    bewaarConcept(huidig.product, huidig.concept);
    scherm.close();
  });
  akkoord.className = "akkoord";
  scherm.append(akkoord);
}

// Ook na sluiten met Esc de lijst bijwerken
scherm.onclose = () => tonen();

function zoek() {
  const gevonden = treffers(huidig.winkel, huidig.tekst);
  const punten = new Map(gevonden.map(r => [r, score(r, huidig.tekst)]));
  const prijsPer = r => r[3] ? r[2] / r[3] : Infinity;
  return gevonden.sort(huidig.sorteer === "match"
    ? (a, b) => punten.get(b) - punten.get(a) || a[1].length - b[1].length
    : (a, b) => String(a[4]).localeCompare(String(b[4])) || prijsPer(a) - prijsPer(b));
}

function bouwZoekscherm() {
  const kop = maak("div", "kop");
  kop.append(maak("h2", "", huidig.winkel), maakKnop("Terug", function () {
    huidig.winkel = null;
    bouwScherm();
  }));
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
    const gevonden = zoek();
    const telling = {};
    gevonden.forEach(function (r) {
      r.categorie ??= bepaalCategorie(r[1]);
      telling[r.categorie] = (telling[r.categorie] || 0) + 1;
    });
    const actief = telling[huidig.categorie] ? huidig.categorie : "Alles";
    chips.innerHTML = "";
    ["Alles", ...CATEGORIEEN.map(c => c[0]), "Overig"].forEach(function (naam) {
      const aantal = naam === "Alles" ? gevonden.length : telling[naam];
      if (!aantal) return;
      const chip = maakKnop(naam + " (" + aantal + ")", function () {
        huidig.categorie = naam;
        huidig.aantal = 20;
        toonResultaten();
      });
      if (naam === actief) chip.className = "actief";
      chips.append(chip);
    });
    const alle = actief === "Alles" ? gevonden : gevonden.filter(r => r.categorie === actief);
    resultaten.innerHTML = "";
    resultaten.append(maak("small", "", meervoud(alle.length, "product", "producten")));
    alle.slice(0, huidig.aantal).forEach(function (rij) {
      const kaart = maakKnop("", function () {
        huidig.concept[huidig.winkel] = rij[1];
        huidig.winkel = null;
        bouwScherm();
      });
      kaart.className = "kaartknop" + (rij[1] === huidig.concept[huidig.winkel] ? " actief" : "");
      kaart.append(maak("span", "", rij[1]), maak("small", "", prijsInfo(rij)));
      resultaten.append(kaart);
    });
    if (alle.length > huidig.aantal) {
      resultaten.append(maakKnop("Toon meer", function () { huidig.aantal += 20; toonResultaten(); }));
    }
  }
  veld.oninput = function () { huidig.tekst = veld.value; huidig.aantal = 20; toonResultaten(); };
  sorteer.onchange = function () { huidig.sorteer = sorteer.value; toonResultaten(); };
  scherm.append(kop, veld, sorteer, chips, resultaten);
  toonResultaten();
}
