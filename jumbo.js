// Haalt de Jumbo-prijzen op uit de openbare dataset van Checkjebon
const DATA_URL = "https://raw.githubusercontent.com/supermarkt/checkjebon/main/data/supermarkets.json";
const DATUM_URL = "https://api.github.com/repos/supermarkt/checkjebon/commits?path=data/supermarkets.json&per_page=1";
let jumboBron = "Jumbo-prijzen nog niet geladen";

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

function meld(tekst) {
  document.getElementById("status").textContent = tekst;
}

async function laadJumbo() {
  // Eerst de verzonnen Jumbo-prijzen weghalen, zodat die nooit voor echt worden aangezien
  for (let i = VOORBEELDPRODUCTEN.length - 1; i >= 0; i--) {
    if (VOORBEELDPRODUCTEN[i][0] === "Jumbo") VOORBEELDPRODUCTEN.splice(i, 1);
  }
  tonen();
  meld("Jumbo-prijzen laden...");
  try {
    const antwoord = await fetch(DATA_URL);
    if (!antwoord.ok) throw new Error("foutcode " + antwoord.status);
    const data = await antwoord.json();
    const jumbo = data.find(w => String(w.n).toLowerCase() === "jumbo");
    const producten = (jumbo?.d || []).filter(p => p.n && Number(p.p) > 0);
    if (producten.length === 0) throw new Error("geen Jumbo-producten gevonden in het bestand");

    producten.forEach(function (p) {
      const naam = p.s ? p.n + " (" + p.s + ")" : p.n;
      VOORBEELDPRODUCTEN.push(["Jumbo", naam, Number(p.p), ...leesMaat(p.s)]);
    });

    const nu = new Date().toLocaleString("nl-NL");
    let datum = "onbekend";
    try {
      const commits = await (await fetch(DATUM_URL)).json();
      datum = new Date(commits[0].commit.committer.date).toLocaleDateString("nl-NL");
    } catch (fout) { /* datum blijft onbekend */ }

    jumboBron = "Checkjebon, opgehaald " + nu + ", databestand bijgewerkt: " + datum;
    meld(producten.length + " Jumbo-producten geladen. " + jumboBron);
  } catch (fout) {
    jumboBron = "Jumbo-prijzen laden is mislukt";
    meld(jumboBron + ": " + fout.message);
  }
  tonen();
}

function bronTekst(winkel) {
  return winkel === "Jumbo" ? jumboBron : "Verzonnen voorbeeldprijzen, niet opgehaald";
}

laadJumbo();
