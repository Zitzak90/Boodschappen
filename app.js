// Onder deze naam bewaart de browser de lijst
const SLEUTEL = "boodschappenlijst";

const formulier = document.getElementById("formulier");
const lijstElement = document.getElementById("lijst");

const WINKELS = ["Albert Heijn", "Jumbo", "DekaMarkt", "Lidl"];
const KEUZE_SLEUTEL = "productkeuzes";

let lijst = laden();
let keuzes = {}; // onthoudt per zoekterm het gekozen product per winkel
try {
  keuzes = JSON.parse(localStorage.getItem(KEUZE_SLEUTEL)) || {};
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

// Huismerken herkennen aan het begin van de productnaam.
const HUISMERK = {
  "Albert Heijn": /^ah\b/i,
  "Jumbo": /^jumbo\b/i,
  "DekaMarkt": /^(1 de beste|g['’]?woon|deka)/i
};
const vinkje = document.getElementById("huismerk");
try {
  vinkje.checked = localStorage.getItem("alleenHuismerk") === "ja";
} catch (fout) { /* dan staat het vinkje uit */ }

vinkje.onchange = function () {
  try {
    localStorage.setItem("alleenHuismerk", vinkje.checked ? "ja" : "nee");
  } catch (fout) { /* niet erg */ }
  tonen();
};

// Mag dit product getoond worden? rij = [winkel, naam, ...]
function magMee(rij) {
  const patroon = HUISMERK[rij[0]];
  return !vinkje.checked || !patroon || patroon.test(rij[1]);
}

const openProducten = new Set(); // welke regels staan opengeklapt

// De korte tekst rechts op een dichtgeklapte regel
function samenvatting(product) {
  const gekozen = WINKELS.map(w => gekozenProduct(product, w)).filter(Boolean);
  if (gekozen.length === 0) return "nog kiezen";
  const beste = gekozen.reduce((a, b) => b.centen < a.centen ? b : a);
  return gekozen.length + "/" + WINKELS.length + " gekozen · " + beste.winkel + " " + euro(beste.centen / 100);
}

function euro(bedrag) {
  return "€ " + bedrag.toFixed(2).replace(".", ",");
}

// Tekent de lijst opnieuw op het scherm
function tonen() {
  lijstElement.innerHTML = "";
  lijst.forEach(function (product, nummer) {
    const regel = document.createElement("li");

    function verander(stap) {
      product.aantal = Math.max(1, Number(product.aantal) + stap);
      bewaren();
      tonen();
    }
    const teller = maak("div", "teller");
    const min = maakKnop("−", () => verander(-1));
    const plus = maakKnop("+", () => verander(1));
    min.setAttribute("aria-label", "Eén minder");
    plus.setAttribute("aria-label", "Eén meer");
    teller.append(min, maak("span", "", product.aantal), plus);

    const uitklap = maak("details", "");
    const kop = maak("summary", "");
    kop.append(
      maak("span", "", [product.naam, product.inhoud, product.merk].filter(Boolean).join(", ")),
      maak("small", "", samenvatting(product))
    );
    uitklap.open = openProducten.has(product);
    uitklap.ontoggle = function () {
      if (uitklap.open) openProducten.add(product);
      else openProducten.delete(product);
    };
    const weg = maakKnop("✕", function () {
      lijst.splice(nummer, 1);
      bewaren();
      tonen();
    });
    weg.className = "weg";
    weg.setAttribute("aria-label", "Verwijder " + product.naam);

    uitklap.append(kop, maakKeuzes(product));
    regel.append(teller, uitklap, weg);
    lijstElement.append(regel);
  });
  document.getElementById("leeg").hidden = lijst.length > 0;
  toonOverzicht();
  toonWinkel();
}

formulier.onsubmit = function (gebeurtenis) {
  gebeurtenis.preventDefault(); // voorkomt dat de pagina herlaadt
  const veld = document.getElementById("naam");
  const product = { naam: veld.value.trim(), aantal: 1 };
  if (!product.naam) return;
  lijst.push(product);
  bewaren();
  formulier.reset();
  tonen();
  if (!bezigMetLaden) openKiezer(product);
};

// De tabbladen onderaan
document.querySelectorAll("nav button").forEach(function (knop) {
  knop.onclick = function () {
    document.querySelectorAll("nav button").forEach(function (k) {
      k.className = k === knop ? "actief" : "";
      document.getElementById(k.dataset.tab).hidden = k !== knop;
    });
    window.scrollTo(0, 0);
  };
});
