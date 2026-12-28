// Sneller invoeren: eerder gekozen producten als knoppen, en eigen suggesties
const VEELGEBRUIKT = ("melk,halfvolle melk,yoghurt,kwark,vla,kaas,boter,eieren,brood,beschuit,pindakaas,hagelslag,jam," +
  "appelmoes,pasta,pastasaus,rijst,soep,olijfolie,suiker,meel,havermout,koffie,thee,cola,sinaasappelsap,water,bier," +
  "wijn,chips,koekjes,chocolade,drop,noten,gehakt,kipfilet,worst,ham,zalm,vissticks,pizza,ijs,bananen,appels," +
  "tomaten,komkommer,paprika,uien,aardappelen,sla,champignons,wc papier,keukenpapier,wasmiddel,afwasmiddel," +
  "vuilniszakken,tandpasta,shampoo").split(",");
const invoerVeld = document.getElementById("naam");
const suggestieVak = document.getElementById("suggesties");

let geschiedenis = {}; // hoe vaak je iets hebt toegevoegd
try {
  geschiedenis = JSON.parse(localStorage.getItem("geschiedenis")) || {};
} catch (fout) { /* dan beginnen we leeg */ }

// Producten waarvoor je al eens iets koos, de vaakst toegevoegde eerst
function eerdereProducten() {
  return Object.keys(keuzes)
    .filter(naam => WINKELS.some(w => keuzes[naam][w]))
    .sort((a, b) => (geschiedenis[b] || 0) - (geschiedenis[a] || 0));
}

function voegToe(tekst) {
  const naam = tekst.trim();
  if (!naam) return;
  invoerVeld.value = "";
  suggestieVak.innerHTML = "";
  let product = lijst.find(p => p.naam.toLowerCase() === naam.toLowerCase());
  if (product) product.aantal = Number(product.aantal) + 1;
  else lijst.push(product = { naam: naam, aantal: 1 });
  geschiedenis[naam.toLowerCase()] = (geschiedenis[naam.toLowerCase()] || 0) + 1;
  try {
    localStorage.setItem("geschiedenis", JSON.stringify(geschiedenis));
  } catch (fout) { /* niet erg */ }
  bewaren();
  tonen();
  // Nog nergens iets gekozen? Dan meteen het voorstel tonen
  if (!bezigMetLaden && !WINKELS.some(w => gekozenProduct(product, w))) openKiezer(product);
}

function toonEerder() {
  const vak = document.getElementById("eerder");
  vak.innerHTML = "";
  eerdereProducten()
    .filter(naam => !lijst.some(p => p.naam.toLowerCase() === naam))
    .slice(0, 8)
    .forEach(naam => vak.append(maakKnop("+ " + naam, () => voegToe(naam))));
}

invoerVeld.oninput = function () {
  const tekst = kaal(invoerVeld.value.trim());
  suggestieVak.innerHTML = "";
  if (!tekst) return;
  [...new Set([...eerdereProducten(), ...VEELGEBRUIKT])]
    .filter(naam => kaal(naam).includes(tekst))
    .sort((a, b) => kaal(b).startsWith(tekst) - kaal(a).startsWith(tekst))
    .slice(0, 6)
    .forEach(naam => suggestieVak.append(maakKnop(naam, () => voegToe(naam))));
};
// Even wachten, zodat een tik op een suggestie nog aankomt
invoerVeld.onblur = () => setTimeout(() => suggestieVak.innerHTML = "", 200);
