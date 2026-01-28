const API_URL = 'http://localhost:3000/api';
let token = '';
let usuario = {};

// Verificar autenticación al cargar
window.addEventListener('DOMContentLoaded', () => {
    token = localStorage.getItem('token');
    const usuarioData = localStorage.getItem('usuario');

    if (!token || !usuarioData) {
        window.location.href = 'index.html';
        return;
    }

    usuario = JSON.parse(usuarioData);
    document.getElementById('user-name').textContent = usuario.nombre;
    document.getElementById('user-role').textContent = `(${usuario.rol})`;

    // Ocultar sección de usuarios si no es admin
    if (usuario.rol !== 'admin') {
        document.getElementById('btn-usuarios').style.display = 'none';
    }

    cargarProductos();
    cargarComentarios();
});

// Cerrar sesión
function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = 'index.html';
}

// Cambiar sección
function cambiarSeccion(seccion) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));

    document.getElementById(`seccion-${seccion}`).classList.add('active');
    event.target.classList.add('active');

    limpiarMensaje();

    if (seccion === 'productos') cargarProductos();
    if (seccion === 'foro') cargarComentarios();
    if (seccion === 'usuarios') cargarUsuarios();
}

// Mostrar mensaje
function mostrarMensaje(texto, tipo) {
    const mensaje = document.getElementById('mensaje');
    mensaje.className = `message ${tipo}`;
    mensaje.textContent = texto;
    setTimeout(() => limpiarMensaje(), 5000);
}

function limpiarMensaje() {
    document.getElementById('mensaje').className = 'message hidden';
}

// ========== PRODUCTOS ==========

// Cargar productos
async function cargarProductos() {
    try {
        const response = await fetch(`${API_URL}/productos`);
        const data = await response.json();

        const lista = document.getElementById('lista-productos');
        lista.innerHTML = '<h3>Lista de Productos</h3>';

        if (data.productos.length === 0) {
            lista.innerHTML += '<p>No hay productos registrados.</p>';
            return;
        }

        data.productos.forEach(prod => {
            lista.innerHTML += `
                <div class="item-card">
                    <h3>${prod.nombre}</h3>
                    <p><strong>Descripción:</strong> ${prod.descripcion}</p>
                    <p><strong>Precio:</strong> $${prod.precio}</p>
                    <p><strong>Stock:</strong> ${prod.stock}</p>
                    <p><strong>Creado por:</strong> ${prod.creador || 'Desconocido'}</p>
                    ${prod.usuario_id === usuario.id || usuario.rol === 'admin' ? `
                        <div class="item-actions">
                            <button class="btn-delete" onclick="eliminarProducto(${prod.id})">Eliminar</button>
                        </div>
                    ` : ''}
                </div>
            `;
        });
    } catch (error) {
        mostrarMensaje('Error al cargar productos', 'error');
    }
}

