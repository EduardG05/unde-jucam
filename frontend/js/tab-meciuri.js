import { cerereApi, citesteUtilizator } from "./api.js";
import { deschideFormularRecenzie } from "./recenzie.js";

const harta = document.querySelector("#harta");
const panou = document.querySelector("#panou-meciuri");
const titlu = document.querySelector("#meciuri-titlu");
const textNota = document.querySelector("#meciuri-nota");
const listaMeciuri = document.querySelector("#lista-meciuri");
const listaRecenzii = document.querySelector("#lista-recenzii");
const btnRecenzie = document.querySelector("#btn-recenzie-teren");
const btnInchide = document.querySelector("#btn-inchide-meciuri");
const mesaj = document.querySelector("#mesaj-meciuri");

const reactiveUtils = await $arcgis.import("@arcgis/core/core/reactiveUtils.js");

await harta.viewOnReady();

let terenCurent = null;

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function formateazaData(text) {
  const [zi, ora] = text.split(" ");
  const [an, luna, ziua] = zi.split("-");
  return ziua + "." + luna + "." + an + ", ora " + ora.slice(0, 5);
}

function adaugaText(parinte, eticheta, text, clasa) {
  const element = document.createElement(eticheta);
  element.textContent = text;
  if (clasa) {
    element.className = clasa;
  }
  parinte.appendChild(element);
  return element;
}

function adaugaButon(parinte, text, actiune) {
  const buton = document.createElement("button");
  buton.type = "button";
  buton.textContent = text;
  buton.addEventListener("click", async () => {
    buton.disabled = true;
    try {
      const rezultat = await actiune();
      if (rezultat === false) {
        buton.disabled = false;
      }
    } catch (eroare) {
      afiseazaMesaj(eroare.message, true);
      buton.disabled = false;
    }
  });
  parinte.appendChild(buton);
}

function afiseazaMeciuri(meciuri, iduriInscris, utilizator) {
  listaMeciuri.innerHTML = "";
  if (meciuri.length === 0) {
    adaugaText(listaMeciuri, "li", "Niciun meci deschis la acest teren.", "gol");
    return;
  }
  meciuri.forEach((meci) => {
    const li = document.createElement("li");
    adaugaText(li, "strong", formateazaData(meci.data_ora) + " - nivel " + meci.nivel);
    adaugaText(li, "span", "Locuri libere: " + meci.locuri_libere + " din " + meci.locuri_totale + " | Organizator: " + meci.organizator);
    if (meci.descriere) {
      adaugaText(li, "span", meci.descriere, "descriere");
    }
    const butoane = document.createElement("div");
    butoane.className = "butoane-meci";
    if (!utilizator) {
      adaugaText(butoane, "span", "Autentifica-te ca sa te inscrii.", "info");
    } else {
      const esteOrganizator = meci.id_organizator === utilizator.id_utilizator;
      const esteAdmin = utilizator.rol === "administrator";
      if (esteOrganizator) {
        adaugaText(butoane, "span", "Esti organizatorul.", "info");
      } else if (iduriInscris.has(meci.id_meci)) {
        adaugaButon(butoane, "Retrage-te", async () => {
          await cerereApi("/api/meciuri/" + meci.id_meci + "/participari", "DELETE");
          await incarca("Te-ai retras din meci.");
        });
      } else if (meci.locuri_libere > 0) {
        adaugaButon(butoane, "Inscrie-te", async () => {
          await cerereApi("/api/meciuri/" + meci.id_meci + "/participari", "POST");
          await incarca("Te-ai inscris la meci.");
        });
      } else {
        adaugaText(butoane, "span", "Meciul este plin.", "info");
      }
      if (esteOrganizator || esteAdmin) {
        adaugaButon(butoane, "Anuleaza meciul", async () => {
          if (!confirm("Sigur vrei sa anulezi meciul din " + formateazaData(meci.data_ora) + "?")) {
            return false;
          }
          await cerereApi("/api/meciuri/" + meci.id_meci + "/anulare", "PATCH");
          await incarca("Meciul a fost anulat.");
        });
      }
    }
    li.appendChild(butoane);
    listaMeciuri.appendChild(li);
  });
}

function afiseazaRecenzii(date) {
  textNota.textContent = date.numar_recenzii > 0
    ? "Nota medie: " + date.nota_medie + " (" + date.numar_recenzii + " recenzii)"
    : "Nota medie: nicio recenzie inca";
  listaRecenzii.innerHTML = "";
  if (date.recenzii.length === 0) {
    adaugaText(listaRecenzii, "li", "Nicio recenzie la acest teren.", "gol");
    return;
  }
  date.recenzii.forEach((recenzie) => {
    const li = document.createElement("li");
    adaugaText(li, "strong", "Nota " + recenzie.nota + " - " + recenzie.autor);
    if (recenzie.comentariu) {
      adaugaText(li, "span", recenzie.comentariu);
    }
    listaRecenzii.appendChild(li);
  });
}

async function incarca(textSucces) {
  if (!terenCurent) {
    return;
  }
  const utilizator = citesteUtilizator();
  const id = terenCurent.id_teren;
  try {
    const [meciuri, recenzii, aleMele] = await Promise.all([
      cerereApi("/api/meciuri?id_teren=" + id, "GET"),
      cerereApi("/api/terenuri/" + id + "/recenzii", "GET"),
      utilizator ? cerereApi("/api/meciuri/ale-mele", "GET") : Promise.resolve([])
    ]);
    afiseazaMeciuri(meciuri, new Set(aleMele.map((m) => m.id_meci)), utilizator);
    afiseazaRecenzii(recenzii);
    afiseazaMesaj(textSucces || "", false);
  } catch (eroare) {
    afiseazaMesaj(eroare.message, true);
  }
}

export async function afiseazaMeciurileTerenului(teren) {
  terenCurent = teren;
  titlu.textContent = "Meciuri - " + teren.nume;
  textNota.textContent = "";
  listaMeciuri.innerHTML = "";
  listaRecenzii.innerHTML = "";
  afiseazaMesaj("Se incarca...", false);
  panou.hidden = false;
  await incarca();
}

function terenDinPopup(grafic) {
  return {
    id_teren: grafic.attributes.id_teren,
    nume: grafic.attributes.nume,
    jucatori_echipa: grafic.attributes.jucatori_echipa
  };
}

function trateazaActiunea(idActiune, grafic) {
  if (!grafic) {
    return;
  }
  if (idActiune === "vezi-meciuri") {
    afiseazaMeciurileTerenului(terenDinPopup(grafic));
  } else if (idActiune === "recenzie") {
    deschideFormularRecenzie(terenDinPopup(grafic));
  }
}

reactiveUtils.on(() => harta.popupElement, "arcgisTriggerAction", (event) => {
  trateazaActiunea(event.detail.action.id, harta.popupElement.selectedFeature);
});

reactiveUtils.on(() => harta.view.popup, "trigger-action", (event) => {
  trateazaActiunea(event.action.id, harta.popup.selectedFeature);
});

btnRecenzie.addEventListener("click", () => {
  if (terenCurent) {
    deschideFormularRecenzie(terenCurent);
  }
});

btnInchide.addEventListener("click", () => {
  panou.hidden = true;
  terenCurent = null;
});

document.addEventListener("recenzie-salvata", () => incarca());
document.addEventListener("sesiune-schimbata", () => incarca());
