const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

const EMAIL_VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register - creare cont
router.post('/register', async (req, res) => {
  const { nume, email, parola } = req.body || {};

  if (typeof nume !== 'string' || typeof email !== 'string' || typeof parola !== 'string'
      || !nume.trim() || !email.trim() || !parola) {
    return res.status(400).json({ eroare: 'Completeaza numele, email-ul si parola' });
  }
  if (!EMAIL_VALID.test(email)) {
    return res.status(400).json({ eroare: 'Email-ul nu are un format valid' });
  }
  if (parola.length < 6) {
    return res.status(400).json({ eroare: 'Parola trebuie sa aiba cel putin 6 caractere' });
  }

  // Parola nu se salveaza niciodata in clar, ci doar hash-ul bcrypt
  const parolaHash = await bcrypt.hash(parola, 10);

  try {
    const [rezultat] = await pool.execute(
      'INSERT INTO utilizatori (nume, email, parola_hash) VALUES (?, ?, ?)',
      [nume.trim(), email.trim().toLowerCase(), parolaHash]
    );
    res.status(201).json({ id_utilizator: rezultat.insertId, nume: nume.trim(), rol: 'utilizator' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Exista deja un cont cu acest email' });
    }
    throw err;
  }
});

// POST /api/auth/login - autentificare, intoarce un token JWT
router.post('/login', async (req, res) => {
  const { email, parola } = req.body || {};

  if (typeof email !== 'string' || typeof parola !== 'string' || !email.trim() || !parola) {
    return res.status(400).json({ eroare: 'Completeaza email-ul si parola' });
  }

  const [randuri] = await pool.execute(
    'SELECT id_utilizator, nume, parola_hash, rol FROM utilizatori WHERE email = ?',
    [email.trim().toLowerCase()]
  );
  const utilizator = randuri[0];

  // Acelasi mesaj daca nu exista contul sau parola e gresita,
  // ca sa nu se poata afla ce email-uri au cont
  if (!utilizator || !(await bcrypt.compare(parola, utilizator.parola_hash))) {
    return res.status(401).json({ eroare: 'Email sau parola gresita' });
  }

  const token = jwt.sign(
    { id_utilizator: utilizator.id_utilizator, rol: utilizator.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );

  res.json({
    token,
    utilizator: { id_utilizator: utilizator.id_utilizator, nume: utilizator.nume, rol: utilizator.rol },
  });
});

module.exports = router;
