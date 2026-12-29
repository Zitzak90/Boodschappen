// Onder deze naam bewaart de browser de lijst
const SLEUTEL = "boodschappenlijst";

const formulier = document.getElementById("formulier");
const lijstElement = document.getElementById("lijst");

const WINKELS = ["Albert Heijn", "Jumbo", "DekaMarkt", "Lidl"];
const KORT = { "Albert Heijn": "AH", "DekaMarkt": "Deka" }; // voor smalle kolommen
const KEUZE_SLEUTEL = "productkeuzes";

let lijst = laden();
let keuzes = {}; // onthoudt per zoekterm het gekozen product per winkel
let huismerkKeuzes = {}; // hetzelfde, maar gekozen terwijl "Alleen huismerken" aan stond
try {
  keuzes = JSON.parse(localStorage.getItem(KEUZE_SLEUTEL)) || {};
  huismerkKeuzes = JSON.parse(localStorage.getItem("huismerkKeuzes")) || {};
} catch (fout) {
  alert("De bewaarde keuzes konden niet worden gelezen.");
}

function laden() {
  try {
    return JSON.parse(localStorage.getItem(SLEUTEL)) || [];
  } catch (fout) {
    alert("De bewaarde lijst kon niet worden gelezen.");
    return [];
  }
}

function bewaren() {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(lijst));
  } catch (fout) {
    alert("Bewaren is niet gelukt.");
  }
}

function maakKnop(tekst, actie) {
  const knop = document.createElement("button");
  knop.type = "button";
  knop.textContent = tekst;
  knop.onclick = actie;
  return knop;
}

const TEKENS = {
  plus: "M12 5v14M5 12h14", min: "M5 12h14", weg: "M6 6l12 12M18 6L6 18",
  klaar: "M5 12.5l4.5 4.5L19 7.5", verder: "M9 5l7 7-7 7",
  let: "M12 8v5M12 16.5h.01M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18"
};
function teken(naam) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "teken");
  svg.setAttribute("aria-hidden", "true");
  const lijn = document.createElementNS("http://www.w3.org/2000/svg", "path");
  lijn.setAttribute("d", TEKENS[naam]);
  svg.append(lijn);
  return svg;
}
formulier.querySelector("button").append(teken("plus"));

const meervoud = (aantal, een, meer) => aantal + " " + (aantal === 1 ? een : meer);

