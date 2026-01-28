const API_URL = 'http://localhost:3000/api';

// Cambiar entre tabs
function cambiarTab(tab) {
    const loginForm = document.getElementById('form-login');
    const registroForm = document.getElementById('form-registro');
    const tabs = document.querySelectorAll('.tab-btn');

    tabs.forEach(btn => btn.classList.remove('active'));

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registroForm.classList.add('hidden');
        tabs[0].classList.add('active');
    } else {
        loginForm.classList.add('hidden');
        registroForm.classList.remove('hidden');
        tabs[1].classList.add('active');
    }

    limpiarMensaje();
}

// Mostrar mensaje
function mostrarMensaje(texto, tipo) {
    const mensaje = document.getElementById('mensaje');
    mensaje.className = `message ${tipo}`;
    mensaje.textContent = texto;
}

function limpiarMensaje() {
    document.getElementById('mensaje').className = 'message hidden';
}

// Login
document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            // Guardar token y usuario en localStorage
            localStorage.setItem('token', data.token);
            localStorage.setItem('usuario', JSON.stringify(data.usuario));
            
            mostrarMensaje('¡Login exitoso! Redirigiendo...', 'success');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            mostrarMensaje(data.error || 'Error al iniciar sesión', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión con el servidor', 'error');
        console.error('Error:', error);
    }
});

// Registro
document.getElementById('form-registro').addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('registro-nombre').value;
    const email = document.getElementById('registro-email').value;
    const password = document.getElementById('registro-password').value;

    // Validación de contraseña
    if (password.length < 6) {
        mostrarMensaje('La contraseña debe tener al menos 6 caracteres', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/registro`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                nombre, 
                email, 
                password,
                rol: 'usuario' // Siempre se registra como usuario normal
            })
        });

        const data = await response.json();

        if (response.ok) {
            mostrarMensaje('¡Registro exitoso! Ahora inicia sesión', 'success');
            
            setTimeout(() => {
                cambiarTab('login');
                document.getElementById('form-registro').reset();
            }, 2000);
        } else {
            mostrarMensaje(data.error || 'Error al registrarse', 'error');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión con el servidor', 'error');
        console.error('Error:', error);
    }
});