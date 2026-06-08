import { AuthAPI } from './api.js';
import { showToast } from './app.js';

export function initAuth() {
    const authScreen = document.getElementById('authScreen');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.auth-tab');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.tab;
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(target === 'login' ? 'loginForm' : 'registerForm').classList.add('active');
        });
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const errorEl = document.getElementById('loginError');

        try {
            const data = await AuthAPI.login(email, password);
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            errorEl.textContent = '';
            showToast('Welcome back, ' + data.user.username + '!');
            window.dispatchEvent(new CustomEvent('auth:success'));
        } catch (err) {
            errorEl.textContent = err.message || 'Login failed';
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const errorEl = document.getElementById('registerError');

        try {
            const data = await AuthAPI.register(username, email, password);
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            errorEl.textContent = '';
            showToast('Account created! Welcome, ' + data.user.username + '!');
            window.dispatchEvent(new CustomEvent('auth:success'));
        } catch (err) {
            errorEl.textContent = err.message || 'Registration failed';
        }
    });
}

export function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    AuthAPI.logout().catch(() => {});
    window.location.reload();
}

export function getUser() {
    try {
        return JSON.parse(localStorage.getItem('user'));
    } catch {
        return null;
    }
}

export function isAuthenticated() {
    return !!localStorage.getItem('token');
}
