Date - stratul "Terenuri"
Fisier	Ce contine
overpass.txt	interogarile Overpass Turbo folosite pentru datele initiale
terenuri_osm.geojson	exportul brut din OpenStreetMap (89 de terenuri)
sectoare.geojson	limitele sectoarelor 1 - 6, folosite pentru campul sector
terenuri_completat.xlsx	datele curatate si completate (foaia Terenuri) + terenurile eliminate si motivul (foaia Sterse)
terenuri_v2.geojson	varianta finala (28 de terenuri), urcata in ArcGIS ca strat privat "Terenuri"

Cum s-au obtinut datele:

Export din OpenStreetMap cu Overpass Turbo (overpass.txt).
Calculul sectorului pentru fiecare teren (punct in poligon) si gruparea terenurilor aflate la mai putin de 120 m in aceeasi baza.
Verificarea fiecarei baze pe Google Maps si pe site-urile lor: nume, adresa, telefon, pret, nocturna, acoperire iarna.
Eliminarea terenurilor private, a celor de la scoli fara inchiriere si a celor fara informatii.
Exportul in GeoJSON si publicarea in ArcGIS (campurile acoperit_iarna, nocturna si gratuit au domeniu 0 = Nu, 1 = Da).

Stratul publicat: https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0 (privat, se acceseaza doar cu cheia API).
