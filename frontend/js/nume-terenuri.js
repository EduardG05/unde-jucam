// Numele terenurilor dupa id_teren. In MySQL avem doar id_teren, numele sunt in stratul ArcGIS.
// Folosim direct serviciul REST cu cheia din config.js (si nu FeatureLayer), ca ArcGIS
// sa nu deschida niciodata fereastra lui de login peste ferestrele noastre.
const URL_STRAT = "https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0/query";
const numeTerenuri = new Map();

// Afla numele terenurilor care lipsesc, cu o singura cerere catre ArcGIS
export async function incarcaNumeTerenuri(idTerenuri) {
  const lipsa = [...new Set(idTerenuri)].filter((id) => !numeTerenuri.has(id));
  const cheie = window.esriConfig && window.esriConfig.apiKey;
  if (lipsa.length === 0 || !cheie) {
    return;
  }
  try {
    const parametri = new URLSearchParams({
      where: "id_teren IN (" + lipsa.join(",") + ")",
      outFields: "id_teren,nume",
      returnGeometry: "false",
      f: "json",
      token: cheie
    });
    const raspuns = await fetch(URL_STRAT, { method: "POST", body: parametri });
    const date = await raspuns.json();
    for (const teren of date.features || []) {
      numeTerenuri.set(teren.attributes.id_teren, teren.attributes.nume);
    }
  } catch {
    // Daca ArcGIS nu raspunde, se afiseaza doar numarul terenului
  }
}

export function numeTeren(idTeren) {
  return numeTerenuri.get(idTeren) || "Terenul " + idTeren;
}

// "2026-12-20 19:00:00" -> "20.12.2026, ora 19:00"
export function formateazaData(text) {
  const [zi, ora] = text.split(" ");
  const [an, luna, ziua] = zi.split("-");
  return ziua + "." + luna + "." + an + ", ora " + ora.slice(0, 5);
}
