const express = require("express");
const { autentificat } = require("../middleware/auth");
const { calculeazaTimpiSiRute } = require("../rutare");
const { alegeTerenul } = require("../minimax");
const { calculeazaTimpiLinieDreapta } = require("../plan-b");

const router = express.Router();

const MODURI = ["masina", "pe_jos"];
const MIN_JUCATORI = 2;
const MAX_JUCATORI = 10;
const MAX_TERENURI = 8;
const LAT_MIN = 44.33;
const LAT_MAX = 44.55;
const LON_MIN = 25.96;
const LON_MAX = 26.23;

function inBucuresti(punct) {
  return punct !== null && typeof punct === "object"
    && Number.isFinite(punct.lat) && Number.isFinite(punct.lon)
    && punct.lat >= LAT_MIN && punct.lat <= LAT_MAX
    && punct.lon >= LON_MIN && punct.lon <= LON_MAX;
}

function terenValid(teren) {
  return inBucuresti(teren)
    && Number.isInteger(teren.id_teren) && teren.id_teren > 0
    && typeof teren.nume === "string" && teren.nume.trim() !== "";
}

function valideazaCererea(corp) {
  const { mod, jucatori, terenuri } = corp || {};
  if (!MODURI.includes(mod)) {
    return "Modul de deplasare trebuie sa fie masina sau pe_jos";
  }
  if (!Array.isArray(jucatori) || jucatori.length < MIN_JUCATORI || jucatori.length > MAX_JUCATORI) {
    return "Trebuie intre " + MIN_JUCATORI + " si " + MAX_JUCATORI + " jucatori";
  }
  if (!jucatori.every(inBucuresti)) {
    return "Locatiile jucatorilor trebuie sa fie in Bucuresti";
  }
  if (!Array.isArray(terenuri) || terenuri.length < 1 || terenuri.length > MAX_TERENURI) {
    return "Trebuie intre 1 si " + MAX_TERENURI + " terenuri";
  }
  if (!terenuri.every(terenValid)) {
    return "Fiecare teren trebuie sa aiba id_teren, nume si coordonate in Bucuresti";
  }
  if (new Set(terenuri.map((t) => t.id_teren)).size !== terenuri.length) {
    return "Terenurile nu trebuie sa se repete";
  }
  return null;
}

function rotunjeste(minute) {
  return Math.round(minute * 10) / 10;
}

router.post("/", autentificat, async (req, res) => {
  const eroare = valideazaCererea(req.body);
  if (eroare) {
    return res.status(400).json({ eroare: eroare });
  }

  const mod = req.body.mod;
  const jucatori = req.body.jucatori.map((j) => ({ lat: j.lat, lon: j.lon }));
  const terenuri = req.body.terenuri.map((t) => ({ id_teren: t.id_teren, nume: t.nume.trim(), lat: t.lat, lon: t.lon }));

  let timpi;
  let rute;
  let planB = false;
  try {
    const rezultat = await calculeazaTimpiSiRute(jucatori, terenuri, mod);
    timpi = rezultat.timpi;
    rute = rezultat.rute;
  } catch (err) {
    console.error("Plan B, rutarea ArcGIS a esuat: " + err.message);
    const estimare = calculeazaTimpiLinieDreapta(jucatori, terenuri, mod);
    timpi = estimare.timpi;
    rute = estimare.rute;
    planB = true;
  }

  const { recomandat, clasament } = alegeTerenul(timpi, terenuri);
  const k = terenuri.indexOf(recomandat.teren);
  const sumaAfisata = (index) => {
    let total = 0;
    timpi.forEach((rand) => {
      total += rotunjeste(rand[index]);
    });
    return rotunjeste(total);
  };

  res.json({
    mod: mod,
    plan_b: planB,
    recomandat: {
      id_teren: recomandat.teren.id_teren,
      nume: recomandat.teren.nume,
      lat: recomandat.teren.lat,
      lon: recomandat.teren.lon,
      timp_maxim: rotunjeste(recomandat.timp_maxim),
      suma: sumaAfisata(k),
      timpi_jucatori: timpi.map((rand) => rotunjeste(rand[k])),
      rute_jucatori: rute.map((rand) => rand[k])
    },
    clasament: clasament.map((c) => ({
      id_teren: c.teren.id_teren,
      nume: c.teren.nume,
      timp_maxim: rotunjeste(c.timp_maxim),
      suma: sumaAfisata(terenuri.indexOf(c.teren))
    }))
  });
});

module.exports = router;
