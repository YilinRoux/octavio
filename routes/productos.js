const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../models/database');
const { verificarToken } = require('../middlewares/auth');

const router = express.Router();

// CREAR producto (requiere autenticación)
router.post('/',
    verificarToken,
    [
        body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
        body('descripcion').trim().notEmpty().withMessage('La descripción es requerida'),
        body('precio').isFloat({ min: 0 }).withMessage('El precio debe ser mayor a 0'),
        body('stock').isInt({ min: 0 }).withMessage('El stock debe ser un número entero positivo')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { nombre, descripcion, precio, stock } = req.body;
        const usuario_id = req.usuario.id;

        db.run(
            'INSERT INTO productos (nombre, descripcion, precio, stock, usuario_id) VALUES (?, ?, ?, ?, ?)',
            [nombre, descripcion, precio, stock, usuario_id],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Error al crear producto' });
                }

                res.status(201).json({
                    mensaje: 'Producto creado exitosamente',
                    producto: {
                        id: this.lastID,
                        nombre,
                        descripcion,
                        precio,
                        stock
                    }
                });
            }
        );
    }
);

// LEER todos los productos (público)
router.get('/', (req, res) => {
    db.all(
        `SELECT p.*, u.nombre as creador 
         FROM productos p 
         LEFT JOIN usuarios u ON p.usuario_id = u.id`,
        [],
        (err, productos) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener productos' });
            }
            res.json({ productos });
        }
    );
});

// LEER un producto por ID (público)
router.get('/:id', (req, res) => {
    const { id } = req.params;

    db.get(
        `SELECT p.*, u.nombre as creador 
         FROM productos p 
         LEFT JOIN usuarios u ON p.usuario_id = u.id 
         WHERE p.id = ?`,
        [id],
        (err, producto) => {
            if (err) {
                return res.status(500).json({ error: 'Error al obtener producto' });
            }

            if (!producto) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            res.json({ producto });
        }
    );
});

// ACTUALIZAR producto (requiere autenticación y ser el creador)
router.put('/:id',
    verificarToken,
    [
        body('nombre').optional().trim().notEmpty(),
        body('descripcion').optional().trim().notEmpty(),
        body('precio').optional().isFloat({ min: 0 }),
        body('stock').optional().isInt({ min: 0 })
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errores: errors.array() });
        }

        const { id } = req.params;
        const { nombre, descripcion, precio, stock } = req.body;
        const usuario_id = req.usuario.id;

        // Verificar que el producto existe y pertenece al usuario
        db.get('SELECT * FROM productos WHERE id = ?', [id], (err, producto) => {
            if (err) {
                return res.status(500).json({ error: 'Error en la base de datos' });
            }

            if (!producto) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            if (producto.usuario_id !== usuario_id && req.usuario.rol !== 'admin') {
                return res.status(403).json({ error: 'No tienes permiso para editar este producto' });
            }

            // Actualizar solo los campos proporcionados
            const updates = [];
            const values = [];

            if (nombre) {
                updates.push('nombre = ?');
                values.push(nombre);
            }
            if (descripcion) {
                updates.push('descripcion = ?');
                values.push(descripcion);
            }
            if (precio !== undefined) {
                updates.push('precio = ?');
                values.push(precio);
            }
            if (stock !== undefined) {
                updates.push('stock = ?');
                values.push(stock);
            }

            if (updates.length === 0) {
                return res.status(400).json({ error: 'No hay campos para actualizar' });
            }

            values.push(id);

            db.run(
                `UPDATE productos SET ${updates.join(', ')} WHERE id = ?`,
                values,
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Error al actualizar producto' });
                    }

                    res.json({ mensaje: 'Producto actualizado exitosamente' });
                }
            );
        });
    }
);

// ELIMINAR producto (requiere autenticación y ser el creador o admin)
router.delete('/:id', verificarToken, (req, res) => {
    const { id } = req.params;
    const usuario_id = req.usuario.id;

    // Verificar que el producto existe y pertenece al usuario
    db.get('SELECT * FROM productos WHERE id = ?', [id], (err, producto) => {
        if (err) {
            return res.status(500).json({ error: 'Error en la base de datos' });
        }

        if (!producto) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }

        if (producto.usuario_id !== usuario_id && req.usuario.rol !== 'admin') {
            return res.status(403).json({ error: 'No tienes permiso para eliminar este producto' });
        }

        db.run('DELETE FROM productos WHERE id = ?', [id], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error al eliminar producto' });
            }

            res.json({ mensaje: 'Producto eliminado exitosamente' });
        });
    });
});

module.exports = router;
