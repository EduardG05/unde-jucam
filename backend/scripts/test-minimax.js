require("dotenv").config();
const { alegeTerenul } = require("../src/minimax");
const { calculeazaTimpi } = require("../src/rutare");

function afiseaza(titlu, rezultat) {
  console.log(titlu);
  rezultat.clasament.forEach((r, index) => {
    console.log("  " + (index + 1) + ". " + r.teren.nume + " - maxim " + r.timp_maxim.toFixed(1) + " min, suma " + r.suma.toFixed(1) + " min");
  });
  console.log("  Recomandat: " + rezultat.recomandat.teren.nume);
}

async function main() {
  const terenuriExemplu = [{ nume: "A" }, { nume: "B" }, { nume: "C" }];
  const timpiExemplu = [
    [10, 18, 15],
    [12, 20, 25],
    [30, 22, 22]
  ];
  afiseaza("Exemplul din documentatie (trebuie sa iasa B):", alegeTerenul(timpiExemplu, terenuriExemplu));

  const terenuriEgalitate = [{ nume: "X" }, { nume: "Y" }];
  const timpiEgalitate = [
    [20, 20],
    [10, 15]
  ];
  afiseaza("Egalitate la maxim (trebuie sa iasa X, suma mai mica):", alegeTerenul(timpiEgalitate, terenuriEgalitate));

  const jucatori = [
    { lat: 44.4268, lon: 26.1025 },
    { lat: 44.4235, lon: 26.033 }
  ];
  const terenuri = [
    { id_teren: 1, nume: "SFR Coresi", lat: 44.4841, lon: 26.065 },
    { id_teren: 2, nume: "BSP Arena", lat: 44.4297, lon: 26.0155 },
    { id_teren: 3, nume: "Micii Fotbalisti", lat: 44.437, lon: 26.0215 }
  ];
  const timpi = await calculeazaTimpi(jucatori, terenuri, "masina");
  afiseaza("Date reale cu masina (Unirii + Drumul Taberei):", alegeTerenul(timpi, terenuri));
}

main().catch((eroare) => console.error("Eroare:", eroare.message));
