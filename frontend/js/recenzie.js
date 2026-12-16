import { cerereApi, citesteUtilizator } from "./api.js";

const dialog = document.querySelector("#dialog-recenzie");
const textTeren = document.querySelector("#recenzie-teren");
const form = document.querySelector("#form-recenzie");
const campComentariu = document.querySelector("#recenzie-comentariu");
const btnTrimite = document.querySelector("#btn-trimite-recenzie");
const btnRenunta = document.querySelector("#btn-renunta-recenzie");
const zonaNeautentificat = document.querySelector("#recenzie-neautentificat");
const btnLogin = document.querySelector("#btn-recenzie-login");
const zonaTrimisa = document.querySelector("#recenzie-trimisa");
const textTrimisa = document.querySelector("#text-recenzie-trimisa");
const btnInchide = document.querySelector("#btn-inchide-recenzie");
const mesaj = document.querySelector("#mesaj-recenzie");

let terenCurent = null;

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

export function deschideFormularRecenzie(teren) {
  terenCurent = teren;
  textTeren.textContent = "Teren: " + teren.nume;
  form.reset();
  afiseazaMesaj("", false);
  zonaTrimisa.hidden = true;
  const conectat = citesteUtilizator() !== null;
  form.hidden = !conectat;
  zonaNeautentificat.hidden = conectat;
  dialog.showModal();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const notaAleasa = form.querySelector("input[name='nota']:checked");
  if (!notaAleasa) {
    afiseazaMesaj("Alege o nota de la 1 la 5.", true);
    return;
  }
  btnTrimite.disabled = true;
  try {
    const recenzie = await cerereApi("/api/terenuri/" + terenCurent.id_teren + "/recenzii", "POST", {
      nota: Number(notaAleasa.value),
      comentariu: campComentariu.value.trim() || undefined
    });
    form.hidden = true;
    zonaTrimisa.hidden = false;
    afiseazaMesaj("", false);
    textTrimisa.textContent = "Multumim! Recenzia ta pentru " + terenCurent.nume + " (nota " + recenzie.nota + ") a fost salvata.";
    document.dispatchEvent(new CustomEvent("recenzie-salvata", { detail: { id_teren: terenCurent.id_teren } }));
  } catch (eroare) {
    afiseazaMesaj(eroare.message, true);
  } finally {
    btnTrimite.disabled = false;
  }
});

form.addEventListener("change", () => afiseazaMesaj("", false));

btnRenunta.addEventListener("click", () => dialog.close());
btnInchide.addEventListener("click", () => dialog.close());

btnLogin.addEventListener("click", (event) => {
  event.stopPropagation();
  dialog.close();
  document.querySelector("#btn-meniu-cont").click();
});