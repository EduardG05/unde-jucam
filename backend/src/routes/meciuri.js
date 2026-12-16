const express = require('express');
const pool = require('../db');
const { autentificat, areRol } = require('../middleware/auth');
const { terenExista } = require('../terenuri');

const router = express.Router();

const NIVELURI = ['incepator', 'mediu', 'avansat'];

// Verifica un id (de teren sau de meci): trebuie sa fie numar intreg pozitiv
function idValid(valoare) {
  const numar = Number(valoare);
  return Number.isInteger(numar) && numar > 0 ? numar : null;
}

// Transforma "2026-12-20T19:00" sau "2026-12-20 19:00" in "2026-12-20 19:00:00".
// Intoarce null daca data nu e valida.
function dataValida(text) {
  const potrivire = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?$/.exec(text || '');
  if (!potrivire) return null;
  const data = new Date(`${potrivire[1]}T${potrivire[2]}:00`);
  if (Number.isNaN(data.getTime())) return null;
  return { text: `${potrivire[1]} ${potrivire[2]}:00`, data };
}

// GET /api/meciuri?id_teren=... - meciurile deschise ale unui teren (public)
router.get('/', async (req, res) => {
  const idTeren = idValid(req.query.id_teren);
  if (!idTeren) {
    return res.status(400).json({ eroare: 'Parametrul id_teren lipseste sau nu e valid' });
  }

  // Doar meciurile deschise care nu au trecut, cu numarul de locuri ocupate
  const [meciuri] = await pool.execute(
    `SELECT m.id_meci, m.id_teren, m.data_ora, m.locuri_totale, m.nivel, m.descriere,
            m.id_organizator, u.nume AS organizator,
            COUNT(p.id_utilizator) AS locuri_ocupate
     FROM meciuri m
     JOIN utilizatori u ON u.id_utilizator = m.id_organizator
     LEFT JOIN participari p ON p.id_meci = m.id_meci
     WHERE m.id_teren = ? AND m.status = 'deschis' AND m.data_ora > NOW()
     GROUP BY m.id_meci
     ORDER BY m.data_ora`,
    [idTeren]
  );

  res.json(meciuri.map((m) => ({ ...m, locuri_libere: m.locuri_totale - m.locuri_ocupate })));
});

// GET /api/meciuri/toate - toate meciurile deschise care nu au trecut (doar administrator)
router.get('/toate', autentificat, areRol('administrator'), async (req, res) => {
  const [meciuri] = await pool.execute(
    `SELECT m.id_meci, m.id_teren, m.data_ora, m.locuri_totale, m.nivel, m.descriere,
            m.id_organizator, u.nume AS organizator,
            COUNT(p.id_utilizator) AS locuri_ocupate
     FROM meciuri m
     JOIN utilizatori u ON u.id_utilizator = m.id_organizator
     LEFT JOIN participari p ON p.id_meci = m.id_meci
     WHERE m.status = 'deschis' AND m.data_ora > NOW()
     GROUP BY m.id_meci
     ORDER BY m.data_ora`
  );
  res.json(meciuri.map((m) => ({ ...m, locuri_libere: m.locuri_totale - m.locuri_ocupate })));
});

// GET /api/meciuri/ale-mele - meciurile la care e inscris utilizatorul logat (autentificat)
// Include si meciurile pe care le organizeaza (organizatorul e inscris automat).
// Intoarce si meciurile anulate sau trecute, ca pagina sa le poata afisa separat.
router.get('/ale-mele', autentificat, async (req, res) => {
  const [meciuri] = await pool.execute(
    `SELECT m.id_meci, m.id_teren, m.data_ora, m.locuri_totale, m.nivel, m.descriere, m.status,
            m.id_organizator, u.nume AS organizator,
            (SELECT COUNT(*) FROM participari p2 WHERE p2.id_meci = m.id_meci) AS locuri_ocupate,
            m.data_ora <= NOW() AS trecut
     FROM participari p
     JOIN meciuri m ON m.id_meci = p.id_meci
     JOIN utilizatori u ON u.id_utilizator = m.id_organizator
     WHERE p.id_utilizator = ?
     ORDER BY m.data_ora`,
    [req.utilizator.id_utilizator]
  );

  res.json(meciuri.map((m) => ({
    ...m,
    locuri_libere: m.locuri_totale - m.locuri_ocupate,
    trecut: m.trecut === 1,
    esti_organizator: m.id_organizator === req.utilizator.id_utilizator,
  })));
});

