const express = require('express');
const pool = require('../db');
const { autentificat, areRol } = require('../middleware/auth');

const router = express.Router();

// Verifica un id: trebuie sa fie numar intreg pozitiv
function idValid(valoare) {
  const numar = Number(valoare);
  return Number.isInteger(numar) && numar > 0 ? numar : null;
}

// GET /api/recenzii - toate recenziile, inclusiv cele ascunse (doar administrator)
router.get('/', autentificat, areRol('administrator'), async (req, res) => {
  const [recenzii] = await pool.execute(
    `SELECT r.id_recenzie, r.id_teren, r.nota, r.comentariu, r.ascunsa, r.data_creare,
            u.nume AS autor, u.email AS email_autor
     FROM recenzii r
     JOIN utilizatori u ON u.id_utilizator = r.id_utilizator
     ORDER BY r.data_creare DESC, r.id_recenzie DESC`
  );
  res.json(recenzii.map((r) => ({ ...r, ascunsa: Boolean(r.ascunsa) })));
});

// PATCH /api/recenzii/:id/ascundere - ascunderea unei recenzii (doar administrator)
// Recenzia nu se sterge: ramane in baza cu ascunsa = TRUE si nu mai apare
// in lista terenului si nici in nota medie.
router.patch('/:id/ascundere', autentificat, areRol('administrator'), async (req, res) => {
  const idRecenzie = Number(req.params.id);
  if (!Number.isInteger(idRecenzie) || idRecenzie <= 0) {
    return res.status(400).json({ eroare: 'Id-ul recenziei nu e valid' });
  }

  const [rezultat] = await pool.execute(
    'UPDATE recenzii SET ascunsa = TRUE WHERE id_recenzie = ?',
    [idRecenzie]
  );
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Recenzia nu exista' });
  }

  res.json({ id_recenzie: idRecenzie, ascunsa: true });
});

// PATCH /api/recenzii/:id/afisare - afiseaza din nou o recenzie ascunsa (doar administrator)
router.patch('/:id/afisare', autentificat, areRol('administrator'), async (req, res) => {
  const idRecenzie = idValid(req.params.id);
  if (!idRecenzie) {
    return res.status(400).json({ eroare: 'Id-ul recenziei nu e valid' });
  }

  const [rezultat] = await pool.execute(
    'UPDATE recenzii SET ascunsa = FALSE WHERE id_recenzie = ?',
    [idRecenzie]
  );
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Recenzia nu exista' });
  }

  res.json({ id_recenzie: idRecenzie, ascunsa: false });
});

module.exports = router;
