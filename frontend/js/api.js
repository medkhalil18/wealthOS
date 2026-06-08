const API_BASE = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : '/api';

function getToken() {
    return localStorage.getItem('token') || '';
}

async function api(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getToken()}`,
            ...options.headers
        },
        credentials: 'include'
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(url, config);
        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(data?.error || `HTTP ${response.status}`);
        }

        return data;
    } catch (err) {
        console.error(`API Error [${endpoint}]:`, err);
        throw err;
    }
}

export const AuthAPI = {
    register: (username, email, password) => api('/auth/register', {
        method: 'POST',
        body: { username, email, password }
    }),
    login: (email, password) => api('/auth/login', {
        method: 'POST',
        body: { email, password }
    }),
    logout: () => api('/auth/logout', { method: 'POST' }),
    me: () => api('/auth/me')
};

export const ProfileAPI = {
    get: () => api('/profile'),
    update: (profile) => api('/profile', { method: 'PUT', body: profile }),
    reset: () => api('/profile/reset', { method: 'DELETE' })
};

export const TransactionAPI = {
    getAll: () => api('/transactions'),
    create: (tx) => api('/transactions', { method: 'POST', body: tx }),
    delete: (id) => api(`/transactions/${id}`, { method: 'DELETE' }),
    clearAll: () => api('/transactions', { method: 'DELETE' })
};

export const GoalAPI = {
    getAll: () => api('/goals'),
    create: (goal) => api('/goals', { method: 'POST', body: goal }),
    delete: (id) => api(`/goals/${id}`, { method: 'DELETE' })
};

export { api };
