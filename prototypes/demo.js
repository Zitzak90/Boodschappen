// Gedeelde logica van de prototypes. ALLE PRIJZEN HIER ZIJN VERZONNEN.
const WINKELS = ["Albert Heijn", "Jumbo", "DekaMarkt", "Lidl"];

// prijzen: per winkel [centen, inhoud], of null als de winkel het niet heeft
const PRODUCTEN = [
  { naam: "Halfvolle melk", aantal: 2, akkoord: true, prijzen: [[129, "1 l"], [125, "1 l"], [128, "1 l"], [115, "1 l"]] },
  { naam: "Eieren", aantal: 1, akkoord: true, prijzen: [[329, "10 st"], [315, "10 st"], [335, "10 st"], [289, "10 st"]] },
  { naam: "Pindakaas", aantal: 1, akkoord: true, prijzen: [[279, "350 g"], [389, "600 g"], [265, "350 g"], [299, "500 g"]] },
  { naam: "Volkorenbrood", aantal: 1, akkoord: true, prijzen: [[229, "800 g"], [219, "800 g"], [215, "800 g"], [179, "800 g"]] },
  { naam: "Bananen", aantal: 1, akkoord: true, prijzen: [[199, "1 kg"], [189, "1 kg"], [179, "1 kg"], [159, "1 kg"]] },
  { naam: "Rundergehakt", aantal: 1, akkoord: true, prijzen: [[549, "500 g"], [529, "500 g"], [499, "500 g"], null] },
  { naam: "Tomatensoep", aantal: 1, akkoord: true, prijzen: [[239, "570 ml"], [225, "570 ml"], [249, "570 ml"], null] },
  { naam: "Jong belegen kaas", aantal: 1, akkoord: false, prijzen: [[479, "400 g"], [459, "400 g"], [489, "400 g"], [429, "400 g"]] }
].map(p => ({ ...p, uit: new Set(), gekocht: false }));

const staat = { stap: "lijst", winkel: null, gekozenWinkel: null, open: new Set(), zonder: new Set() }; // zonder = uitgesloten winkels

