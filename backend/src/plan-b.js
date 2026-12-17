const RAZA_PAMANT_KM = 6371;
const FACTOR_OCOL = 1.3;
const VITEZE_KMH = { masina: 20, pe_jos: 5 };

function distantaKm(a, b) {
  const rad = (grade) => grade * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAZA_PAMANT_KM * Math.asin(Math.sqrt(h));
}

function calculeazaTimpiLinieDreapta(jucatori, terenuri, mod) {
  const viteza = VITEZE_KMH[mod];
  const timpi = jucatori.map((j) => terenuri.map((t) => {
    return distantaKm(j, t) * FACTOR_OCOL / viteza * 60;
  }));
  const rute = jucatori.map((j) => terenuri.map((t) => ({
    paths: [[[j.lon, j.lat], [t.lon, t.lat]]],
    spatialReference: { wkid: 4326 }
  })));
  return { timpi: timpi, rute: rute };
}

module.exports = { calculeazaTimpiLinieDreapta };
