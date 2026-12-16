export const API_URL = "http://localhost:3000";

function tokenExpirat(token) {
  try {
    const continut = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return !continut.exp || continut.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function stergeSesiunea() {
  localStorage.removeItem("token");
  localStorage.removeItem("utilizator");
}

export function salveazaSesiunea(token, utilizator) {
  localStorage.setItem("token", token);
  localStorage.setItem("utilizator", JSON.stringify(utilizator));
}

export function citesteToken() {
  const token = localStorage.getItem("token");
  if (!token || tokenExpirat(token)) {
    stergeSesiunea();
    return null;
  }
  return token;
}

export function citesteUtilizator() {
  if (!citesteToken()) {
    return null;
  }
  return JSON.parse(localStorage.getItem("utilizator"));
}

export async function cerereApi(cale, metoda, date) {
  const antete = { "Content-Type": "application/json" };
  const token = citesteToken();
  if (token) {
    antete.Authorization = "Bearer " + token;
  }
  let raspuns;
  try {
    raspuns = await fetch(API_URL + cale, {
      method: metoda,
      headers: antete,
      body: date ? JSON.stringify(date) : undefined
    });
  } catch {
    throw new Error("Serverul nu raspunde. Verifica daca backend-ul este pornit.");
  }
  const rezultat = await raspuns.json().catch(() => ({}));
  if (!raspuns.ok) {
    throw new Error(rezultat.eroare || "Eroare la server (" + raspuns.status + ")");
  }
  return rezultat;
}
