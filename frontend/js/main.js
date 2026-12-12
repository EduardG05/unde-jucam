import { sablonPopup } from "./popup.js";
const harta = document.querySelector("#harta");
const filtruJucatori = document.querySelector("#filtru-jucatori");
const filtruSector = document.querySelector("#filtru-sector");
const filtruPret = document.querySelector("#filtru-pret");
const filtruBalon = document.querySelector("#filtru-balon");
const filtruNocturna = document.querySelector("#filtru-nocturna");
const filtruGratuit = document.querySelector("#filtru-gratuit");
const btnReseteaza = document.querySelector("#btn-reseteaza");
const mesajFiltre = document.querySelector("#mesaj-filtre");

const FeatureLayer = await $arcgis.import("@arcgis/core/layers/FeatureLayer.js");

await harta.viewOnReady();

function simbolTeren(culoare) {
  return {
    type: "simple-marker",
    style: "circle",
    color: culoare,
    size: 11,
    outline: { color: [255, 255, 255], width: 1.5 }
  };
}

const terenuri = new FeatureLayer({
  url: "https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0",
  title: "Terenuri",
  outFields: ["*"],
  popupTemplate: sablonPopup,
  renderer: {
    type: "unique-value",
    field: "gratuit",
    legendOptions: { title: "Acces" },
    uniqueValueInfos: [
      { value: 1, label: "Gratuit", symbol: simbolTeren([42, 157, 143]) },
      { value: 0, label: "Cu plata", symbol: simbolTeren([233, 161, 59]) }
    ]
  }
});

harta.map.add(terenuri);

function construiesteExpresia() {
  const conditii = [];
  if (filtruJucatori.value !== "") {
    conditii.push("jucatori_echipa = " + Number(filtruJucatori.value));
  }
  if (filtruSector.value !== "") {
    conditii.push("sector = " + Number(filtruSector.value));
  }
  const pretMaxim = Number(filtruPret.value);
  if (filtruPret.value !== "" && pretMaxim >= 0) {
    conditii.push("pret_ora <= " + pretMaxim);
  }
  if (filtruBalon.checked) {
    conditii.push("acoperit_iarna = 1");
  }
  if (filtruNocturna.checked) {
    conditii.push("nocturna = 1");
  }
  if (filtruGratuit.checked) {
    conditii.push("gratuit = 1");
  }
  return conditii.join(" AND ");
}

async function aplicaFiltrele() {
  terenuri.definitionExpression = construiesteExpresia();
  const numar = await terenuri.queryFeatureCount();
  if (numar === 0) {
    mesajFiltre.textContent = "Niciun teren nu respecta filtrele.";
  } else {
    mesajFiltre.textContent = numar + " terenuri afisate.";
  }
}

function reseteazaFiltrele() {
  filtruJucatori.value = "";
  filtruSector.value = "";
  filtruPret.value = "";
  filtruBalon.checked = false;
  filtruNocturna.checked = false;
  filtruGratuit.checked = false;
  aplicaFiltrele();
}

[filtruJucatori, filtruSector, filtruBalon, filtruNocturna, filtruGratuit].forEach((element) => {
  element.addEventListener("change", aplicaFiltrele);
});
filtruPret.addEventListener("input", aplicaFiltrele);
btnReseteaza.addEventListener("click", reseteazaFiltrele);

aplicaFiltrele();
