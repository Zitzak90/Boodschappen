// Winkelmodus: afstrepen wat in je karretje ligt
let winkelKeuze = "Verdeling";

function toonWinkel() {
  const vak = document.getElementById("winkel");
  vak.innerHTML = "";

  const menu = maak("select", "");
  menu.add(new Option("Goedkoopste verdeling", "Verdeling"));
  WINKELS.forEach(w => menu.add(new Option("Alles bij " + w, w)));
  menu.value = winkelKeuze;
  menu.onchange = function () { winkelKeuze = menu.value; toonWinkel(); };
  vak.append(menu);

  // Per product: bij welke winkel koop je het, en welk artikel?
  const regels = lijst.map(function (product) {
    const opties = WINKELS.map(w => gekozenProduct(product, w)).filter(Boolean);
    const k = winkelKeuze === "Verdeling"
      ? opties.sort((a, b) => a.centen - b.centen)[0]
      : opties.find(o => o.winkel === winkelKeuze);
    return { product, k };
  });

  const groepen = winkelKeuze === "Verdeling" ? [...WINKELS, null] : [winkelKeuze, null];
  groepen.forEach(function (winkel) {
    const groep = regels.filter(r => (r.k ? r.k.winkel : null) === winkel);
    if (groep.length === 0) return;
    vak.append(maak("h2", "", winkel || "Nog geen artikel gekozen"));
    groep.forEach(function ({ product, k }) {
      const label = maak("label", "afvinken" + (product.gekocht ? " klaar" : ""));
      const hokje = maak("input", "");
      hokje.type = "checkbox";
      hokje.checked = Boolean(product.gekocht);
      hokje.onchange = function () {
        product.gekocht = hokje.checked;
        bewaren();
        toonWinkel();
      };
      label.append(hokje, maak("span", "", product.aantal + " × " + (k ? k.naam : product.naam)));
      vak.append(label);
    });
  });

  vak.append(maakKnop("Alle vinkjes wissen", function () {
    lijst.forEach(p => p.gekocht = false);
    bewaren();
    toonWinkel();
  }));
}
