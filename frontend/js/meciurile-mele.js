import { cerereApi, citesteUtilizator } from "./api.js";

const btnMeniu = document.querySelector("#meniu-meciuri");
const dialog = document.querySelector("#dialog-meciurile-mele");
const lista = document.querySelector("#lista-meciurile-mele");
const mesaj = document.querySelector("#mesaj-meciurile-mele");
const btnInchide = document.querySelector("#btn-inchide-meciurile-mele");

// Adresa stratului cu terenuri. In MySQL avem doar id_teren, numele sunt in ArcGIS.
const URL_STRAT = "https://services3.arcgis.com/g2xj9oAyh6ZeDSBA/arcgis/rest/services/terenuri_v2/FeatureServer/0/query";
const numeTerenuri = new Map();

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function formateazaData(text) {
  const [zi, ora] = text.split(" ");
  const [an, luna, ziua] = zi.split("-");
  return ziua + "." + luna + "." + an + ", ora " + ora.slice(0, 5);
}

// Afla numele terenurilor care lipsesc din Map, cu o singura cerere catre ArcGIS.
// Folosim direct serviciul REST cu cheia din config.js (si nu FeatureLayer), ca
// ArcGIS sa nu deschida niciodata fereastra lui de login peste lista.
async function incarcaNumeTerenuri(idTerenuri) {
  const lipsa = idTerenuri.filter((id) => !numeTerenuri.has(id));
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
    // Daca ArcGIS nu raspunde, afisam doar numarul terenului
  }
}

function numeTeren(idTeren) {
  return numeTerenuri.get(idTeren) || "Terenul " + idTeren;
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
