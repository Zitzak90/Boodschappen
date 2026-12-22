// Rekent de twee overzichten uit. Bedragen in centen, dat voorkomt afrondfouten.

function gekozenProduct(product, winkel) {
  const naam = keuzes[product.naam.toLowerCase()]?.[winkel];
  const rij = VOORBEELDPRODUCTEN.find(p => p[0] === winkel && p[1] === naam);
  if (!rij || !magMee(rij)) return null;
  const [, , prijs, hoeveelheid, eenheid] = rij;
  return {
    winkel, naam, hoeveelheid, eenheid,
    aantal: product.aantal,
    stukprijs: hoeveelheid ? prijs / hoeveelheid : null,
    centen: Math.round(prijs * 100) * Number(product.aantal)
  };
}

function bereken() {
  const enkel = WINKELS.map(function (winkel) {
    const gekozen = lijst.map(p => gekozenProduct(p, winkel));
    return {
      winkel,
      regels: gekozen.filter(Boolean),
      ontbreekt: lijst.filter((p, i) => !gekozen[i]).map(p => p.naam),
      centen: gekozen.reduce((som, k) => som + (k ? k.centen : 0), 0)
    };
  });

  const verdeling = [], nergens = [], verschillendeMaten = [];
  lijst.forEach(function (product) {
    const opties = WINKELS.map(w => gekozenProduct(product, w)).filter(Boolean);
    if (opties.length === 0) return nergens.push(product.naam);
    verdeling.push(opties.reduce((beste, k) => k.centen < beste.centen ? k : beste));
    if (new Set(opties.map(k => k.hoeveelheid + k.eenheid)).size > 1) {
      verschillendeMaten.push(product.naam);
    }
  });

  return { enkel, verdeling, nergens, verschillendeMaten };
}

function maak(soort, klasse, tekst) {
  const element = document.createElement(soort);
  element.className = klasse;
  element.textContent = tekst || "";
  return element;
}

// Eén kassabon met een winkelnaam, productregels en een totaal
function maakBon(titel, regels, centen, meldingen) {
  const bon = maak("article", "bon");
  bon.append(maak("h3", "", titel));
  regels.forEach(function (k) {
    const rij = maak("div", "rij");
    rij.append(maak("span", "", k.aantal + " × " + k.naam), maak("span", "bedrag", euro(k.centen / 100)));
    bon.append(rij, maak("small", "", k.eenheid ? k.hoeveelheid + " " + k.eenheid + " per verpakking, " +
      euro(k.stukprijs) + " per " + k.eenheid : "Maat onbekend"));
  });
  const totaal = maak("div", "rij totaal");
  totaal.append(maak("span", "", "Totaal"), maak("span", "bedrag", euro(centen / 100)));
  bon.append(totaal);
  meldingen.forEach(tekst => bon.append(maak("p", "melding", tekst)));
  bon.append(maak("small", "voet", bronTekst(titel)));
  return bon;
}

function toonOverzicht() {
  const vak = document.getElementById("overzicht");
  vak.innerHTML = "";
  if (lijst.length === 0) return;

  const { enkel, verdeling, nergens, verschillendeMaten } = bereken();

  const rijA = maak("div", "bonnen");
  enkel.forEach(function (w) {
    const meldingen = w.ontbreekt.length
      ? ["ONVOLLEDIG. Niet gevonden of niet gekozen: " + w.ontbreekt.join(", ")]
      : [];
    rijA.append(maakBon(w.winkel, w.regels, w.centen, meldingen));
  });
  vak.append(maak("h2", "", "A. Alles bij één winkel"), rijA);

  const rijB = maak("div", "bonnen");
  WINKELS.forEach(function (winkel) {
    const regels = verdeling.filter(k => k.winkel === winkel);
    if (regels.length === 0) return;
    const centen = regels.reduce((som, k) => som + k.centen, 0);
    rijB.append(maakBon(winkel, regels, centen, []));
  });
  vak.append(maak("h2", "", "B. Goedkoopste verdeling"), rijB);

  const totaal = verdeling.reduce((som, k) => som + k.centen, 0);
  vak.append(maak("h3", "", "Totaal verdeling: " + euro(totaal / 100) +
    (nergens.length ? " (ONVOLLEDIG)" : "")));

  const compleet = enkel.filter(w => w.ontbreekt.length === 0).sort((a, b) => a.centen - b.centen);
  if (nergens.length) {
    vak.append(maak("p", "", "Bij geen enkele winkel gekozen: " + nergens.join(", ")));
  } else if (compleet.length) {
    vak.append(maak("p", "", "Besparing tegenover alles bij " + compleet[0].winkel + ": " +
      euro((compleet[0].centen - totaal) / 100)));
  } else {
    vak.append(maak("p", "", "Geen besparing te berekenen: geen enkele winkel is compleet."));
  }
  if (verschillendeMaten.length) {
    vak.append(maak("p", "", "Let op, verpakkingen verschillen in grootte bij: " +
      verschillendeMaten.join(", ") + ". Kijk ook naar de prijs per kilo, liter of stuk."));
  }
}
