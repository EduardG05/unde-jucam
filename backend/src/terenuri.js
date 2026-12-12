// Verificarea terenurilor in stratul "Terenuri" din ArcGIS Online.
// Terenurile nu sunt in MySQL, asa ca inainte sa salvam un meci sau o recenzie
// intrebam stratul daca exista un teren cu acel id_teren.
const URL_STRAT = 'https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0/query';

// Tinem minte terenurile deja verificate, ca sa nu intrebam ArcGIS de fiecare data
const terenuriVerificate = new Set();

async function terenExista(idTeren) {
  if (terenuriVerificate.has(idTeren)) {
    return true;
  }

  const parametri = new URLSearchParams({
    where: `id_teren = ${Number(idTeren)}`,
    returnCountOnly: 'true',
    f: 'json',
  });
  if (process.env.ARCGIS_API_KEY) {
    parametri.set('token', process.env.ARCGIS_API_KEY);
  }

  // Trimitem cererea prin POST, ca cheia sa nu apara in adresa
  const raspuns = await fetch(URL_STRAT, { method: 'POST', body: parametri });
  const date = await raspuns.json();
  if (date.error) {
    throw new Error('ArcGIS: ' + date.error.message);
  }

  if (date.count > 0) {
    terenuriVerificate.add(idTeren);
    return true;
  }
  return false;
}

module.exports = { terenExista };
