const express = require('express');
const path = require('path');
const db = require('./models/database');

// Importar rutas
const authRoutes = require('./routes/auth');
const productosRoutes = require('./routes/productos');
const comentariosRoutes = require('./routes/comentarios');
const usuariosRoutes = require('./routes/usuarios');

const app = express();
const PORT = 3000;

// Middlewares básicos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/usuarios', usuariosRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('¡Servidor funcionando! ');
});

// Ruta de prueba para verificar BD
app.get('/test-db', (req, res) => {
    db.all('SELECT name FROM sqlite_master WHERE type="table"', [], (err, tables) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ message: 'Base de datos OK', tablas: tables });
        }
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});