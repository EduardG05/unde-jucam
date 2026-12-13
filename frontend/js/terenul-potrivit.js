import { CONTUR_BUCURESTI } from "./contur-bucuresti.js";

const harta = document.querySelector("#harta");
const cautare = document.querySelector("#cautare-jucator");
const lista = document.querySelector("#lista-jucatori");
const btnClick = document.querySelector("#btn-click");
const btnCalculeaza = document.querySelector("#btn-calculeaza");
const modDeplasare = document.querySelector("#mod-deplasare");
const mesaj = document.querySelector("#mesaj-tp");

const MIN_JUCATORI = 2;
const MAX_JUCATORI = 10;
const NUMAR_TERENURI = 8;
const RAZA_KM = 20;

const [Graphic, GraphicsLayer, Point] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/geometry/Point.js"
]);

await harta.viewOnReady();

const stratJucatori = new GraphicsLayer({ title: "Jucatori" });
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
  afiseazaMesaj("", false);
}

function stergeJucator(id) {
  const jucator = jucatori.find((j) => j.id === id);
  stratJucatori.remove(jucator.grafic);
  jucatori = jucatori.filter((j) => j.id !== id);
  afiseazaLista();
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
  interogare.outFields = ["id_teren", "nume"];
  interogare.outSpatialReference = { wkid: 4326 };
  const rezultat = await strat.queryFeatures(interogare);
  const terenuri = rezultat.features.map((f) => ({
    id_teren: f.attributes.id_teren,
    nume: f.attributes.nume,
    lat: f.geometry.latitude,
    lon: f.geometry.longitude,
    distanta: distantaKm(centru.lat, centru.lon, f.geometry.latitude, f.geometry.longitude)
  }));
  terenuri.sort((a, b) => a.distanta - b.distanta);
  return terenuri.slice(0, NUMAR_TERENURI);
}

btnCalculeaza.addEventListener("click", async () => {
  if (jucatori.length < MIN_JUCATORI) {
    afiseazaMesaj("Adauga cel putin " + MIN_JUCATORI + " jucatori.", true);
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
  console.log(date);
  console.table(terenuri.map((t) => ({ nume: t.nume, distanta_km: t.distanta.toFixed(2) })));
  afiseazaMesaj(terenuri.length + " terenuri candidate pentru " + jucatori.length + " jucatori.", false);
});
