const URL_ROUTE = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/solve";
const URL_MODURI = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/retrieveTravelModes";
const CERERI_SIMULTANE = 10;

let modPeJos = null;

function cheieArcgis() {
  const cheie = process.env.ARCGIS_API_KEY;
  if (!cheie) {
    throw new Error("Lipseste ARCGIS_API_KEY din .env");
  }
  return cheie;
}

async function obtineModPeJos() {
  if (modPeJos) {
    return modPeJos;
  }
  const params = new URLSearchParams({ f: "json", token: cheieArcgis() });
  const raspuns = await fetch(URL_MODURI + "?" + params.toString());
  const date = await raspuns.json();
  if (date.error) {
    throw new Error("ArcGIS: " + date.error.message);
  }
  const mod = date.supportedTravelModes.find((m) => m.name === "Walking Time");
  if (!mod) {
    throw new Error("Modul de deplasare pe jos nu a fost gasit");
  }
  modPeJos = JSON.stringify(mod);
  return modPeJos;
}

async function timpRuta(jucator, teren, mod, modJson) {
  const params = new URLSearchParams({
    f: "json",
    token: cheieArcgis(),
    stops: jucator.lon + "," + jucator.lat + ";" + teren.lon + "," + teren.lat,
    returnDirections: "false",
    outSR: "4326"
  });
  if (modJson) {
    params.append("travelMode", modJson);
  }
  const raspuns = await fetch(URL_ROUTE, { method: "POST", body: params });
  const date = await raspuns.json();
  if (date.error) {
    throw new Error("ArcGIS: " + date.error.message);
  }
  if (!date.routes || date.routes.features.length === 0) {
    throw new Error("ArcGIS nu a gasit ruta pana la terenul " + teren.id_teren);
  }
  const ruta = date.routes.features[0];
  const timp = mod === "pe_jos"
    ? ruta.attributes.Total_WalkTime ?? ruta.attributes.Total_TravelTime
    : ruta.attributes.Total_TravelTime;
  return { timp: timp, geometrie: ruta.geometry };
}

async function calculeazaTimpiSiRute(jucatori, terenuri, mod) {
  const modJson = mod === "pe_jos" ? await obtineModPeJos() : null;
  const perechi = [];
  jucatori.forEach((jucator, i) => {
    terenuri.forEach((teren, k) => {
      perechi.push({ i: i, k: k, jucator: jucator, teren: teren });
    });
  });
  const timpi = jucatori.map(() => terenuri.map(() => null));
  const rute = jucatori.map(() => terenuri.map(() => null));
  for (let start = 0; start < perechi.length; start += CERERI_SIMULTANE) {
    const grup = perechi.slice(start, start + CERERI_SIMULTANE);
    const rezultate = await Promise.all(grup.map((p) => timpRuta(p.jucator, p.teren, mod, modJson)));
    grup.forEach((p, index) => {
      timpi[p.i][p.k] = rezultate[index].timp;
      rute[p.i][p.k] = rezultate[index].geometrie;
    });
  }
  return { timpi: timpi, rute: rute };
}

async function calculeazaTimpi(jucatori, terenuri, mod) {
  const rezultat = await calculeazaTimpiSiRute(jucatori, terenuri, mod);
  return rezultat.timpi;
}

module.exports = { calculeazaTimpi, calculeazaTimpiSiRute };
