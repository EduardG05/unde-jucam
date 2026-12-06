const harta = document.querySelector("arcgis-map");
const FeatureLayer = await $arcgis.import("@arcgis/core/layers/FeatureLayer.js");

await harta.viewOnReady();

const terenuri = new FeatureLayer({
  url: "https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0",
  outFields: ["*"]
});

harta.map.add(terenuri);