const euro = centen => "€ " + (centen / 100).toFixed(2).replace(".", ",");
const veilig = tekst => String(tekst).replace(/[&<>"']/g, t => "&#" + t.charCodeAt(0) + ";");
const meervoud = (n, een, meer) => n + " " + (n === 1 ? een : meer);

const TEKENS = {
  lijst: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  kiezen: '<path d="M4 4h8l8 8-8 8-8-8z"/><path d="M8 8h.01"/>',
  vergelijk: '<path d="M4 20h16M7 16V9M12 16V4M17 16v-5"/>',
  winkelen: '<path d="M4 9h16l-2 11H6zM8 9l3-5M16 9l-3-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', min: '<path d="M5 12h14"/>',
  weg: '<path d="M6 6l12 12M18 6L6 18"/>', klaar: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  verder: '<path d="M9 5l7 7-7 7"/>', terug: '<path d="M15 5l-7 7 7 7"/>',
  let: '<path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/>'
};
const teken = naam => `<svg class="teken" viewBox="0 0 24 24" aria-hidden="true">${TEKENS[naam]}</svg>`;

// --- Rekenen ---
const doetMee = w => !staat.zonder.has(w);
const heeftPrijs = p => p.prijzen.some((x, w) => x && doetMee(w));
const prijsBij = (p, w) => doetMee(w) && p.akkoord && !p.uit.has(w) ? p.prijzen[w] : null;

function bereken() {
  const mee = PRODUCTEN.filter(p => p.akkoord);
  const winkels = WINKELS.map(function (naam, w) {
    const regels = mee.map(p => ({ p, prijs: prijsBij(p, w) }));
    return {
      naam, w, regels,
      mist: regels.filter(r => !r.prijs).map(r => r.p.naam),
      centen: regels.reduce((som, r) => som + (r.prijs ? r.prijs[0] * r.p.aantal : 0), 0)
    };
  });
  // Complete winkels eerst, daarbinnen de goedkoopste
  const rang = winkels.filter(x => doetMee(x.w)).sort((a, b) => !!a.mist.length - !!b.mist.length || a.mist.length - b.mist.length || a.centen - b.centen);
  const beste = mee.length && rang[0].mist.length === 0 ? rang[0] : null;
  const verdeling = [];
  mee.forEach(function (p) {
    const opties = WINKELS.map((n, w) => ({ p, w, prijs: prijsBij(p, w) })).filter(o => o.prijs);
    if (opties.length) verdeling.push(opties.reduce((a, b) => b.prijs[0] < a.prijs[0] ? b : a));
  });
  return {
    mee, winkels, rang, beste, verdeling,
    verdeeld: verdeling.reduce((som, o) => som + o.prijs[0] * o.p.aantal, 0),
    winkelsNodig: new Set(verdeling.map(o => o.w)).size,
    open: PRODUCTEN.filter(p => !p.akkoord),
    maten: mee.filter(p => new Set(WINKELS.map((n, w) => prijsBij(p, w)?.[1]).filter(Boolean)).size > 1).map(p => p.naam)
  };
}

// --- Schermen die elk prototype gebruikt; de vormgeving zit in de CSS ---
function lijstScherm() {
  return `<form data-doe="toevoegen" class="invoer">
      <input name="naam" autocomplete="off" required aria-label="Product toevoegen" placeholder="Wat heb je nodig?">
      <button aria-label="Toevoegen">${teken("plus")}</button></form>
    ${PRODUCTEN.length ? `<ul class="rijen">${PRODUCTEN.map((p, i) => `<li>
      <div class="rijtekst"><strong>${veilig(p.naam)}</strong>
        ${p.akkoord ? `<small>${meervoud(WINKELS.filter((n, w) => prijsBij(p, w)).length, "winkel", "winkels")} gekozen</small>`
          : heeftPrijs(p) ? `<button class="tekstknop" data-doe="kies" data-i="${i}">Nog kiezen</button>`
          : `<small>Geen prijs gevonden</small>`}</div>
      <div class="teller"><button data-doe="minder" data-i="${i}" aria-label="${p.aantal > 1 ? "Eén minder" : "Verwijder"} ${veilig(p.naam)}">${teken(p.aantal > 1 ? "min" : "weg")}</button>
        <span>${p.aantal}</span>
        <button data-doe="meer" data-i="${i}" aria-label="Eén meer ${veilig(p.naam)}">${teken("plus")}</button></div></li>`).join("")}</ul>`
      : `<p class="leeg">Je lijst is leeg. Typ hierboven wat je nodig hebt, daarna zoeken we de prijzen erbij.</p>`}`;
}

function kiesBlok(p) {
  const i = PRODUCTEN.indexOf(p);
  return `<section class="kiesblok"><h2>${veilig(p.naam)}</h2>
    ${WINKELS.map((naam, w) => !doetMee(w) ? "" : p.prijzen[w]
      ? `<label class="keuze"><input type="checkbox" data-doe="artikel" data-i="${i}" data-w="${w}" ${p.uit.has(w) ? "" : "checked"}>
          <span><strong>${naam}</strong><small>${veilig(p.naam)}, ${p.prijzen[w][1]}</small></span><b>${euro(p.prijzen[w][0])}</b></label>`
      : `<div class="keuze niet"><span><strong>${naam}</strong><small>Niet gevonden</small></span></div>`).join("")}
    ${p.akkoord ? "" : `<button class="hoofdknop" data-doe="akkoord" data-i="${i}">Dit klopt</button>`}</section>`;
}

// Winkels aan- of uitzetten. De laatste winkel kun je niet uitzetten.
function winkelFilter() {
  const aantal = WINKELS.length - staat.zonder.size;
  const tekst = staat.zonder.size ? `${aantal} van ${WINKELS.length} winkels, zonder ${WINKELS.filter((n, w) => !doetMee(w)).join(", ")}` : `Alle ${aantal} winkels doen mee`;
  return `<details class="filter" data-open="filter"><summary><span>${tekst}</span><b>Aanpassen</b>${teken("verder")}</summary>
    <fieldset><legend>Welke winkels doen mee?</legend>${WINKELS.map((naam, w) => `<label><input type="checkbox" data-doe="meedoen" data-w="${w}"
      ${doetMee(w) ? "checked" : ""} ${doetMee(w) && aantal === 1 ? "disabled" : ""}>${naam}</label>`).join("")}</fieldset>
    ${aantal === 1 ? "<p>Er moet minstens één winkel meedoen.</p>" : ""}</details>`;
}

function kiesScherm() {
  const open = PRODUCTEN.filter(p => !p.akkoord && heeftPrijs(p));
  const klaar = PRODUCTEN.filter(p => p.akkoord);
  const zonder = PRODUCTEN.filter(p => !heeftPrijs(p));
  return `${winkelFilter()}${zonder.length ? `<p class="uitleg">Geen prijs gevonden voor: ${veilig(zonder.map(p => p.naam).join(", "))}. Het blijft wel op je lijst staan.</p>` : ""}
    ${open.length ? `<p class="uitleg">Kloppen deze artikelen? Haal het vinkje weg bij een winkel die je niet wilt meetellen.</p>` + open.map(kiesBlok).join("")
      : `<p class="uitleg klaar">${teken("klaar")} ${zonder.length ? "De rest" : "Alles"} is gekozen. Je kunt vergelijken.</p>`}
    ${klaar.length ? `<h2 class="tussenkop">Al gekozen</h2><div class="rijen">${klaar.map(p => `<details class="gekozen" data-open="k${PRODUCTEN.indexOf(p)}">
      <summary>${veilig(p.naam)}${teken("verder")}</summary>${kiesBlok(p)}</details>`).join("")}</div>` : ""}`;
}

function winkelScherm() {
  const r = bereken();
  if (!r.mee.length) return `<p class="leeg">Kies eerst artikelen, dan staat hier je lijst voor in de winkel.</p>`;
  const w = staat.winkel ?? (staat.mixVan ? "mix" : staat.gekozenWinkel ?? (r.beste || r.rang[0]).w);
  const verdeling = w === "mix" ? staat.mixVan() : r.verdeling;
  const groepen = typeof w === "string"
    ? WINKELS.map((naam, i) => [naam, verdeling.filter(o => o.w === i)]).filter(g => g[1].length)
    : [["", r.winkels[w].regels.filter(x => x.prijs)], ["Niet bij " + WINKELS[w], r.winkels[w].regels.filter(x => !x.prijs)]].filter(g => g[1].length);
  // Bij een verdeling mag een product dat nergens te krijgen is niet verdwijnen
  const kwijt = typeof w === "string" ? r.mee.filter(p => !verdeling.some(o => o.p === p)) : [];
  if (kwijt.length) groepen.push(["Bij geen winkel gekozen", kwijt.map(p => ({ p }))]);
  if (r.open.length) groepen.push(["Nog geen artikel gekozen", r.open.map(p => ({ p }))]);
  const klaar = PRODUCTEN.filter(p => p.gekocht).length;
  return `<label class="winkelkeuze">Ik winkel bij <select data-doe="winkel">
      ${WINKELS.map((n, i) => !doetMee(i) ? "" : `<option value="${i}" ${i === w ? "selected" : ""}>${n}</option>`).join("")}
      ${staat.mixVan ? `<option value="mix" ${w === "mix" ? "selected" : ""}>Mijn mix</option>` : ""}
      <option value="verdeling" ${w === "verdeling" ? "selected" : ""}>Goedkoopste verdeling</option></select></label>
    <p class="voortgang" role="status"><progress max="${PRODUCTEN.length}" value="${klaar}"></progress>
      ${klaar === PRODUCTEN.length ? "Alles ligt in je karretje" : klaar + " van " + PRODUCTEN.length + " in je karretje"}</p>
    ${groepen.map(([kop, regels]) => `${kop ? `<h2 class="tussenkop">${kop}</h2>` : ""}<ul class="rijen afvinken">
      ${regels.map(({ p, prijs }) => `<li><label><input type="checkbox" data-doe="gekocht" data-i="${PRODUCTEN.indexOf(p)}" ${p.gekocht ? "checked" : ""}>
        <span><strong>${p.aantal > 1 ? p.aantal + " × " : ""}${veilig(p.naam)}</strong>${prijs ? `<small>${prijs[1]}</small>` : ""}</span></label></li>`).join("")}</ul>`).join("")}`;
}

// Alleen "je hele lijst" zeggen als alles ook echt meetelt
const bereik = r => r.open.length ? `${r.mee.length} van je ${PRODUCTEN.length} producten` : "je hele lijst";
const namen = lijst => veilig(lijst.map(p => p.naam).join(", ").toLowerCase());
function telNietMee(r) {
  const kiesbaar = r.open.filter(p => heeftPrijs(p)), zonder = r.open.filter(p => !heeftPrijs(p));
  return `${kiesbaar.length ? `<p class="let">${teken("let")}<span>Telt nog niet mee: ${namen(kiesbaar)}. <button class="tekstknop" data-doe="kies">Nu kiezen</button></span></p>` : ""}
    ${zonder.length ? `<p class="let">${teken("let")}<span>Geen prijs gevonden voor: ${namen(zonder)}.</span></p>` : ""}`;
}

// Eerlijke kanttekeningen onder elke vergelijking
function kanttekeningen(r) {
  return `${r.maten.length ? `<p class="let">${teken("let")}<span>De verpakkingen verschillen bij: ${veilig(r.maten.join(", ").toLowerCase())}. Een duurder pak kan dus groter zijn.</span></p>` : ""}
    <p class="bron">Verzonnen voorbeeldprijzen, zonder aanbiedingen.</p>`;
}

const regelLijst = regels => `<ul class="regels">${regels.map(({ p, prijs, w }) => `<li><span>${p.aantal > 1 ? p.aantal + " × " : ""}${veilig(p.naam)}
  <small>${prijs ? prijs[1] + (w !== undefined ? ", " + WINKELS[w] : "") : "niet gekozen of niet gevonden"}</small></span><b>${prijs ? euro(prijs[0] * p.aantal) : "–"}</b></li>`).join("")}</ul>`;

const leegVergelijk = () => `<p class="leeg">Er valt nog niets te vergelijken. Zet producten op je lijst en kies de artikelen.</p>
  <button class="hoofdknop" data-doe="ga" data-stap="lijst">Naar je lijst</button>`;

// --- Acties. Elk prototype levert teken-functies via start({ schil }) ---
let schil;
function teken_() {
  const app = document.getElementById("app");
  const actief = document.activeElement;
  const terug = actief?.dataset?.doe && app.contains(actief) ? { ...actief.dataset } : null;
  const boven = app.querySelector(".inhoud")?.scrollTop || 0;
  const zelfde = app.dataset.stap === staat.stap;
  app.innerHTML = schil(staat.stap);
  app.dataset.stap = staat.stap;
  app.querySelectorAll("details[data-open]").forEach(function (d) {
    d.open = staat.open.has(d.dataset.open);
    d.ontoggle = () => staat.open[d.open ? "add" : "delete"](d.dataset.open);
  });
  if (zelfde) app.querySelector(".inhoud").scrollTop = boven;
  // Focus terugzetten, zodat toetsenbord en schermlezer hun plek houden
  if (terug) [...app.querySelectorAll("[data-doe]")].find(e => Object.keys({ ...terug, ...e.dataset }).every(k => e.dataset[k] === terug[k]))?.focus({ preventScroll: true });
}
function ga(stap) {
  const wissel = function () { staat.stap = stap; teken_(); };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(wissel);
  else wissel();
}
const ACTIES = {
  ga: d => ga(d.stap),
  kies: () => ga("kiezen"),
  meer: d => PRODUCTEN[d.i].aantal++,
  minder: d => PRODUCTEN[d.i].aantal > 1 ? PRODUCTEN[d.i].aantal-- : PRODUCTEN.splice(d.i, 1),
  akkoord: d => PRODUCTEN[d.i].akkoord = true,
  bekijk: d => { staat.gekozenWinkel = Number(d.w); staat.winkel = null; },
  weergave: d => staat.weergave = d.w,
  naarwinkel: d => { staat.winkel = isNaN(d.w) ? d.w : Number(d.w); ga("winkelen"); }
};
function start(maakSchil) {
  schil = maakSchil;
  const app = document.getElementById("app");
  app.addEventListener("click", function (e) {
    const d = e.target.closest("button[data-doe]")?.dataset;
    if (!d) return;
    ACTIES[d.doe](d);
    if (!["ga", "kies", "naarwinkel"].includes(d.doe)) teken_();
  });
  app.addEventListener("change", function (e) {
    const d = e.target.dataset;
    if (d.doe === "artikel") PRODUCTEN[d.i].uit[e.target.checked ? "delete" : "add"](Number(d.w));
    else if (d.doe === "meedoen") {
      staat.zonder[e.target.checked ? "delete" : "add"](Number(d.w));
      // Een uitgesloten winkel kan niet de gekozen winkel blijven
      if (!doetMee(staat.gekozenWinkel)) staat.gekozenWinkel = null;
      if (!doetMee(staat.winkel)) staat.winkel = null;
    }
    else if (d.doe === "gekocht") PRODUCTEN[d.i].gekocht = e.target.checked;
    else if (d.doe === "winkel") staat.winkel = isNaN(e.target.value) ? e.target.value : Number(e.target.value);
    else return;
    teken_();
  });
  app.addEventListener("submit", function (e) {
    e.preventDefault();
    const naam = new FormData(e.target).get("naam").trim();
    if (!naam) return;
    const al = PRODUCTEN.find(p => p.naam.toLowerCase() === naam.toLowerCase());
    if (al) al.aantal++;
    else PRODUCTEN.unshift({ naam, aantal: 1, akkoord: false, prijzen: [null, null, null, null], uit: new Set(), gekocht: false });
    teken_();
    app.querySelector(".invoer input").focus();
  });
  const gevraagd = new URLSearchParams(location.search).get("stap");
  if (["lijst", "kiezen", "vergelijk", "winkelen"].includes(gevraagd)) staat.stap = gevraagd;
  teken_();
}

// De volgende stap, zodat er altijd één duidelijke hoofdknop is
function volgende(stap) {
  const r = bereken();
  const open = PRODUCTEN.filter(p => !p.akkoord && heeftPrijs(p)).length;
  const knop = (naar, tekst) => `<button class="hoofdknop" data-doe="ga" data-stap="${naar}">${tekst}${teken("verder")}</button>`;
  if (stap === "lijst" && open) return knop("kiezen", "Kies " + meervoud(open, "artikel", "artikelen"));
  if ((stap === "lijst" || stap === "kiezen") && r.mee.length) return knop("vergelijk", open ? "Vergelijk zonder de rest" : "Vergelijk winkels");
  return "";
}