// POST /api/meciuri - creare meci (autentificat)
router.post('/', autentificat, async (req, res) => {
  const { id_teren, data_ora, locuri_totale, nivel, descriere } = req.body || {};

  const idTeren = idValid(id_teren);
  if (!idTeren) {
    return res.status(400).json({ eroare: 'id_teren lipseste sau nu e valid' });
  }
  const data = dataValida(data_ora);
  if (!data) {
    return res.status(400).json({ eroare: 'data_ora trebuie sa fie de forma 2026-12-20T19:00' });
  }
  if (data.data <= new Date()) {
    return res.status(400).json({ eroare: 'Meciul trebuie sa fie in viitor' });
  }
  const locuri = Number(locuri_totale);
  if (!Number.isInteger(locuri) || locuri < 2 || locuri > 22) {
    return res.status(400).json({ eroare: 'Numarul de locuri trebuie sa fie intre 2 si 22' });
  }
  const nivelMeci = nivel || 'mediu';
  if (!NIVELURI.includes(nivelMeci)) {
    return res.status(400).json({ eroare: 'Nivelul trebuie sa fie incepator, mediu sau avansat' });
  }
  if (descriere !== undefined && descriere !== null
      && (typeof descriere !== 'string' || descriere.length > 255)) {
    return res.status(400).json({ eroare: 'Descrierea poate avea cel mult 255 de caractere' });
  }

  // Terenul trebuie sa existe in stratul ArcGIS
  let exista;
  try {
    exista = await terenExista(idTeren);
  } catch (err) {
    console.error(err.message);
    return res.status(503).json({ eroare: 'Nu am putut verifica terenul in ArcGIS, incearca din nou' });
  }
  if (!exista) {
    return res.status(404).json({ eroare: 'Terenul nu exista' });
  }

  // Cream meciul si il inscriem automat pe organizator, in aceeasi tranzactie:
  // ori se salveaza amandoua, ori niciuna
  const conexiune = await pool.getConnection();
  try {
    await conexiune.beginTransaction();
    const [rezultat] = await conexiune.execute(
      `INSERT INTO meciuri (id_teren, id_organizator, data_ora, locuri_totale, nivel, descriere)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [idTeren, req.utilizator.id_utilizator, data.text, locuri, nivelMeci, descriere || null]
    );
    await conexiune.execute(
      'INSERT INTO participari (id_meci, id_utilizator) VALUES (?, ?)',
      [rezultat.insertId, req.utilizator.id_utilizator]
    );
    await conexiune.commit();

    res.status(201).json({
      id_meci: rezultat.insertId,
      id_teren: idTeren,
      data_ora: data.text,
      locuri_totale: locuri,
      nivel: nivelMeci,
      descriere: descriere || null,
      locuri_ocupate: 1,
      locuri_libere: locuri - 1,
    });
  } catch (err) {
    await conexiune.rollback();
    throw err;
  } finally {
    conexiune.release();
  }
});

// PATCH /api/meciuri/:id/anulare - anulare meci (organizatorul sau administratorul)
router.patch('/:id/anulare', autentificat, async (req, res) => {
  const idMeci = idValid(req.params.id);
  if (!idMeci) {
    return res.status(400).json({ eroare: 'Id-ul meciului nu e valid' });
  }

  const [randuri] = await pool.execute(
    'SELECT id_organizator, status, data_ora <= NOW() AS trecut FROM meciuri WHERE id_meci = ?',
    [idMeci]
  );
  const meci = randuri[0];
  if (!meci) {
    return res.status(404).json({ eroare: 'Meciul nu exista' });
  }

  const esteOrganizator = meci.id_organizator === req.utilizator.id_utilizator;
  const esteAdmin = req.utilizator.rol === 'administrator';
  if (!esteOrganizator && !esteAdmin) {
    return res.status(403).json({ eroare: 'Doar organizatorul sau un administrator poate anula meciul' });
  }
  if (meci.status === 'anulat') {
    return res.status(409).json({ eroare: 'Meciul este deja anulat' });
  }
  if (meci.trecut) {
    return res.status(409).json({ eroare: 'Meciul a trecut si nu mai poate fi anulat' });
  }

  await pool.execute("UPDATE meciuri SET status = 'anulat' WHERE id_meci = ?", [idMeci]);
  res.json({ id_meci: idMeci, status: 'anulat' });
});

// Numarul de locuri ocupate ale unui meci (randurile din participari)
async function locuriOcupate(conexiune, idMeci) {
  const [randuri] = await conexiune.execute(
    'SELECT COUNT(*) AS ocupate FROM participari WHERE id_meci = ?',
    [idMeci]
  );
  return randuri[0].ocupate;
}

// POST /api/meciuri/:id/participari - inscriere la meci (autentificat)
// Urmeaza diagrama de activitati 2 din documentatie.
router.post('/:id/participari', autentificat, async (req, res) => {
  const idMeci = idValid(req.params.id);
  if (!idMeci) {
    return res.status(400).json({ eroare: 'Id-ul meciului nu e valid' });
  }
  const idUtilizator = req.utilizator.id_utilizator;

  // Totul intr-o tranzactie. FOR UPDATE "blocheaza" randul meciului pana la COMMIT,
  // ca doi utilizatori sa nu poata ocupa in acelasi timp ultimul loc.
  const conexiune = await pool.getConnection();
  try {
    await conexiune.beginTransaction();

    const [randuri] = await conexiune.execute(
      'SELECT locuri_totale, status, data_ora <= NOW() AS trecut FROM meciuri WHERE id_meci = ? FOR UPDATE',
      [idMeci]
    );
    const meci = randuri[0];

    if (!meci) {
      await conexiune.rollback();
      return res.status(404).json({ eroare: 'Meciul nu exista' });
    }
    if (meci.status === 'anulat') {
      await conexiune.rollback();
      return res.status(409).json({ eroare: 'Meciul a fost anulat' });
    }
    if (meci.trecut) {
      await conexiune.rollback();
      return res.status(409).json({ eroare: 'Meciul a trecut' });
    }

    const [inscris] = await conexiune.execute(
      'SELECT 1 FROM participari WHERE id_meci = ? AND id_utilizator = ?',
      [idMeci, idUtilizator]
    );
    if (inscris.length > 0) {
      await conexiune.rollback();
      return res.status(409).json({ eroare: 'Esti deja inscris la acest meci' });
    }

    const ocupate = await locuriOcupate(conexiune, idMeci);
    if (ocupate >= meci.locuri_totale) {
      await conexiune.rollback();
      return res.status(409).json({ eroare: 'Meciul este plin' });
    }

    await conexiune.execute(
      'INSERT INTO participari (id_meci, id_utilizator) VALUES (?, ?)',
      [idMeci, idUtilizator]
    );
    await conexiune.commit();

    res.status(201).json({
      id_meci: idMeci,
      mesaj: 'Te-ai inscris la meci',
      locuri_ocupate: ocupate + 1,
      locuri_libere: meci.locuri_totale - ocupate - 1,
    });
  } catch (err) {
    await conexiune.rollback();
    throw err;
  } finally {
    conexiune.release();
  }
});

// DELETE /api/meciuri/:id/participari - retragere din meci (autentificat)
router.delete('/:id/participari', autentificat, async (req, res) => {
  const idMeci = idValid(req.params.id);
  if (!idMeci) {
    return res.status(400).json({ eroare: 'Id-ul meciului nu e valid' });
  }
  const idUtilizator = req.utilizator.id_utilizator;

  const [randuri] = await pool.execute(
    'SELECT id_organizator, locuri_totale, status, data_ora <= NOW() AS trecut FROM meciuri WHERE id_meci = ?',
    [idMeci]
  );
  const meci = randuri[0];

  if (!meci) {
    return res.status(404).json({ eroare: 'Meciul nu exista' });
  }
  if (meci.status === 'anulat') {
    return res.status(409).json({ eroare: 'Meciul a fost anulat' });
  }
  if (meci.trecut) {
    return res.status(409).json({ eroare: 'Meciul a trecut' });
  }
  // Organizatorul nu se retrage din propriul meci: daca nu mai vrea, il anuleaza
  if (meci.id_organizator === idUtilizator) {
    return res.status(409).json({ eroare: 'Organizatorul nu se poate retrage. Poti anula meciul.' });
  }

  const [rezultat] = await pool.execute(
    'DELETE FROM participari WHERE id_meci = ? AND id_utilizator = ?',
    [idMeci, idUtilizator]
  );
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Nu esti inscris la acest meci' });
  }

  const ocupate = await locuriOcupate(pool, idMeci);
  res.json({
    id_meci: idMeci,
    mesaj: 'Te-ai retras din meci',
    locuri_ocupate: ocupate,
    locuri_libere: meci.locuri_totale - ocupate,
  });
});

module.exports = router;
