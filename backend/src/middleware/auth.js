const jwt = require('jsonwebtoken');

// Lasa cererea sa treaca doar daca are un token JWT valid.
// Token-ul vine in antetul: Authorization: Bearer <token>
function autentificat(req, res, next) {
  const antet = req.headers.authorization || '';
  const [tip, token] = antet.split(' ');

  if (tip !== 'Bearer' || !token) {
    return res.status(401).json({ eroare: 'Trebuie sa fii autentificat' });
  }

  try {
    // Daca token-ul e valid, punem datele utilizatorului pe req
    req.utilizator = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ eroare: 'Sesiune invalida sau expirata' });
  }
}

// Lasa cererea sa treaca doar pentru utilizatorii cu rolul cerut.
// Se foloseste dupa autentificat, ex: router.patch(..., autentificat, areRol('administrator'), ...)
function areRol(rol) {
  return (req, res, next) => {
    if (req.utilizator.rol !== rol) {
      return res.status(403).json({ eroare: 'Nu ai drepturi pentru aceasta actiune' });
    }
    next();
  };
}

module.exports = { autentificat, areRol };
