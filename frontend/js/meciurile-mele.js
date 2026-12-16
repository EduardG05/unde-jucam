import { cerereApi, citesteUtilizator } from "./api.js";
import { incarcaNumeTerenuri, numeTeren, formateazaData } from "./nume-terenuri.js";

const btnMeniu = document.querySelector("#meniu-meciuri");
const dialog = document.querySelector("#dialog-meciurile-mele");
const lista = document.querySelector("#lista-meciurile-mele");
const mesaj = document.querySelector("#mesaj-meciurile-mele");
const btnInchide = document.querySelector("#btn-inchide-meciurile-mele");

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

// Ce se poate face cu un meci: anulare (organizator) sau retragere (participant)
function actiuneMeci(meci) {
  if (meci.status === "anulat" || meci.trecut) {
    return null;
  }
  if (meci.esti_organizator) {
    return { text: "Anuleaza", intrebare: "Sigur anulezi meciul?", cale: "/api/meciuri/" + meci.id_meci + "/anulare", metoda: "PATCH" };
  }
  return { text: "Retrage-te", intrebare: "Sigur te retragi din meci?", cale: "/api/meciuri/" + meci.id_meci + "/participari", metoda: "DELETE" };
}

function eticheta(meci) {
  if (meci.status === "anulat") {
    return "Anulat";
  }
  if (meci.trecut) {
    return "S-a jucat";
  }
  return meci.esti_organizator ? "Organizezi" : "Inscris";
}

function construiesteMeci(meci) {
  const element = document.createElement("li");
  element.className = "meci-al-meu";
  if (meci.status === "anulat" || meci.trecut) {
    element.classList.add("inactiv");
  }

  const antet = document.createElement("div");
  antet.className = "meci-antet";
  const titlu = document.createElement("strong");
  titlu.textContent = numeTeren(meci.id_teren);
  const stare = document.createElement("span");
  stare.className = "meci-eticheta";
  stare.textContent = eticheta(meci);
  antet.append(titlu, stare);

  const detalii = document.createElement("p");
  detalii.textContent = formateazaData(meci.data_ora) + " · nivel " + meci.nivel
    + " · " + meci.locuri_ocupate + " din " + meci.locuri_totale + " locuri"
    + (meci.esti_organizator ? "" : " · organizator: " + meci.organizator);
  element.append(antet, detalii);

  if (meci.descriere) {
    const descriere = document.createElement("p");
    descriere.className = "meci-descriere";
    descriere.textContent = meci.descriere;
    element.append(descriere);
  }

  const actiune = actiuneMeci(meci);
  if (actiune) {
    const buton = document.createElement("button");
    buton.type = "button";
    buton.textContent = actiune.text;
    buton.addEventListener("click", async () => {
      if (!confirm(actiune.intrebare)) {
        return;
      }
      buton.disabled = true;
      try {
        await cerereApi(actiune.cale, actiune.metoda);
        await incarcaMeciurile();
      } catch (eroare) {
        afiseazaMesaj(eroare.message, true);
        buton.disabled = false;
      }
    });
    element.append(buton);
  }
  return element;
}

async function incarcaMeciurile() {
  afiseazaMesaj("Se incarca...", false);
  try {
    const meciuri = await cerereApi("/api/meciuri/ale-mele", "GET");
    await incarcaNumeTerenuri([...new Set(meciuri.map((m) => m.id_teren))]);

    // Intai meciurile care urmeaza, apoi cele trecute sau anulate
    const active = meciuri.filter((m) => m.status === "deschis" && !m.trecut);
    const inactive = meciuri.filter((m) => m.status !== "deschis" || m.trecut).reverse();

    lista.replaceChildren(...active.map(construiesteMeci), ...inactive.map(construiesteMeci));
    afiseazaMesaj(meciuri.length === 0 ? "Nu esti inscris la niciun meci." : "", false);
  } catch (eroare) {
    lista.replaceChildren();
    afiseazaMesaj(eroare.message, true);
  }
}

btnMeniu.addEventListener("click", async () => {
  if (!citesteUtilizator()) {
    return;
  }
  lista.replaceChildren();
  dialog.showModal();
  await incarcaMeciurile();
});

btnInchide.addEventListener("click", () => dialog.close());
