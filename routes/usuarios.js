const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../models/database');
const { verificarToken, verificarAdmin } = require('../middlewares/auth');

const router = express.Router();

// LEER todos los usuarios (requiere autenticación de admin)
router.get('/', verificarToken, verificarAdmin, (req, res) => {
    db.all(
        'SELECT id, nombre, email, rol, fecha_creacion FROM usuarios',
        [],
        (err, usuarios) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener usuarios' });
            }
            res.json({ usuarios });
        }
    );
});

// LEER un usuario por ID (requiere autenticación de admin)
router.get('/:id', verificarToken, verificarAdmin, (req, res) => {
    const { id } = req.params;

    db.get(
        'SELECT id, nombre, email, rol, fecha_creacion FROM usuarios WHERE id = ?',
        [id],
        (err, usuario) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener usuario' });
            }

            if (!usuario) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            res.json({ usuario });
        }
    );
});

// ACTUALIZAR usuario (requiere autenticación de admin)
router.put('/:id',
    verificarToken,
    verificarAdmin,
    [
        body('nombre').optional().trim().notEmpty(),
        body('email').optional().isEmail(),
        body('rol').optional().isIn(['usuario', 'admin']).withMessage('Rol inválido')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { id } = req.params;
        const { nombre, email, rol } = req.body;

        // Verificar que el usuario existe
        db.get('SELECT * FROM usuarios WHERE id = ?', [id], (err, usuario) => {
            if (err) {
                return res.status(500).json({ error: 'Error en la base de datos' });
            }

            if (!usuario) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            // Actualizar solo los campos proporcionados
            const updates = [];
            const values = [];

            if (nombre) {
                updates.push('nombre = ?');
                values.push(nombre);
            }
            if (email) {
                updates.push('email = ?');
                values.push(email);
            }
            if (rol) {
                updates.push('rol = ?');
                values.push(rol);
            }

            if (updates.length === 0) {
                return res.status(400).json({ error: 'No hay campos para actualizar' });
            }

            values.push(id);

            db.run(
                `UPDATE usuarios SET ${updates.join(', ')} WHERE id = ?`,
                values,
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Error al actualizar usuario' });
                    }

                    res.json({ mensaje: 'Usuario actualizado exitosamente' });
                }
            );
        });
    }
);

// ELIMINAR usuario (requiere autenticación de admin)
router.delete('/:id', verificarToken, verificarAdmin, (req, res) => {
    const { id } = req.params;

    // Verificar que el usuario existe
    db.get('SELECT * FROM usuarios WHERE id = ?', [id], (err, usuario) => {
        if (err) {
            return res.status(500).json({ error: 'Error en la base de datos' });
        }

        if (!usuario) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // No permitir que un admin se elimine a sí mismo
        if (usuario.id === req.usuario.id) {
            return res.status(400).json({ error: 'No puedes eliminarte a ti mismo' });
        }

        db.run('DELETE FROM usuarios WHERE id = ?', [id], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error al eliminar usuario' });
            }

            res.json({ mensaje: 'Usuario eliminado exitosamente' });
        });
    });
});

module.exports = router;
