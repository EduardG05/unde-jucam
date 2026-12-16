import { cerereApi, salveazaSesiunea, stergeSesiunea, citesteUtilizator } from "./api.js";

const meniuCont = document.querySelector("#meniu-cont");
const btnMeniuCont = document.querySelector("#btn-meniu-cont");
const btnMeniuMeciuri = document.querySelector("#meniu-meciuri");
const btnMeniuAdmin = document.querySelector("#meniu-admin");
const panouCont = document.querySelector("#panou-cont");
const formularCont = document.querySelector("#cont-formular");
const form = document.querySelector("#form-cont");
const titlu = document.querySelector("#titlu-cont");
const etichetaNume = document.querySelector("#eticheta-nume");
const campNume = document.querySelector("#cont-nume");
const campEmail = document.querySelector("#cont-email");
const campParola = document.querySelector("#cont-parola");
const btnTrimite = document.querySelector("#btn-trimite-cont");
const linkMod = document.querySelector("#link-schimba-mod");
const contConectat = document.querySelector("#cont-conectat");
const textConectat = document.querySelector("#text-conectat");
const btnDeconectare = document.querySelector("#btn-deconectare");
const mesaj = document.querySelector("#mesaj-cont");

let modCont = "autentificare";

function afiseazaMesaj(text, eroare) {
  mesaj.textContent = text;
  mesaj.classList.toggle("eroare", eroare);
}

function schimbaMod(modNou) {
  modCont = modNou;
  const contNou = modCont === "cont-nou";
  titlu.textContent = contNou ? "Cont nou" : "Autentificare";
  etichetaNume.hidden = !contNou;
  campNume.hidden = !contNou;
  campNume.required = contNou;
  campParola.minLength = contNou ? 6 : 0;
  campParola.autocomplete = contNou ? "new-password" : "current-password";
  btnTrimite.textContent = contNou ? "Creeaza contul" : "Intra in cont";
  linkMod.textContent = contNou ? "Ai deja cont? Autentifica-te" : "Nu ai cont? Creeaza unul";
  afiseazaMesaj("", false);
}

function afiseazaStarea() {
  const utilizator = citesteUtilizator();
  formularCont.hidden = utilizator !== null;
  contConectat.hidden = utilizator === null;
  btnMeniuMeciuri.hidden = utilizator === null;
  btnMeniuAdmin.hidden = utilizator === null || utilizator.rol !== "administrator";
  btnMeniuCont.textContent = utilizator ? utilizator.nume : "Autentificare";
  if (utilizator) {
    const rol = utilizator.rol === "administrator" ? " (administrator)" : "";
    textConectat.textContent = "Conectat ca " + utilizator.nume + rol;
  }
  document.dispatchEvent(new CustomEvent("sesiune-schimbata"));
}

function inchidePanoul() {
  panouCont.hidden = true;
  btnMeniuCont.classList.remove("activ");
}

async function autentifica(email, parola) {
  const rezultat = await cerereApi("/api/auth/login", "POST", { email: email, parola: parola });
  salveazaSesiunea(rezultat.token, rezultat.utilizator);
}

btnMeniuCont.addEventListener("click", () => {
  panouCont.hidden = !panouCont.hidden;
  btnMeniuCont.classList.toggle("activ", !panouCont.hidden);
  if (!panouCont.hidden && !formularCont.hidden) {
    campEmail.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!panouCont.hidden && !meniuCont.contains(event.target)) {
    inchidePanoul();
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = campEmail.value.trim();
  const parola = campParola.value;
  btnTrimite.disabled = true;
  try {
    if (modCont === "cont-nou") {
      await cerereApi("/api/auth/register", "POST", { nume: campNume.value.trim(), email: email, parola: parola });
    }
    await autentifica(email, parola);
    form.reset();
    schimbaMod("autentificare");
    afiseazaStarea();
    inchidePanoul();
  } catch (eroare) {
    afiseazaMesaj(eroare.message, true);
  } finally {
    btnTrimite.disabled = false;
  }
});

linkMod.addEventListener("click", (event) => {
  event.preventDefault();
  schimbaMod(modCont === "autentificare" ? "cont-nou" : "autentificare");
});

btnDeconectare.addEventListener("click", () => {
  stergeSesiunea();
  afiseazaStarea();
  inchidePanoul();
});

schimbaMod("autentificare");
afiseazaStarea();
