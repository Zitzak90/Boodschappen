// Onder deze naam bewaart de browser de lijst
const SLEUTEL = "boodschappenlijst";

const formulier = document.getElementById("formulier");
const lijstElement = document.getElementById("lijst");
const velden = ["naam", "aantal", "inhoud", "merk"];

const WINKELS = ["Albert Heijn", "Jumbo", "Aldi", "DekaMarkt"];
const KEUZE_SLEUTEL = "productkeuzes";

let lijst = laden();
let keuzes = {}; // onthoudt per zoekterm het gekozen product per winkel
try {
  keuzes = JSON.parse(localStorage.getItem(KEUZE_SLEUTEL)) || {};
} catch (fout) {
  alert("De bewaarde keuzes konden niet worden gelezen.");
}
let wijzigNummer = null; // welk product je aan het wijzigen bent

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
// Aldi verkoopt vooral eigen merken met allerlei namen, daar filteren we niet.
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

// Maakt per winkel een keuzemenu; na een keuze wordt klaar() uitgevoerd
function maakKeuzes(product, klaar) {
  const blok = document.createElement("div");
  blok.className = "keuzes";
  const zoekterm = product.naam.toLowerCase();
  const woorden = (zoekterm + " " + (product.merk || "").toLowerCase()).trim().split(/\s+/);

  WINKELS.forEach(function (winkel) {
    const alle = VOORBEELDPRODUCTEN.filter(
      p => p[0] === winkel && magMee(p) && woorden.every(w => p[1].toLowerCase().includes(w))
    ).sort((a, b) => a[1].length - b[1].length); // kortste namen eerst
    const gevonden = alle.slice(0, 60);
    const eerder = VOORBEELDPRODUCTEN.find(p => p[0] === winkel && magMee(p) && p[1] === keuzes[zoekterm]?.[winkel]);
    if (eerder && !gevonden.includes(eerder)) gevonden.unshift(eerder);
    const label = document.createElement("label");
    label.textContent = winkel;

    if (gevonden.length === 0) {
      const melding = document.createElement("strong");
      melding.textContent = " Niet gevonden";
      label.append(melding);
    } else {
      const menu = document.createElement("select");
      const prijsRegel = document.createElement("small");
      menu.add(new Option("Kies een product", ""));
      gevonden.forEach(function ([, naam, prijs, hoeveelheid, eenheid]) {
        menu.add(new Option(euro(prijs) + " · " + naam, naam));
      });
      menu.value = keuzes[zoekterm]?.[winkel] || "";

      function toonPrijs() {
        const k = gekozenProduct(product, winkel);
        prijsRegel.textContent = (k ? (k.eenheid ? euro(k.stukprijs) + " per " + k.eenheid : "Prijs per eenheid onbekend") + ". " + bronTekst(winkel) : "") +
          (alle.length > 60 ? " (60 van " + alle.length + " treffers: vul een merk in)" : "");
      }
      toonPrijs();

      menu.onchange = function () {
        keuzes[zoekterm] = keuzes[zoekterm] || {};
        keuzes[zoekterm][winkel] = menu.value;
        try {
          localStorage.setItem(KEUZE_SLEUTEL, JSON.stringify(keuzes));
        } catch (fout) {
          alert("Bewaren is niet gelukt.");
        }
        toonPrijs();
        klaar();
      };
      label.append(menu, prijsRegel);
    }
    blok.append(label);
  });
  return blok;
}

function euro(bedrag) {
  return "€ " + bedrag.toFixed(2).replace(".", ",");
}

// Tekent de lijst opnieuw op het scherm
function tonen() {
  lijstElement.innerHTML = "";
  lijst.forEach(function (product, nummer) {
    const regel = document.createElement("li");
    const uitklap = document.createElement("details");
    const kop = document.createElement("summary");
    const tekst = document.createElement("span");
    const status = document.createElement("small");
    tekst.textContent = [product.aantal + " × " + product.naam, product.inhoud, product.merk]
      .filter(Boolean)
      .join(", ");
    status.textContent = samenvatting(product);
    kop.append(tekst, status);

    uitklap.open = openProducten.has(product);
    uitklap.ontoggle = function () {
      if (uitklap.open) openProducten.add(product);
      else openProducten.delete(product);
    };

    const knoppen = document.createElement("div");
    knoppen.className = "knoppen";
    knoppen.append(
      maakKnop("Wijzig", function () {
        wijzigNummer = nummer;
        velden.forEach(v => document.getElementById(v).value = product[v]);
        document.getElementById("knop").textContent = "Wijziging bewaren";
        document.getElementById("naam").focus();
      }),
      maakKnop("Verwijder", function () {
        lijst.splice(nummer, 1);
        stopWijzigen();
        bewaren();
        tonen();
      })
    );

    const keuzeBlok = maakKeuzes(product, function () {
      status.textContent = samenvatting(product);
      toonOverzicht();
    });
    uitklap.append(kop, keuzeBlok, knoppen);
    regel.append(uitklap);
    lijstElement.append(regel);
  });
  document.getElementById("leeg").hidden = lijst.length > 0;
  toonOverzicht();
}

function stopWijzigen() {
  wijzigNummer = null;
  formulier.reset();
  document.getElementById("knop").textContent = "Toevoegen";
}

formulier.onsubmit = function (gebeurtenis) {
  gebeurtenis.preventDefault(); // voorkomt dat de pagina herlaadt
  const product = {};
  velden.forEach(v => product[v] = document.getElementById(v).value.trim());
  if (!product.naam) return;

  openProducten.add(product); // nieuw of gewijzigd product staat open
  if (wijzigNummer === null) lijst.push(product);
  else lijst[wijzigNummer] = product;

  bewaren();
  stopWijzigen();
  tonen();
};

tonen();
