const express = require('express');
const pool = require('../db');
const { autentificat } = require('../middleware/auth');
const { terenExista } = require('../terenuri');

const router = express.Router();

// Verifica un id de teren: trebuie sa fie numar intreg pozitiv
function idValid(valoare) {
  const numar = Number(valoare);
  return Number.isInteger(numar) && numar > 0 ? numar : null;
}

// GET /api/terenuri/:id/recenzii - recenziile si nota medie a unui teren (public)
router.get('/:id/recenzii', async (req, res) => {
  const idTeren = idValid(req.params.id);
  if (!idTeren) {
    return res.status(400).json({ eroare: 'Id-ul terenului nu e valid' });
  }

  // Recenziile ascunse de administrator nu se arata si nu intra in nota medie
  const [recenzii] = await pool.execute(
    `SELECT r.id_recenzie, r.nota, r.comentariu, r.data_creare, u.nume AS autor
     FROM recenzii r
     JOIN utilizatori u ON u.id_utilizator = r.id_utilizator
     WHERE r.id_teren = ? AND r.ascunsa = FALSE
     ORDER BY r.data_creare DESC, r.id_recenzie DESC`,
    [idTeren]
  );

  const suma = recenzii.reduce((total, r) => total + r.nota, 0);
  const notaMedie = recenzii.length > 0 ? Math.round((suma / recenzii.length) * 10) / 10 : null;

  res.json({
    id_teren: idTeren,
    nota_medie: notaMedie,
    numar_recenzii: recenzii.length,
    recenzii,
  });
});

// POST /api/terenuri/:id/recenzii - adaugare recenzie (autentificat)
router.post('/:id/recenzii', autentificat, async (req, res) => {
  const idTeren = idValid(req.params.id);
  if (!idTeren) {
    return res.status(400).json({ eroare: 'Id-ul terenului nu e valid' });
  }

  const { nota, comentariu } = req.body || {};
  const notaRecenzie = Number(nota);
  if (!Number.isInteger(notaRecenzie) || notaRecenzie < 1 || notaRecenzie > 5) {
    return res.status(400).json({ eroare: 'Nota trebuie sa fie un numar intreg de la 1 la 5' });
  }
  if (comentariu !== undefined && comentariu !== null
      && (typeof comentariu !== 'string' || comentariu.length > 500)) {
    return res.status(400).json({ eroare: 'Comentariul poate avea cel mult 500 de caractere' });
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

  try {
    const [rezultat] = await pool.execute(
      'INSERT INTO recenzii (id_teren, id_utilizator, nota, comentariu) VALUES (?, ?, ?, ?)',
      [idTeren, req.utilizator.id_utilizator, notaRecenzie, comentariu ? comentariu.trim() : null]
    );
    res.status(201).json({
      id_recenzie: rezultat.insertId,
      id_teren: idTeren,
      nota: notaRecenzie,
      comentariu: comentariu ? comentariu.trim() : null,
    });
  } catch (err) {
    // UNIQUE (id_teren, id_utilizator) din baza: o singura recenzie per teren
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Ai lasat deja o recenzie la acest teren' });
    }
    throw err;
  }
});

module.exports = router;
