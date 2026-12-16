// Face un cont de administrator. Rulare, din folderul backend:
//
//   npm run creeaza-admin -- <email>
//       contul exista deja -> primeste rolul de administrator
//
//   npm run creeaza-admin -- <email> "<nume>" <parola>
//       contul nu exista -> se creeaza direct ca administrator
//
// Adminii nu se pot face din aplicatie (la inregistrare rolul e mereu "utilizator"),
// ci doar de cine are acces la server si la baza de date.
require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../src/db');

async function main() {
  const [email, nume, parola] = process.argv.slice(2);
  if (!email) {
    console.log('Folosire: npm run creeaza-admin -- <email> ["<nume>" <parola>]');
    process.exitCode = 1;
    return;
  }
  const emailCurat = email.trim().toLowerCase();

  const [randuri] = await pool.execute(
    'SELECT id_utilizator, nume, rol FROM utilizatori WHERE email = ?',
    [emailCurat]
  );
  const utilizator = randuri[0];

  if (utilizator) {
    if (utilizator.rol === 'administrator') {
      console.log(`${utilizator.nume} (${emailCurat}) este deja administrator.`);
      return;
    }
    await pool.execute("UPDATE utilizatori SET rol = 'administrator' WHERE id_utilizator = ?", [utilizator.id_utilizator]);
    console.log(`${utilizator.nume} (${emailCurat}) este acum administrator. Trebuie sa se logheze din nou.`);
    return;
  }

  if (!nume || !parola) {
    console.log(`Nu exista niciun cont cu emailul ${emailCurat}.`);
    console.log('Ca sa creezi unul nou de administrator: npm run creeaza-admin -- <email> "<nume>" <parola>');
    process.exitCode = 1;
    return;
  }
  if (parola.length < 6) {
    console.log('Parola trebuie sa aiba cel putin 6 caractere.');
    process.exitCode = 1;
    return;
  }

  const parolaHash = await bcrypt.hash(parola, 10);
  await pool.execute(
    "INSERT INTO utilizatori (nume, email, parola_hash, rol) VALUES (?, ?, ?, 'administrator')",
    [nume.trim(), emailCurat, parolaHash]
  );
  console.log(`Cont de administrator creat: ${nume.trim()} (${emailCurat}).`);
}

main()
  .catch((err) => {
    console.error('Eroare:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
