import { cerereApi, citesteUtilizator } from "./api.js";

const dialog = document.querySelector("#dialog-meci");
const textTeren = document.querySelector("#meci-teren");
const form = document.querySelector("#form-meci");
const campData = document.querySelector("#meci-data");
const campLocuri = document.querySelector("#meci-locuri");
const campNivel = document.querySelector("#meci-nivel");
const campDescriere = document.querySelector("#meci-descriere");
const btnCreeaza = document.querySelector("#btn-creeaza-meci");
const btnRenunta = document.querySelector("#btn-renunta-meci");
const zonaNeautentificat = document.querySelector("#meci-neautentificat");
const btnLogin = document.querySelector("#btn-meci-login");
const zonaCreat = document.querySelector("#meci-creat");
const textCreat = document.querySelector("#text-meci-creat");
const btnInchide = document.querySelector("#btn-inchide-meci");
const mesaj = document.querySelector("#mesaj-meci");

let terenCurent = null;

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function acumLocal() {
  const acum = new Date();
  acum.setMinutes(acum.getMinutes() - acum.getTimezoneOffset());
  return acum.toISOString().slice(0, 16);
}

function formateazaData(text) {
  const [zi, ora] = text.split(" ");
  const [an, luna, ziua] = zi.split("-");
  return ziua + "." + luna + "." + an + ", ora " + ora.slice(0, 5);
}

export function deschideFormularMeci(teren) {
  terenCurent = teren;
  textTeren.textContent = "Teren: " + teren.nume;
  form.reset();
  campNivel.value = "mediu";
  campLocuri.value = teren.jucatori_echipa ? teren.jucatori_echipa * 2 : 10;
  campData.min = acumLocal();
  afiseazaMesaj("", false);
  zonaCreat.hidden = true;
  const conectat = citesteUtilizator() !== null;
  form.hidden = !conectat;
  zonaNeautentificat.hidden = conectat;
  dialog.showModal();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  btnCreeaza.disabled = true;
  try {
    const meci = await cerereApi("/api/meciuri", "POST", {
      id_teren: terenCurent.id_teren,
      data_ora: campData.value,
      locuri_totale: Number(campLocuri.value),
      nivel: campNivel.value,
      descriere: campDescriere.value.trim() || undefined
    });
    form.hidden = true;
    zonaCreat.hidden = false;
    afiseazaMesaj("", false);
    textCreat.textContent = "Meciul de pe " + terenCurent.nume + " din " + formateazaData(meci.data_ora)
      + " a fost creat. Esti inscris automat (1 din " + meci.locuri_totale + " locuri).";
  } catch (eroare) {
    afiseazaMesaj(eroare.message, true);
  } finally {
    btnCreeaza.disabled = false;
  }
});

btnRenunta.addEventListener("click", () => dialog.close());
btnInchide.addEventListener("click", () => dialog.close());

btnLogin.addEventListener("click", (event) => {
  event.stopPropagation();
  dialog.close();
  document.querySelector("#btn-meniu-cont").click();
});
