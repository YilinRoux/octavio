const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../models/database');
const { verificarToken } = require('../middlewares/auth');

const router = express.Router();

// CREAR comentario (requiere autenticación)
router.post('/',
    verificarToken,
    [
        body('contenido').trim().notEmpty().withMessage('El contenido es requerido')
            .isLength({ min: 5 }).withMessage('El comentario debe tener al menos 5 caracteres')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { contenido } = req.body;
        const usuario_id = req.usuario.id;

        db.run(
            'INSERT INTO comentarios (contenido, usuario_id) VALUES (?, ?)',
            [contenido, usuario_id],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Error al crear comentario' });
                }

                res.status(201).json({
                    mensaje: 'Comentario creado exitosamente',
                    comentario: {
                        id: this.lastID,
                        contenido,
                        usuario_id
                    }
                });
            }
        );
    }
);

// LEER todos los comentarios (público)
router.get('/', (req, res) => {
    db.all(
        `SELECT c.*, u.nombre as autor, u.email 
         FROM comentarios c 
         LEFT JOIN usuarios u ON c.usuario_id = u.id
         ORDER BY c.fecha_creacion DESC`,
        [],
        (err, comentarios) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener comentarios' });
            }
            res.json({ comentarios });
        }
    );
});

// LEER un comentario por ID (público)
router.get('/:id', (req, res) => {
    const { id } = req.params;

    db.get(
        `SELECT c.*, u.nombre as autor, u.email 
         FROM comentarios c 
         LEFT JOIN usuarios u ON c.usuario_id = u.id 
         WHERE c.id = ?`,
        [id],
        (err, comentario) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener comentario' });
            }

            if (!comentario) {
                return res.status(404).json({ error: 'Comentario no encontrado' });
            }

            res.json({ comentario });
        }
    );
});

// ACTUALIZAR comentario (requiere autenticación y ser el autor)
router.put('/:id',
    verificarToken,
    [
        body('contenido').trim().notEmpty().withMessage('El contenido es requerido')
            .isLength({ min: 5 }).withMessage('El comentario debe tener al menos 5 caracteres')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { id } = req.params;
        const { contenido } = req.body;
        const usuario_id = req.usuario.id;

        // Verificar que el comentario existe y pertenece al usuario
        db.get('SELECT * FROM comentarios WHERE id = ?', [id], (err, comentario) => {
            if (err) {
                return res.status(500).json({ error: 'Error en la base de datos' });
            }

            if (!comentario) {
                return res.status(404).json({ error: 'Comentario no encontrado' });
            }

            if (comentario.usuario_id !== usuario_id && req.usuario.rol !== 'admin') {
                return res.status(403).json({ error: 'No tienes permiso para editar este comentario' });
            }

            db.run(
                'UPDATE comentarios SET contenido = ? WHERE id = ?',
                [contenido, id],
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Error al actualizar comentario' });
                    }

                    res.json({ mensaje: 'Comentario actualizado exitosamente' });
                }
            );
        });
    }
);

// ELIMINAR comentario (requiere autenticación y ser el autor o admin)
router.delete('/:id', verificarToken, (req, res) => {
    const { id } = req.params;
    const usuario_id = req.usuario.id;

    // Verificar que el comentario existe y pertenece al usuario
    db.get('SELECT * FROM comentarios WHERE id = ?', [id], (err, comentario) => {
        if (err) {
            return res.status(500).json({ error: 'Error en la base de datos' });
        }

        if (!comentario) {
            return res.status(404).json({ error: 'Comentario no encontrado' });
        }

        if (comentario.usuario_id !== usuario_id && req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'No tienes permiso para eliminar este comentario' });
        }

        db.run('DELETE FROM comentarios WHERE id = ?', [id], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error al eliminar comentario' });
            }

            res.json({ mensaje: 'Comentario eliminado exitosamente' });
        });
    });
});

module.exports = router;
