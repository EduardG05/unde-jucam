import { CONTUR_BUCURESTI } from "./contur-bucuresti.js";
import { cerereApi, citesteUtilizator } from "./api.js";
import { deschideFormularMeci } from "./meci.js";

const harta = document.querySelector("#harta");
const cautare = document.querySelector("#cautare-jucator");
const lista = document.querySelector("#lista-jucatori");
const btnClick = document.querySelector("#btn-click");
const btnCalculeaza = document.querySelector("#btn-calculeaza");
const modDeplasare = document.querySelector("#mod-deplasare");
const mesaj = document.querySelector("#mesaj-tp");
const zonaRezultat = document.querySelector("#rezultat-tp");
const textTeren = document.querySelector("#rezultat-teren");
const textTimp = document.querySelector("#rezultat-timp");
const listaTimpi = document.querySelector("#rezultat-jucatori");
const btnMeciAici = document.querySelector("#btn-meci-aici");

const MIN_JUCATORI = 2;
const MAX_JUCATORI = 10;
const NUMAR_TERENURI = 8;
const RAZA_KM = 20;
const CULORI_RUTE = ["#e76f51", "#2a9d8f", "#6a4c93", "#f4a261", "#264653", "#e9c46a", "#8ab17d", "#b5838d", "#457b9d", "#d62828"];

const [Graphic, GraphicsLayer, Point] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/geometry/Point.js"
]);

await harta.viewOnReady();

const stratRezultat = new GraphicsLayer({ title: "Rezultat Terenul potrivit" });
const stratJucatori = new GraphicsLayer({ title: "Jucatori" });
harta.map.add(stratRezultat);
harta.map.add(stratJucatori);

let jucatori = [];
let modClick = false;
let urmatorulId = 1;

function simbolJucator() {
  return {
    type: "simple-marker",
    style: "diamond",
    color: [106, 76, 147],
    size: 16,
    outline: { color: [255, 255, 255], width: 2 }
  };
}

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function inBucuresti(lon, lat) {
  let inauntru = false;
  for (let i = 0, j = CONTUR_BUCURESTI.length - 1; i < CONTUR_BUCURESTI.length; j = i++) {
    const [xi, yi] = CONTUR_BUCURESTI[i];
    const [xj, yj] = CONTUR_BUCURESTI[j];
    const intersecteaza = (yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersecteaza) {
      inauntru = !inauntru;
    }
  }
  return inauntru;
}

let terenRecomandat = null;

function stergeRezultat() {
  terenRecomandat = null;
  stratRezultat.removeAll();
  zonaRezultat.hidden = true;
}

function afiseazaRezultat(rezultat) {
  const recomandat = rezultat.recomandat;
  stratRezultat.removeAll();
  (recomandat.rute_jucatori || []).forEach((ruta, i) => {
    if (!ruta) {
      return;
    }
    stratRezultat.add(new Graphic({
      geometry: { type: "polyline", paths: ruta.paths, spatialReference: { wkid: 4326 } },
      symbol: { type: "simple-line", color: CULORI_RUTE[i % CULORI_RUTE.length], width: 4, style: rezultat.plan_b ? "dash" : "solid" }
    }));
  });
  stratRezultat.add(new Graphic({
    geometry: { type: "point", longitude: recomandat.lon, latitude: recomandat.lat },
    symbol: { type: "simple-marker", style: "circle", color: [0, 0, 0, 0], size: 26, outline: { color: [38, 70, 83], width: 4 } }
  }));
  textTeren.textContent = "Teren recomandat: " + recomandat.nume;
  textTimp.textContent = "Timp maxim: " + recomandat.timp_maxim + " min | Suma: " + recomandat.suma + " min";
  listaTimpi.innerHTML = "";
  recomandat.timpi_jucatori.forEach((timp, i) => {
    const li = document.createElement("li");
    const culoare = document.createElement("span");
    culoare.className = "culoare-ruta";
    culoare.style.background = CULORI_RUTE[i % CULORI_RUTE.length];
    const text = document.createElement("span");
    text.textContent = "Jucator " + (i + 1) + ": " + timp + " min";
    li.appendChild(culoare);
    li.appendChild(text);
    listaTimpi.appendChild(li);
  });
  zonaRezultat.hidden = false;
  harta.goTo(stratRezultat.graphics.toArray()).catch(() => {});
}

function afiseazaLista() {
  lista.innerHTML = "";
  jucatori.forEach((jucator, index) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = "Jucator " + (index + 1) + ": " + jucator.eticheta;
    const btnSterge = document.createElement("button");
    btnSterge.type = "button";
    btnSterge.textContent = "Sterge";
    btnSterge.addEventListener("click", () => stergeJucator(jucator.id));
    li.appendChild(text);
    li.appendChild(btnSterge);
    lista.appendChild(li);
  });
}

function adaugaJucator(punct, eticheta) {
  if (jucatori.length >= MAX_JUCATORI) {
    afiseazaMesaj("Poti adauga cel mult " + MAX_JUCATORI + " jucatori.", true);
    return;
  }
  if (!inBucuresti(punct.longitude, punct.latitude)) {
    afiseazaMesaj("Locatia este in afara Bucurestiului.", true);
    return;
  }
  const id = urmatorulId++;
  const grafic = new Graphic({
    geometry: punct,
    symbol: simbolJucator(),
    attributes: { id: id, eticheta: eticheta }
  });
  stratJucatori.add(grafic);
  jucatori.push({ id: id, eticheta: eticheta, grafic: grafic });
  afiseazaLista();
  stergeRezultat();
  afiseazaMesaj("", false);
}

