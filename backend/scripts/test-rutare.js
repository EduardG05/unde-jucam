require("dotenv").config();
const { calculeazaTimpi } = require("../src/rutare");

const jucatori = [
  { lat: 44.4268, lon: 26.1025 },
  { lat: 44.4235, lon: 26.033 }
];

const terenuri = [
  { id_teren: 1, nume: "SFR Coresi", lat: 44.4841, lon: 26.065 },
  { id_teren: 2, nume: "BSP Arena", lat: 44.4297, lon: 26.0155 },
  { id_teren: 3, nume: "Micii Fotbalisti", lat: 44.437, lon: 26.0215 }
];

async function main() {
  for (const mod of ["masina", "pe_jos"]) {
    const inceput = Date.now();
    const timpi = await calculeazaTimpi(jucatori, terenuri, mod);
    const durata = ((Date.now() - inceput) / 1000).toFixed(1);
    console.log("Mod: " + mod + " (" + durata + " s)");
    terenuri.forEach((teren, k) => {
      const linie = jucatori.map((j, i) => "J" + (i + 1) + " " + timpi[i][k].toFixed(1) + " min").join(" | ");
      console.log("  " + teren.nume + ": " + linie);
    });
  }
}

main().catch((eroare) => console.error("Eroare:", eroare.message));
