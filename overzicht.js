// Vergelijkt de winkels. Bedragen in centen, dat voorkomt afrondfouten.

let prijsStaat = "laden"; // "laden", "klaar" of "mislukt"; prijzen.js houdt dit bij
let gekozenWinkel = null; // de kolom waar je op tikte; null = de goedkoopste
let perEenheid = false;   // prijs per kilo, liter of stuk in plaats van per pak

const rijIndex = new Map(); // winkel + naam -> rij, zodat we niet telkens alle producten doorlopen
const vindRij = (winkel, naam) => rijIndex.get(winkel + "\n" + naam);

// naam = gekozen artikel, null = niet meenemen, undefined = nog niet gekozen.
// Met "Alleen huismerken" gaan de huismerkkeuzes voor, anders de gewone; de andere vult aan.
function keuzeVan(product, winkel) {
  const term = product.naam.toLowerCase();
  for (const bron of alleenHuismerk ? [huismerkKeuzes, keuzes] : [keuzes, huismerkKeuzes]) {
    const naam = bron[term]?.[winkel];
    if (naam === null || (naam && rijVan(winkel, naam))) return naam;
  }
  return undefined;
}

function gekozenProduct(product, winkel) {
  const naam = keuzeVan(product, winkel);
  if (!naam) return null;
  const rij = vindRij(winkel, naam);
  const [, , prijs, hoeveelheid, eenheid] = rij;
  const stuk = Math.round(prijs * 100);
  return {
    winkel, naam, hoeveelheid, eenheid,
    pak: stuk, // centen voor één verpakking
    perEenheid: hoeveelheid ? stuk / hoeveelheid : null,
    centen: stuk * Number(product.aantal)
  };
}

function bereken() {
  const mee = lijst.filter(isGekozen);
  const som = regels => regels.reduce((t, k) => t + (k ? k.centen : 0), 0);
  const winkels = deelnemers().map(function (naam) {
    const regels = mee.map(product => ({ product, k: gekozenProduct(product, naam) }));
    return { naam, regels, mist: regels.filter(r => !r.k).map(r => r.product.naam), centen: som(regels.map(r => r.k)) };
  });
  // De minst onvolledige winkel eerst, daarbinnen de goedkoopste
  const rang = winkels.sort((a, b) => a.mist.length - b.mist.length || a.centen - b.centen);
  const verdeling = mee.map(product => ({ product,
    k: deelnemers().map(w => gekozenProduct(product, w)).filter(Boolean).reduce((a, b) => b.centen < a.centen ? b : a) }));
  return {
    mee, rang, verdeling,
    beste: mee.length && rang[0].mist.length === 0 ? rang[0] : null,
    verdeeld: som(verdeling.map(r => r.k)),
    winkelsNodig: new Set(verdeling.map(r => r.k.winkel)).size,
    open: lijst.filter(isOpen).map(p => p.naam)
  };
}

function maak(soort, klasse, tekst) {
  const element = document.createElement(soort);
  if (klasse) element.className = klasse;
  element.textContent = tekst || "";
  return element;
}

const bedrag = centen => euro(centen / 100);
const kaalBedrag = centen => (centen / 100).toFixed(2).replace(".", ",");
const kort = winkel => KORT[winkel] || winkel;

// Het bedrag zoals op een schaplabel: grote euro's, kleine centen
function groteprijs(centen) {
  const prijs = maak("span", "prijs", String(Math.floor(centen / 100)));
  prijs.setAttribute("role", "img");
  prijs.setAttribute("aria-label", bedrag(centen));
  prijs.append(maak("sup", "", String(centen % 100).padStart(2, "0")));
  return prijs;
}

function maatTekst(k) {
  if (!k.eenheid) return "maat onbekend";
  const klein = { kilo: "g", liter: "ml" }[k.eenheid];
  if (klein && k.hoeveelheid < 1) return Math.round(k.hoeveelheid * 1000) + " " + klein;
  return String(k.hoeveelheid).replace(".", ",") + " " + { kilo: "kg", liter: "l", stuk: k.hoeveelheid === 1 ? "stuk" : "stuks" }[k.eenheid];
}
const zelfdeMaat = (a, b) => a.eenheid && a.eenheid === b.eenheid && a.hoeveelheid === b.hoeveelheid;

function maakLet(tekst, knop) {
  const regel = maak("p", "let");
  const inhoud = maak("span", "", tekst + (knop ? " " : ""));
  if (knop) { knop.className = "tekstknop"; inhoud.append(knop); }
  regel.append(teken("let"), inhoud);
  return regel;
}

