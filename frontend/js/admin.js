import { cerereApi, citesteUtilizator } from "./api.js";
import { incarcaNumeTerenuri, numeTeren, formateazaData } from "./nume-terenuri.js";

const btnMeniu = document.querySelector("#meniu-admin");
const dialog = document.querySelector("#dialog-admin");
const tabRecenzii = document.querySelector("#tab-admin-recenzii");
const tabMeciuri = document.querySelector("#tab-admin-meciuri");
const lista = document.querySelector("#lista-admin");
const mesaj = document.querySelector("#mesaj-admin");
const btnInchide = document.querySelector("#btn-inchide-admin");

let sectiune = "recenzii";

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function stele(nota) {
  return "★".repeat(nota) + "☆".repeat(5 - nota);
}

// Un buton care trimite o cerere catre server si apoi reincarca lista
function butonActiune(text, intrebare, cale) {
  const buton = document.createElement("button");
  buton.type = "button";
  buton.textContent = text;
  buton.addEventListener("click", async () => {
    if (intrebare && !confirm(intrebare)) {
      return;
    }
    buton.disabled = true;
    try {
      await cerereApi(cale, "PATCH");
      await incarcaSectiunea();
    } catch (eroare) {
      afiseazaMesaj(eroare.message, true);
      buton.disabled = false;
    }
  });
  return buton;
}

function element(titluText, etichetaText, randuri, buton, inactiv) {
  const li = document.createElement("li");
  li.className = "element-admin";
  if (inactiv) {
    li.classList.add("inactiv");
  }
  const antet = document.createElement("div");
  antet.className = "meci-antet";
  const titlu = document.createElement("strong");
  titlu.textContent = titluText;
  const eticheta = document.createElement("span");
  eticheta.className = "meci-eticheta";
  eticheta.textContent = etichetaText;
  antet.append(titlu, eticheta);
  li.append(antet);
  for (const rand of randuri) {
    if (rand) {
      const p = document.createElement("p");
      p.textContent = rand;
      li.append(p);
    }
  }
  li.append(buton);
  return li;
}

function construiesteRecenzia(recenzie) {
  const buton = recenzie.ascunsa
    ? butonActiune("Afiseaza din nou", null, "/api/recenzii/" + recenzie.id_recenzie + "/afisare")
    : butonActiune("Ascunde", "Ascunzi recenzia lui " + recenzie.autor + "?", "/api/recenzii/" + recenzie.id_recenzie + "/ascundere");
  return element(
    numeTeren(recenzie.id_teren),
    recenzie.ascunsa ? "Ascunsa" : "Vizibila",
    [
      stele(recenzie.nota) + " · " + recenzie.autor + " (" + recenzie.email_autor + ") · " + formateazaData(recenzie.data_creare),
      recenzie.comentariu ? "„" + recenzie.comentariu + "”" : null
    ],
    buton,
    recenzie.ascunsa
  );
}

function construiesteMeciul(meci) {
  return element(
    numeTeren(meci.id_teren),
    meci.locuri_ocupate + " / " + meci.locuri_totale,
    [
      formateazaData(meci.data_ora) + " · nivel " + meci.nivel + " · organizator: " + meci.organizator,
      meci.descriere ? "„" + meci.descriere + "”" : null
    ],
    butonActiune("Anuleaza", "Anulezi meciul organizat de " + meci.organizator + "?", "/api/meciuri/" + meci.id_meci + "/anulare"),
    false
  );
}

async function incarcaSectiunea() {
  afiseazaMesaj("Se incarca...", false);
  try {
    if (sectiune === "recenzii") {
      const recenzii = await cerereApi("/api/recenzii", "GET");
      await incarcaNumeTerenuri(recenzii.map((r) => r.id_teren));
      lista.replaceChildren(...recenzii.map(construiesteRecenzia));
      afiseazaMesaj(recenzii.length === 0 ? "Nu exista recenzii." : "", false);
    } else {
      const meciuri = await cerereApi("/api/meciuri/toate", "GET");
      await incarcaNumeTerenuri(meciuri.map((m) => m.id_teren));
      lista.replaceChildren(...meciuri.map(construiesteMeciul));
      afiseazaMesaj(meciuri.length === 0 ? "Nu exista meciuri deschise." : "", false);
    }
  } catch (eroare) {
    lista.replaceChildren();
    afiseazaMesaj(eroare.message, true);
  }
}

function alegeSectiunea(nume) {
  sectiune = nume;
  tabRecenzii.classList.toggle("activ", nume === "recenzii");
  tabMeciuri.classList.toggle("activ", nume === "meciuri");
  lista.replaceChildren();
  incarcaSectiunea();
}

btnMeniu.addEventListener("click", () => {
  const utilizator = citesteUtilizator();
  if (!utilizator || utilizator.rol !== "administrator") {
    return;
  }
  dialog.showModal();
  alegeSectiunea("recenzii");
});

tabRecenzii.addEventListener("click", () => alegeSectiunea("recenzii"));
tabMeciuri.addEventListener("click", () => alegeSectiunea("meciuri"));
btnInchide.addEventListener("click", () => dialog.close());
