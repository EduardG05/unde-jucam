require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

if (!process.env.JWT_SECRET) {
  console.error('Lipseste JWT_SECRET din .env');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

// Verifica daca serverul ruleaza si daca se poate conecta la baza de date
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'conectat' });
  } catch (err) {
    res.status(500).json({ status: 'eroare', db: err.message });
  }
});

// Rutele aplicatiei
app.use('/api/auth', require('./routes/auth'));
app.use('/api/meciuri', require('./routes/meciuri'));
app.use('/api/terenuri', require('./routes/terenuri'));
app.use('/api/recenzii', require('./routes/recenzii'));
app.use('/api/terenul-potrivit', require('./routes/terenul-potrivit'));

// Orice eroare neprinsa ajunge aici
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ eroare: 'Datele trimise nu sunt JSON valid' });
  }
  console.error(err);
  res.status(500).json({ eroare: 'Eroare interna a serverului' });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Server pornit pe http://localhost:${port}`);
});