// Huismerken herkennen aan het begin van de productnaam.
const HUISMERK = {
  "Albert Heijn": /^ah\b/i,
  "Jumbo": /^jumbo\b/i,
  "DekaMarkt": /^(1 de beste|g['’]?woon|deka)/i
};
let alleenHuismerk = false;
let uitgesloten = new Set(); // winkels die niet meedoen
try {
  alleenHuismerk = localStorage.getItem("alleenHuismerk") === "ja";
  uitgesloten = new Set((JSON.parse(localStorage.getItem("uitgeslotenWinkels")) || []).filter(w => WINKELS.includes(w)));
  if (uitgesloten.size === WINKELS.length) uitgesloten.clear();
} catch (fout) { /* dan doet alles mee */ }

const deelnemers = () => WINKELS.filter(w => !uitgesloten.has(w));

function bewaarFilter() {
  try {
    localStorage.setItem("alleenHuismerk", alleenHuismerk ? "ja" : "nee");
    localStorage.setItem("uitgeslotenWinkels", JSON.stringify([...uitgesloten]));
  } catch (fout) { /* niet erg */ }
}

// Mag dit product getoond worden? rij = [winkel, naam, ...]
function magMee(rij) {
  const patroon = HUISMERK[rij[0]];
  return !alleenHuismerk || !patroon || patroon.test(rij[1]);
}

let filterOpen = false;

// Welke winkels doen mee? Staat boven Kiezen en Vergelijk.
function maakFilter() {
  const mee = deelnemers();
  const blok = maak("details", "filter");
  blok.open = filterOpen;
  blok.ontoggle = () => { filterOpen = blok.open; };
  const kop = maak("summary", "");
  kop.dataset.sleutel = "filter";
  const zonder = [...uitgesloten].length
    ? mee.length + " van " + WINKELS.length + " winkels, zonder " + WINKELS.filter(w => uitgesloten.has(w)).join(", ")
    : "Alle " + WINKELS.length + " winkels doen mee";
  kop.append(maak("span", "", zonder + (alleenHuismerk ? ", alleen huismerken" : "")), maak("b", "", "Aanpassen"), teken("verder"));
  const veld = maak("fieldset", "");
  veld.append(maak("legend", "", "Welke winkels doen mee?"));

  function vink(tekst, aan, uitgeschakeld, actie) {
    const label = maak("label", "");
    const hokje = maak("input", "");
    hokje.type = "checkbox";
    hokje.checked = aan;
    hokje.disabled = uitgeschakeld;
    hokje.dataset.sleutel = "filter-" + tekst;
    hokje.onchange = function () { actie(hokje.checked); winkelKeuze = null; bewaarFilter(); tonen(); };
    label.append(hokje, tekst);
    return label;
  }
  WINKELS.forEach(w => veld.append(vink(w, !uitgesloten.has(w), mee.length === 1 && mee[0] === w,
    aan => aan ? uitgesloten.delete(w) : uitgesloten.add(w))));
  blok.append(kop, veld);
  if (mee.length === 1) blok.append(maak("p", "", "Er moet minstens één winkel meedoen."));
  const huismerk = maak("div", "huismerk");
  huismerk.append(vink("Alleen huismerken", alleenHuismerk, false, aan => { alleenHuismerk = aan; }));
  blok.append(huismerk);
  return blok;
}

// Een product telt mee zodra er bij een deelnemende winkel een artikel gekozen is
const isGekozen = product => deelnemers().some(w => gekozenProduct(product, w));

// Bewust nergens meenemen: afgewezen, en bij de andere winkels valt niets te kiezen
function isAfgewezen(product) {
  const stand = deelnemers().map(w => ({ w, keuze: keuzeVan(product, w) }));
  return stand.some(s => s.keuze === null) && stand.every(s => s.keuze === null || (s.keuze === undefined && !voorstel(s.w, product)));
}
const isOpen = product => !isGekozen(product) && !isAfgewezen(product);

function euro(bedrag) {
  return "€ " + bedrag.toFixed(2).replace(".", ",");
}

function toonLijst() {
  lijstElement.innerHTML = "";
  lijst.forEach(function (product, nummer) {
    const regel = maak("li", "");
    const tekst = maak("div", "rijtekst");
    tekst.append(maak("strong", "", [product.naam, product.inhoud, product.merk].filter(Boolean).join(", ")));
    if (prijsStaat === "klaar") {
      const aantal = deelnemers().filter(w => gekozenProduct(product, w)).length;
      if (aantal) tekst.append(maak("small", "", meervoud(aantal, "winkel", "winkels") + " gekozen"));
      else if (isAfgewezen(product)) tekst.append(maak("small", "", "Nergens meenemen"));
      else {
        const kies = maakKnop("Nog kiezen", () => ga("kiezen"));
        kies.className = "tekstknop";
        tekst.append(kies);
      }
    }

    function verander(stap) {
      product.aantal = Number(product.aantal) + stap;
      if (product.aantal < 1) lijst.splice(nummer, 1);
      bewaren();
      tonen();
    }
    const laatste = Number(product.aantal) <= 1;
    const teller = maak("div", "teller");
    const min = maakKnop("", () => verander(-1));
    const plus = maakKnop("", () => verander(1));
    min.append(teken(laatste ? "weg" : "min"));
    plus.append(teken("plus"));
    min.setAttribute("aria-label", (laatste ? "Verwijder " : "Eén minder ") + product.naam);
    plus.setAttribute("aria-label", "Eén meer " + product.naam);
    min.dataset.sleutel = "min-" + nummer + product.naam;
    plus.dataset.sleutel = "plus-" + nummer + product.naam;
    teller.append(min, maak("span", "", product.aantal), plus);
    regel.append(tekst, teller);
    lijstElement.append(regel);
  });
  document.getElementById("leeg").hidden = lijst.length > 0;
  toonEerder();
}

// De vier stappen. De stap staat in het adres, zodat de terugknop van de telefoon werkt.
const STAPPEN = {
  lijst: { naam: "Lijst", toon: toonLijst },
  kiezen: { naam: "Kiezen", toon: () => toonKiezen() },
  vergelijk: { naam: "Vergelijk", toon: () => toonOverzicht() },
  winkelen: { naam: "Winkelen", toon: () => toonWinkel() }
};
const huidigeStap = () => STAPPEN[location.hash.slice(1)] ? location.hash.slice(1) : "lijst";

function ga(stap) {
  if (stap !== huidigeStap()) location.hash = stap;
}
window.onhashchange = function () {
  tonen();
  // Begin elke stap bovenaan, ook voor toetsenbord en schermlezer
  const main = document.querySelector("main");
  main.scrollTop = 0;
  main.focus({ preventScroll: true });
};

function toonRoute(stap, open) {
  const route = document.getElementById("route");
  const nu = Object.keys(STAPPEN).indexOf(stap);
  route.innerHTML = "";
  Object.entries(STAPPEN).forEach(function ([id, { naam }], i) {
    const gehad = i < nu && !(id === "kiezen" && open > 0);
    const knop = maakKnop("", () => ga(id));
    knop.dataset.sleutel = "stap-" + id;
    if (gehad) knop.className = "gehad";
    if (i === nu) knop.setAttribute("aria-current", "step");
    const rondje = maak("i", "", gehad ? "" : String(i + 1));
    if (gehad) rondje.append(teken("klaar"));
    knop.append(rondje, naam);
    route.append(knop);
  });
}

function hoofdknop(tekst, actie) {
  const knop = maakKnop(tekst, actie);
  knop.className = "hoofdknop";
  knop.append(teken("verder"));
  return knop;
}

// Onderaan staat altijd de volgende stap
function toonOnder(stap, open) {
  const onder = document.getElementById("onder");
  onder.innerHTML = "";
  onder.className = stap;
  const gekozen = lijst.filter(isGekozen).length;
  if (prijsStaat !== "klaar") return;
  if (stap === "lijst" && open) onder.append(hoofdknop("Kies " + meervoud(open, "artikel", "artikelen"), () => ga("kiezen")));
  else if ((stap === "lijst" || stap === "kiezen") && gekozen) {
    onder.append(hoofdknop(open ? "Vergelijk zonder de rest" : "Vergelijk winkels", () => ga("vergelijk")));
  } else if (stap === "vergelijk" && gekozen) onder.append(maakBalk());
}

// Tekent het huidige scherm opnieuw
function tonen() {
  const stap = huidigeStap();
  const sleutel = document.activeElement?.dataset?.sleutel;
  const open = prijsStaat === "klaar" ? lijst.filter(isOpen).length : lijst.length;
  document.title = STAPPEN[stap].naam + ", Mijn boodschappen";
  document.querySelector("main").setAttribute("aria-label", STAPPEN[stap].naam);
  Object.keys(STAPPEN).forEach(id => { document.getElementById("scherm-" + id).hidden = id !== stap; });
  toonRoute(stap, open);
  STAPPEN[stap].toon();
  toonOnder(stap, open);
  // Zet de focus terug, want de knop waar je op drukte is opnieuw getekend
  if (sleutel) ([...document.querySelectorAll("[data-sleutel]")].find(e => e.dataset.sleutel === sleutel && !e.closest("[hidden]")) || document.querySelector("main")).focus({ preventScroll: true });
}

formulier.onsubmit = function (gebeurtenis) {
  gebeurtenis.preventDefault(); // voorkomt dat de pagina herlaadt
  voegToe(document.getElementById("naam").value);
};