// Wat is er bij een andere winkel beter? Grootste besparing eerst, daarna andere maten en wat hier mist.
// Prijzen vergelijken we alleen bij dezelfde maat, of per kilo, liter of stuk.
function elders(gekozen) {
  const tips = [];
  gekozen.regels.forEach(function ({ product, k }) {
    const rest = deelnemers().filter(w => w !== gekozen.naam).map(w => gekozenProduct(product, w)).filter(Boolean);
    const laagste = (opties, veld) => opties.reduce((a, b) => b[veld] < a[veld] ? b : a);
    const tip = (rang, klasse, tekst) => tips.push({ rang, klasse, tekst, naam: product.naam });
    if (!rest.length) return;
    if (!k) {
      const o = laagste(rest, "centen");
      return tip(-3, "mis", "Niet gekozen bij " + gekozen.naam + ". Wel bij " + o.winkel + ", " + bedrag(o.centen));
    }
    const zelfde = rest.filter(o => zelfdeMaat(o, k) && o.centen < k.centen);
    if (zelfde.length) {
      const o = laagste(zelfde, "centen");
      return tip(k.centen - o.centen, "tip", bedrag(k.centen - o.centen) + " goedkoper bij " + o.winkel);
    }
    const eenheid = rest.filter(o => k.eenheid && o.eenheid === k.eenheid && o.perEenheid < k.perEenheid);
    if (eenheid.length) {
      const o = laagste(eenheid, "perEenheid");
      return tip(-1, "", "Per " + k.eenheid + " goedkoper bij " + o.winkel + ": " + bedrag(o.pak) + " voor " + maatTekst(o));
    }
    const onbekend = rest.filter(o => (!o.eenheid || !k.eenheid) && o.pak < k.pak);
    if (onbekend.length) {
      const o = laagste(onbekend, "pak");
      tip(-2, "", "Lagere prijs bij " + o.winkel + ", " + bedrag(o.pak) + ", maar de maat is niet te vergelijken");
    }
  });
  return tips.sort((a, b) => b.rang - a.rang);
}

const kolom = r => r.rang.find(w => w.naam === gekozenWinkel) || r.rang[0];
const bereik = r => r.mee.length < lijst.length ? r.mee.length + " van je " + lijst.length + " producten" : "je hele lijst";

function maakTabel(r, gekozen) {
  const tabel = maak("table", "");
  const kop = tabel.createTHead().insertRow();
  const hoek = maak("th", "", "Totaal");
  hoek.scope = "col";
  kop.append(hoek);
  r.rang.forEach(function (w) {
    const cel = maak("th", w === r.beste && r.rang.length > 1 ? "beste" : "");
    cel.scope = "col";
    const verschil = r.beste ? w.centen - r.beste.centen : 0;
    const knop = maakKnop("", function () { gekozenWinkel = w.naam; winkelKeuze = null; tonen(); });
    knop.dataset.sleutel = "kolom-" + w.naam;
    knop.setAttribute("aria-pressed", w === gekozen);
    knop.setAttribute("aria-label", w.naam + ", totaal " + bedrag(w.centen) + ", " + (w.mist.length ? "mist " + meervoud(w.mist.length, "product", "producten")
      : r.rang.length === 1 ? "compleet" : verschil ? bedrag(verschil) + " duurder" : "laagste totaal"));
    knop.append(maak("u", "", kort(w.naam)), groteprijs(w.centen), w.mist.length ? maak("small", "mis", "mist " + w.mist.length)
      : maak("small", "", r.rang.length === 1 ? "compleet" : verschil ? "+ " + kaalBedrag(verschil) : "laagste"));
    cel.append(knop);
    kop.append(cel);
  });

  const lichaam = tabel.createTBody();
  r.mee.forEach(function (product) {
    const rij = lichaam.insertRow();
    const opties = r.rang.map(w => gekozenProduct(product, w.naam));
    const bekend = opties.filter(Boolean);
    const eenheden = new Set(bekend.map(k => k.eenheid).filter(Boolean));
    // Per kilo en per stuk zijn onderling niet te vergelijken
    const waarde = k => !k ? null : perEenheid ? k.perEenheid : k.centen;
    const waarden = opties.map(waarde).filter(x => x !== null);
    const laagst = waarden.length > 1 && !(perEenheid && eenheden.size > 1) ? Math.min(...waarden) : null;
    const maten = bekend.some(k => !zelfdeMaat(k, bekend[0]));

    const naam = maak("th", "");
    naam.scope = "row";
    const knop = maakKnop((!perEenheid && Number(product.aantal) > 1 ? product.aantal + " × " : "") + product.naam, () => openKiezer(product));
    knop.dataset.sleutel = "product-" + product.naam;
    knop.setAttribute("aria-label", "Bekijk of wijzig de artikelen voor " + product.naam);
    naam.append(knop);
    if (perEenheid && eenheden.size === 1) naam.append(maak("small", "", "per " + [...eenheden][0]));
    rij.append(naam);
    opties.forEach(function (k, i) {
      const cel = rij.insertCell();
      const w = waarde(k);
      cel.className = (r.rang[i] === gekozen ? "kolom " : "") + (w !== null && w === laagst ? "laag" : "");
      cel.textContent = w === null ? "–" : kaalBedrag(w);
      if (!k) cel.setAttribute("aria-label", "niet gekozen");
      else if (perEenheid && eenheden.size > 1 && k.eenheid) cel.append(maak("small", "", "per " + k.eenheid));
      else if (maten || (perEenheid && !k.eenheid)) cel.append(maak("small", "", k.eenheid ? maatTekst(k) : "maat?"));
    });
  });
  return tabel;
}

