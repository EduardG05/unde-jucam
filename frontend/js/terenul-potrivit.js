const harta = document.querySelector("#harta");
const cautare = document.querySelector("#cautare-jucator");
const lista = document.querySelector("#lista-jucatori");
const btnClick = document.querySelector("#btn-click");
const btnCalculeaza = document.querySelector("#btn-calculeaza");
const modDeplasare = document.querySelector("#mod-deplasare");
const mesaj = document.querySelector("#mesaj-tp");

const [Graphic, GraphicsLayer] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js"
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
  const id = urmatorulId++;
  const grafic = new Graphic({
    geometry: punct,
    symbol: simbolJucator(),
    attributes: { id: id, eticheta: eticheta }
  });
  stratJucatori.add(grafic);
  jucatori.push({ id: id, eticheta: eticheta, grafic: grafic });
  afiseazaLista();
}

function stergeJucator(id) {
  const jucator = jucatori.find((j) => j.id === id);
  stratJucatori.remove(jucator.grafic);
  jucatori = jucatori.filter((j) => j.id !== id);
  afiseazaLista();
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

btnCalculeaza.addEventListener("click", () => {
  const date = {
    mod: modDeplasare.value,
    jucatori: jucatori.map((j) => ({
      lat: j.grafic.geometry.latitude,
      lon: j.grafic.geometry.longitude
    }))
  };
  console.log(date);
  mesaj.textContent = jucatori.length + " jucatori adaugati.";
});
