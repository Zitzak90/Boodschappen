// Haalt de prijzen van de winkels op uit de openbare dataset van Checkjebon
const DATA_URL = "https://raw.githubusercontent.com/supermarkt/checkjebon/main/data/supermarkets.json";
const DATUM_URL = "https://api.github.com/repos/supermarkt/checkjebon/commits?path=data/supermarkets.json&per_page=1";
// Zo heten de winkels in het databestand
const CODES = { "Albert Heijn": "ah", "Jumbo": "jumbo", "DekaMarkt": "dekamarkt", "Lidl": "lidl" };

// Maakt van een tekst als "500 g" of "4 x 250 ml" een hoeveelheid in kilo, liter of stuk
function leesMaat(tekst) {
  const delen = String(tekst || "").toLowerCase().replace(",", ".")
    .match(/(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(kilo|kg|gram|g|liter|l|cl|ml|stuks?|st)\b/);
  if (!delen) return [null, null];
  const soorten = { kilo: [1, "kilo"], kg: [1, "kilo"], gram: [0.001, "kilo"], g: [0.001, "kilo"],
    liter: [1, "liter"], l: [1, "liter"], cl: [0.01, "liter"], ml: [0.001, "liter"],
    stuk: [1, "stuk"], stuks: [1, "stuk"], st: [1, "stuk"] };
  const [factor, eenheid] = soorten[delen[3]];
  const hoeveelheid = Math.round((delen[1] || 1) * delen[2] * factor * 1000) / 1000;
  return hoeveelheid > 0 ? [hoeveelheid, eenheid] : [null, null];
}

// Sommige winkels zetten de inhoud alleen achteraan in de naam, zoals "Pindakaas 350 g"
function maatVan(p) {
  const maat = leesMaat(p.s);
  if (maat[1]) return maat;
  const eind = p.n.match(/(\d+\s*x\s*)?\d+([.,]\d+)?\s*(kilo|kg|gram|g|liter|l|cl|ml|stuks?|st)\.?\s*$/i);
  return leesMaat(eind ? eind[0] : "");
}

let bron = "Prijzen niet geladen";
const bronTekst = () => bron;

// Meldingen boven elk scherm: laden, mislukt, of iets wat je moet weten over de prijzen
function meld(tekst, knop) {
  const vak = document.getElementById("status");
  vak.innerHTML = "";
  if (tekst) vak.append(maakLet(tekst, knop));
}

async function laadPrijzen() {
  VOORBEELDPRODUCTEN.length = 0; // alle verzonnen prijzen weg
  rijIndex.clear();
  voorstellen.clear();
  prijsStaat = "laden";
  meld("Prijzen laden...");
  tonen();
  try {
    const antwoord = await fetch(DATA_URL).catch(() => { throw new Error("geen verbinding"); });
    if (!antwoord.ok) throw new Error("foutcode " + antwoord.status);
    const data = await antwoord.json();

    const nu = new Date().toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" });
    let datum = "onbekend", oud = 0;
    try {
      const commits = await (await fetch(DATUM_URL)).json();
      const bijgewerkt = new Date(commits[0].commit.committer.date);
      oud = Math.floor((Date.now() - bijgewerkt) / 86400000);
      datum = bijgewerkt.toLocaleDateString("nl-NL");
    } catch (fout) { /* datum blijft onbekend */ }

    const zonder = [];
    WINKELS.forEach(function (winkel) {
      const gegevens = data.find(w => String(w.n).toLowerCase() === CODES[winkel]);
      const producten = (gegevens?.d || []).filter(p => p.n && Number(p.p) > 0);
      if (!producten.length) zonder.push(winkel);
      producten.forEach(function (p) {
        const naam = p.s ? p.n + " (" + p.s + ")" : p.n;
        const rij = [winkel, naam, Number(p.p), ...maatVan(p)];
        VOORBEELDPRODUCTEN.push(rij);
        if (!vindRij(winkel, naam)) rijIndex.set(winkel + "\n" + naam, rij);
      });
    });
    if (zonder.length === WINKELS.length) throw new Error("het databestand bevat geen prijzen");
    bron = "Prijzen uit Checkjebon, zonder aanbiedingen. Ze kunnen verouderd zijn of afwijken van je winkel. Opgehaald " + nu +
      ", databestand bijgewerkt: " + datum + ".";
    meld([zonder.length ? "Geen prijzen beschikbaar van " + zonder.join(", ") + "." : "",
      oud > 7 ? "Let op: de prijzen zijn " + oud + " dagen oud." : ""].filter(Boolean).join(" "));
    prijsStaat = "klaar";
  } catch (fout) {
    prijsStaat = "mislukt";
    meld("Prijzen laden is mislukt: " + fout.message + ". Je lijst is er nog wel.", maakKnop("Opnieuw proberen", laadPrijzen));
  }
  tonen();
}

laadPrijzen();