function stergeJucator(id) {
  const jucator = jucatori.find((j) => j.id === id);
  stratJucatori.remove(jucator.grafic);
  jucatori = jucatori.filter((j) => j.id !== id);
  afiseazaLista();
  stergeRezultat();
  afiseazaMesaj("", false);
}

btnClick.addEventListener("click", () => {
  modClick = !modClick;
  btnClick.textContent = modClick ? "Opreste adaugarea cu click" : "Adauga cu click pe harta";
  btnClick.classList.toggle("activ", modClick);
});

harta.addEventListener("arcgisViewClick", (event) => {
  if (!modClick) {
    return;
  }
  const punct = event.detail.mapPoint;
  adaugaJucator(punct, punct.latitude.toFixed(5) + ", " + punct.longitude.toFixed(5));
});

cautare.addEventListener("arcgisSelectResult", (event) => {
  const rezultat = event.detail.result;
  if (!rezultat) {
    return;
  }
  adaugaJucator(rezultat.feature.geometry, rezultat.name);
  cautare.clear();
});

function gasesteStratTerenuri() {
  return harta.map.layers.find((strat) => strat.url && strat.url.includes("terenuri_v2"));
}

function centrulGrupului() {
  const lat = jucatori.reduce((suma, j) => suma + j.grafic.geometry.latitude, 0) / jucatori.length;
  const lon = jucatori.reduce((suma, j) => suma + j.grafic.geometry.longitude, 0) / jucatori.length;
  return { lat: lat, lon: lon };
}

function distantaKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function cautaTerenuriApropiate(centru) {
  const strat = gasesteStratTerenuri();
  if (!strat) {
    throw new Error("stratul Terenuri nu este incarcat");
  }
  const interogare = strat.createQuery();
  interogare.geometry = new Point({ longitude: centru.lon, latitude: centru.lat });
  interogare.distance = RAZA_KM;
  interogare.units = "kilometers";
  interogare.spatialRelationship = "intersects";
  interogare.returnGeometry = true;
  interogare.outFields = ["id_teren", "nume", "jucatori_echipa"];
  interogare.outSpatialReference = { wkid: 4326 };
  const rezultat = await strat.queryFeatures(interogare);
  const terenuri = rezultat.features.map((f) => ({
    id_teren: f.attributes.id_teren,
    nume: f.attributes.nume,
    jucatori_echipa: f.attributes.jucatori_echipa,
    lat: f.geometry.latitude,
    lon: f.geometry.longitude,
    distanta: distantaKm(centru.lat, centru.lon, f.geometry.latitude, f.geometry.longitude)
  }));
  terenuri.sort((a, b) => a.distanta - b.distanta);
  return terenuri.slice(0, NUMAR_TERENURI);
}

modDeplasare.addEventListener("change", stergeRezultat);

btnCalculeaza.addEventListener("click", async () => {
  if (jucatori.length < MIN_JUCATORI) {
    afiseazaMesaj("Adauga cel putin " + MIN_JUCATORI + " jucatori.", true);
    return;
  }
  if (!citesteUtilizator()) {
    afiseazaMesaj("Autentifica-te ca sa folosesti Terenul potrivit.", true);
    return;
  }
  const centru = centrulGrupului();
  let terenuri;
  try {
    terenuri = await cautaTerenuriApropiate(centru);
  } catch (eroare) {
    afiseazaMesaj("Nu am putut citi terenurile: " + eroare.message, true);
    return;
  }
  if (terenuri.length === 0) {
    afiseazaMesaj("Niciun teren nu respecta filtrele in apropierea grupului.", true);
    return;
  }
  const date = {
    mod: modDeplasare.value,
    jucatori: jucatori.map((j) => ({
      lat: j.grafic.geometry.latitude,
      lon: j.grafic.geometry.longitude
    })),
    terenuri: terenuri.map((t) => ({
      id_teren: t.id_teren,
      nume: t.nume,
      lat: t.lat,
      lon: t.lon
    }))
  };
  btnCalculeaza.disabled = true;
  afiseazaMesaj("Se calculeaza rutele pentru " + jucatori.length + " jucatori si " + terenuri.length + " terenuri...", false);
  try {
    const rezultat = await cerereApi("/api/terenul-potrivit", "POST", date);
    afiseazaRezultat(rezultat);
    terenRecomandat = terenuri.find((t) => t.id_teren === rezultat.recomandat.id_teren);
    if (rezultat.plan_b) {
      afiseazaMesaj("Rutarea ArcGIS nu a raspuns. Timpii sunt estimati din distanta in linie dreapta.", true);
    } else {
      afiseazaMesaj("", false);
    }
  } catch (eroare) {
    stergeRezultat();
    afiseazaMesaj(eroare.message, true);
  } finally {
    btnCalculeaza.disabled = false;
  }
});

btnMeciAici.addEventListener("click", () => {
  if (!terenRecomandat) {
    return;
  }
  deschideFormularMeci({
    id_teren: terenRecomandat.id_teren,
    nume: terenRecomandat.nume,
    jucatori_echipa: terenRecomandat.jucatori_echipa
  });
});
