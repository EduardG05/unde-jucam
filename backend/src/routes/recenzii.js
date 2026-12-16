const express = require('express');
const pool = require('../db');
const { autentificat, areRol } = require('../middleware/auth');

const router = express.Router();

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

module.exports = router;