// Crear producto
document.getElementById('form-producto').addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('prod-nombre').value;
    const descripcion = document.getElementById('prod-descripcion').value;
    const precio = document.getElementById('prod-precio').value;
    const stock = document.getElementById('prod-stock').value;

    try {
        const response = await fetch(`${API_URL}/productos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, descripcion, precio, stock })
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Producto creado exitosamente', 'success');
            document.getElementById('form-producto').reset();
            cargarProductos();
        } else {
            mostrarMensaje(data.error || 'Error al crear producto', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
});

// Eliminar producto
async function eliminarProducto(id) {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;

    try {
        const response = await fetch(`${API_URL}/productos/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Producto eliminado', 'success');
            cargarProductos();
        } else {
            mostrarMensaje(data.error || 'Error al eliminar', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
}

// ========== COMENTARIOS ==========

// Cargar comentarios
async function cargarComentarios() {
    try {
        const response = await fetch(`${API_URL}/comentarios`);
        const data = await response.json();

        const lista = document.getElementById('lista-comentarios');
        lista.innerHTML = '<h3>Comentarios del Foro</h3>';

        if (data.comentarios.length === 0) {
            lista.innerHTML += '<p>No hay comentarios aún.</p>';
            return;
        }

        data.comentarios.forEach(com => {
            const fecha = new Date(com.fecha_creacion).toLocaleString();
            lista.innerHTML += `
                <div class="item-card">
                    <p><strong>${com.autor}</strong> - <small>${fecha}</small></p>
                    <p>${com.contenido}</p>
                    ${com.usuario_id === usuario.id || usuario.rol === 'admin' ? `
                        <div class="item-actions">
                            <button class="btn-delete" onclick="eliminarComentario(${com.id})">Eliminar</button>
                        </div>
                    ` : ''}
                </div>
            `;
        });
    } catch (error) {
        mostrarMensaje('Error al cargar comentarios', 'error');
    }
}

// Crear comentario
document.getElementById('form-comentario').addEventListener('submit', async (e) => {
    e.preventDefault();

    const contenido = document.getElementById('comentario-contenido').value;

    try {
        const response = await fetch(`${API_URL}/comentarios`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ contenido })
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Comentario publicado', 'success');
            document.getElementById('form-comentario').reset();
            cargarComentarios();
        } else {
            mostrarMensaje(data.error || 'Error al publicar', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
});

// Eliminar comentario
async function eliminarComentario(id) {
    if (!confirm('¿Eliminar este comentario?')) return;

    try {
        const response = await fetch(`${API_URL}/comentarios/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Comentario eliminado', 'success');
            cargarComentarios();
        } else {
            mostrarMensaje(data.error || 'Error al eliminar', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
}

// ========== USUARIOS (ADMIN) ==========

// Cargar usuarios
async function cargarUsuarios() {
    if (usuario.rol !== 'admin') return;

    try {
        const response = await fetch(`${API_URL}/usuarios`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        const lista = document.getElementById('lista-usuarios');
        lista.innerHTML = '<h3>Lista de Usuarios</h3>';

        if (data.usuarios.length === 0) {
            lista.innerHTML += '<p>No hay usuarios registrados.</p>';
            return;
        }

        data.usuarios.forEach(user => {
            const fecha = new Date(user.fecha_creacion).toLocaleDateString();
            lista.innerHTML += `
                <div class="item-card">
                    <h3>${user.nombre}</h3>
                    <p><strong>Email:</strong> ${user.email}</p>
                    <p><strong>Rol:</strong> ${user.rol}</p>
                    <p><strong>Registrado:</strong> ${fecha}</p>
                    ${user.id !== usuario.id ? `
                        <div class="item-actions">
                            <button class="btn-delete" onclick="eliminarUsuario(${user.id})">Eliminar</button>
                        </div>
                    ` : ''}
                </div>
            `;
        });
    } catch (error) {
        mostrarMensaje('Error al cargar usuarios', 'error');
    }
}

// Crear usuario (solo admin)
document.getElementById('form-usuario').addEventListener('submit', async (e) => {
    e.preventDefault();

    if (usuario.rol !== 'admin') {
        mostrarMensaje('No tienes permisos para crear usuarios', 'error');
        return;
    }

    const nombre = document.getElementById('usuario-nombre').value;
    const email = document.getElementById('usuario-email').value;
    const password = document.getElementById('usuario-password').value;
    const rol = document.getElementById('usuario-rol').value;

    try {
        const response = await fetch(`${API_URL}/auth/registro`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nombre, email, password, rol })
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Usuario creado exitosamente', 'success');
            document.getElementById('form-usuario').reset();
            cargarUsuarios();
        } else {
            mostrarMensaje(data.error || 'Error al crear usuario', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
});

// Eliminar usuario
async function eliminarUsuario(id) {
    if (!confirm('¿Eliminar este usuario?')) return;

    try {
        const response = await fetch(`${API_URL}/usuarios/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('Usuario eliminado', 'success');
            cargarUsuarios();
        } else {
            mostrarMensaje(data.error || 'Error al eliminar', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'error');
    }
}