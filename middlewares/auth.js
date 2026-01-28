const jwt = require('jsonwebtoken');

// Clave secreta para JWT (en producción esto va en variables de entorno)
const SECRET_KEY = 'mi_clave_super_secreta_2024';

// Middleware para verificar token
function verificarToken(req, res, next) {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(401).json({ error: 'Token no proporcionado' });
    }

    // El token viene como "Bearer TOKEN", extraemos solo el token
    const tokenLimpio = token.startsWith('Bearer ') ? token.slice(7) : token;

    jwt.verify(tokenLimpio, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({ error: 'Token inválido o expirado' });
        }

        // Guardamos la info del usuario en la request
        req.usuario = decoded;
        next();
    });
}

// Middleware para verificar si es admin
function verificarAdmin(req, res, next) {
    if (req.usuario.rol !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de administrador' });
    }
    next();
}

module.exports = {
    SECRET_KEY,
    verificarToken,
    verificarAdmin
};
