const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../models/database');
const { SECRET_KEY } = require('../middlewares/auth');

const router = express.Router();

// REGISTRO de usuario
router.post('/registro',
    [
        body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
        body('email').isEmail().withMessage('Email inválido'),
        body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres')
    ],
    async (req, res) => {
        // Validar errores
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { nombre, email, password, rol } = req.body;

        try {
            // Verificar si el email ya existe
            db.get('SELECT * FROM usuarios WHERE email = ?', [email], async (err, usuario) => {
                if (err) {
                    return res.status(500).json({ error: 'Error en la base de datos' });
                }

                if (usuario) {
                    return res.status(400).json({ error: 'El email ya está registrado' });
                }

                // Hashear la contraseña
                const passwordHash = await bcrypt.hash(password, 10);

                // Insertar usuario
                const rolFinal = rol === 'admin' ? 'admin' : 'usuario';
                
                db.run(
                    'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
                    [nombre, email, passwordHash, rolFinal],
                    function(err) {
                        if (err) {
                            return res.status(500).json({ error: 'Error al crear usuario' });
                        }

                        res.status(201).json({
                            mensaje: 'Usuario registrado exitosamente',
                            usuario: {
                                id: this.lastID,
                                nombre,
                                email,
                                rol: rolFinal
                            }
                        });
                    }
                );
            });
        } catch (error) {
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
);

// LOGIN de usuario
router.post('/login',
    [
        body('email').isEmail().withMessage('Email inválido'),
        body('password').notEmpty().withMessage('La contraseña es requerida')
    ],
    async (req, res) => {
        // Validar errores
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { email, password } = req.body;

        try {
            // Buscar usuario
            db.get('SELECT * FROM usuarios WHERE email = ?', [email], async (err, usuario) => {
                if (err) {
                    return res.status(500).json({ error: 'Error en la base de datos' });
                }

                if (!usuario) {
                    return res.status(401).json({ error: 'Credenciales inválidas' });
                }

                // Verificar contraseña
                const passwordValido = await bcrypt.compare(password, usuario.password);

                if (!passwordValido) {
                    return res.status(401).json({ error: 'Credenciales inválidas' });
                }

                // Crear token JWT
                const token = jwt.sign(
                    {
                        id: usuario.id,
                        email: usuario.email,
                        rol: usuario.rol
                    },
                    SECRET_KEY,
                    { expiresIn: '24h' }
                );

                res.json({
                    mensaje: 'Login exitoso',
                    token,
                    usuario: {
                        id: usuario.id,
                        nombre: usuario.nombre,
                        email: usuario.email,
                        rol: usuario.rol
                    }
                });
            });
        } catch (error) {
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
);

module.exports = router;
