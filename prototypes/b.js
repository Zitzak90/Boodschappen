// Gedeeld door prototype B en de varianten B1, B2 en B3
const STAPPEN = [["lijst", "Lijst"], ["kiezen", "Kiezen"], ["vergelijk", "Vergelijk"], ["winkelen", "Winkelen"]];
const KORT = ["AH", "Jumbo", "Deka", "Lidl"];
const kaal = centen => (centen / 100).toFixed(2).replace(".", ",");
const groot = centen => `<span class="prijs" role="img" aria-label="${euro(centen)}">${Math.floor(centen / 100)}<sup>${String(centen % 100).padStart(2, "0")}</sup></span>`;

// "350 g" wordt prijs per kilo, zodat verschillende pakken eerlijk te vergelijken zijn
function perEenheid([centen, maat]) {
  const [aantal, eenheid] = maat.split(" ");
  const [deel, naam] = { g: [1000, "kilo"], kg: [1, "kilo"], ml: [1000, "liter"], l: [1, "liter"], st: [1, "stuk"] }[eenheid];
  return { centen: centen / (aantal / deel), naam };
}

// onder = eigen balk onder het vergelijkscherm
function startB(vergelijk, onder) {
  const SCHERMEN = { lijst: lijstScherm, kiezen: kiesScherm, vergelijk, winkelen: winkelScherm };
  start(function (stap) {
    const open = PRODUCTEN.some(p => !p.akkoord && heeftPrijs(p));
    const gehad = i => i < nu && !(i === 1 && open);
    const nu = STAPPEN.findIndex(s => s[0] === stap);
    return `<header><h1>Mijn boodschappen</h1><nav class="route" aria-label="Stappen">${STAPPEN.map(([id, naam], i) => `<button data-doe="ga" data-stap="${id}"
        class="${gehad(i) ? "gehad" : ""}" ${i === nu ? 'aria-current="step"' : ""}><i>${gehad(i) ? teken("klaar") : i + 1}</i>${naam}</button>`).join("")}</nav></header>
      <div class="inhoud">${SCHERMEN[stap]()}</div><div class="onder ${stap}">${stap === "vergelijk" && onder && PRODUCTEN.some(p => p.akkoord) ? onder() : volgende(stap)}</div>`;
  });
}