function toonOverzicht() {
  const vak = document.getElementById("scherm-vergelijk");
  vak.innerHTML = "";
  if (prijsStaat !== "klaar") return; // de melding bovenaan legt uit waarom
  if (!lijst.length) return vak.append(maak("p", "leeg", "Er valt nog niets te vergelijken. Zet eerst producten op je lijst."), hoofdknop("Naar je lijst", () => ga("lijst")));
  const r = bereken();
  vak.append(maakFilter());
  if (!r.mee.length) return vak.append(maak("p", "leeg", "Er valt nog niets te vergelijken. Kies eerst artikelen bij je producten."), hoofdknop("Artikelen kiezen", () => ga("kiezen")));

  const gekozen = kolom(r);
  if (r.open.length) vak.append(maakLet("Telt nog niet mee: " + r.open.join(", ") + ".", maakKnop("Nu kiezen", () => ga("kiezen"))));

  const schakel = maak("div", "segment");
  [["Prijs per pak", false], ["Per kilo, liter, stuk", true]].forEach(function ([tekst, aan]) {
    const knop = maakKnop(tekst, function () { perEenheid = aan; tonen(); });
    knop.dataset.sleutel = "weergave-" + aan;
    knop.setAttribute("aria-pressed", perEenheid === aan);
    schakel.append(knop);
  });
  const tabel = maak("div", "tabel");
  tabel.append(maakTabel(r, gekozen));
  vak.append(schakel, tabel);
  if (r.rang.length > 1) {
    const uitleg = maak("p", "legenda", "Tik op een winkel om die te kiezen. ");
    uitleg.append(maak("b", "", "Groen"), " is de laagste prijs per " + (perEenheid ? "kilo, liter of stuk. De totalen blijven voor hele pakken." : "pak."));
    vak.append(uitleg);
  }

  const tips = elders(gekozen);
  const splitsen = r.winkelsNodig > 1 && (!r.beste || r.verdeeld < r.beste.centen);
  if (tips.length || splitsen) {
    const kaart = maak("section", "kaart");
    if (tips.length) {
      const rijen = maak("ul", "");
      tips.forEach(function (t) {
        const regel = maak("li", "");
        regel.append(maak("strong", "", t.naam), maak("small", t.klasse, t.tekst));
        rijen.append(regel);
      });
      kaart.append(maak("h2", "", "Elders beter dan bij " + gekozen.naam), rijen);
    }
    if (splitsen) {
      const regel = maak("p", "", "Langs " + r.winkelsNodig + " winkels betaal je " + bedrag(r.verdeeld) + ". " + (r.beste
        ? "Dat scheelt " + bedrag(r.beste.centen - r.verdeeld) + " met alles bij " + r.beste.naam + ". "
        : "Zo krijg je alles; geen enkele winkel is compleet. "));
      const knop = maakKnop("Winkelen met deze verdeling", () => winkelBij("Verdeling"));
      knop.className = "tekstknop";
      regel.append(knop);
      kaart.append(regel);
    }
    vak.append(kaart);
  }

  const verschillend = r.mee.filter(function (p) {
    const opties = r.rang.map(w => gekozenProduct(p, w.naam)).filter(Boolean);
    return opties.some(k => !zelfdeMaat(k, opties[0])) && opties.length > 1;
  }).map(p => p.naam);
  if (verschillend.length) vak.append(maakLet("De verpakkingen verschillen of de maat is onbekend bij: " + verschillend.join(", ") + ". Een duurder pak kan dus groter zijn."));
  vak.append(maak("p", "bron", bronTekst()));
}

// Het schaplabel onderaan met de gekozen winkel
function maakBalk() {
  const r = bereken(), w = kolom(r);
  const uitleg = w.mist.length ? "Mist " + w.mist.join(", ")
    : r.rang.length === 1 ? "De enige winkel die meedoet"
    : w.centen === r.beste.centen ? "Goedkoopst voor " + bereik(r)
    : bedrag(w.centen - r.beste.centen) + " duurder dan " + r.beste.naam;
  const balk = maak("div", "balk");
  const tekst = maak("div", "");
  tekst.append(maak("strong", "", w.naam), maak("p", "", uitleg));
  balk.append(tekst, groteprijs(w.centen), hoofdknop("Winkelen bij " + w.naam, () => winkelBij(w.naam)));
  return balk;
}
