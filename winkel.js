// Winkelmodus: afstrepen wat in je karretje ligt
let winkelKeuze = null; // "Verdeling", of null = de winkel uit de vergelijking

function kiesWinkel(keuze) {
  winkelKeuze = keuze === "Verdeling" ? keuze : null;
  if (!winkelKeuze) gekozenWinkel = keuze;
}

function winkelBij(keuze) {
  kiesWinkel(keuze);
  ga("winkelen");
}

function toonWinkel() {
  const vak = document.getElementById("scherm-winkelen");
  vak.innerHTML = "";
  if (!lijst.length) return vak.append(maak("p", "leeg", "Je lijst is nog leeg."), hoofdknop("Naar je lijst", () => ga("lijst")));

  const r = bereken();
  const keuze = winkelKeuze || kolom(r).naam;

  if (prijsStaat === "klaar") {
    const label = maak("label", "winkelkeuze", "Ik winkel bij");
    const menu = maak("select", "");
    deelnemers().forEach(w => menu.add(new Option(w, w)));
    menu.add(new Option("Goedkoopste verdeling", "Verdeling"));
    menu.value = keuze;
    menu.dataset.sleutel = "winkelkeuze";
    menu.onchange = function () { kiesWinkel(menu.value); tonen(); };
    label.append(menu);
    vak.append(label);
  }

  const klaar = lijst.filter(p => p.gekocht).length;
  const voortgang = maak("p", "voortgang");
  const balk = maak("progress", "");
  balk.max = lijst.length;
  balk.value = klaar;
  voortgang.append(balk, klaar === lijst.length ? "Alles ligt in je karretje" : klaar + " van " + lijst.length + " in je karretje");
  vak.append(voortgang);

  // Per product: bij welke winkel koop je het, en welk artikel?
  const regels = lijst.map(function (product, nummer) {
    const k = keuze === "Verdeling" ? r.verdeling.find(v => v.product === product)?.k : gekozenProduct(product, keuze);
    const groep = k ? k.winkel : prijsStaat !== "klaar" ? "" : isGekozen(product) || isAfgewezen(product) ? (keuze === "Verdeling" ? "Bij geen winkel gekozen" : "Niet gekozen bij " + keuze) : "Nog geen artikel gekozen";
    return { product, k, groep, nummer };
  });
  [...new Set([...deelnemers(), ...regels.map(x => x.groep)])].forEach(function (naam) {
    const groep = regels.filter(x => x.groep === naam);
    if (!groep.length) return;
    if (naam && naam !== keuze) vak.append(maak("h2", "tussenkop", naam));
    const rijen = maak("ul", "rijen afvinken");
    groep.forEach(function ({ product, k, nummer }) {
      const label = maak("label", "");
      const hokje = maak("input", "");
      hokje.type = "checkbox";
      hokje.checked = Boolean(product.gekocht);
      hokje.dataset.sleutel = "gekocht-" + nummer + product.naam;
      hokje.onchange = function () {
        product.gekocht = hokje.checked;
        bewaren();
        tonen();
      };
      const tekst = maak("span", "");
      tekst.append(maak("strong", "", (Number(product.aantal) > 1 ? product.aantal + " × " : "") + product.naam));
      if (k) tekst.append(maak("small", "", k.naam));
      label.append(hokje, tekst);
      const regel = maak("li", "");
      regel.append(label);
      rijen.append(regel);
    });
    vak.append(rijen);
  });

  if (klaar) {
    const wis = maakKnop("Alle vinkjes wissen", function () {
      lijst.forEach(p => p.gekocht = false);
      bewaren();
      tonen();
    });
    wis.className = "tekstknop";
    vak.append(wis);
  }
}
