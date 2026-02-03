// Gestion de l'authentification admin

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;

            if (!username || !password) {
                showError('Veuillez remplir tous les champs');
                return;
            }

            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    showError(data.error || 'Erreur de connexion');
                    return;
                }

                localStorage.setItem('adminToken', data.token);
                localStorage.setItem('adminUsername', data.username);

                window.location.href = '/admin.html';

            } catch (error) {
                showError('Erreur de connexion au serveur');
                console.error('Erreur:', error);
            }
        });
    }

    function showError(message) {
        if (errorMessage) {
            errorMessage.textContent = message;
            errorMessage.classList.remove('hidden');

            setTimeout(() => {
                errorMessage.classList.add('hidden');
            }, 5000);
        }
    }
});

// Vérifier si l'utilisateur est authentifié (uniquement si pas déjà défini)
if (typeof checkAuth === 'undefined') {
    window.checkAuth = async function() {
        const token = localStorage.getItem('adminToken');

        if (!token) {
            return false;
        }

        try {
            const response = await fetch('/api/auth/verify', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                localStorage.removeItem('adminToken');
                localStorage.removeItem('adminUsername');
                return false;
            }

            return true;

        } catch (error) {
            console.error('Erreur vérification auth:', error);
            return false;
        }
    };
}

// Déconnexion (uniquement si pas déjà défini)
if (typeof logout === 'undefined') {
    window.logout = function() {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUsername');
        window.location.href = '/';
    };
}

// Protéger les pages admin (uniquement si pas déjà défini)
if (typeof protectAdminPage === 'undefined') {
    window.protectAdminPage = async function() {
        const token = localStorage.getItem('adminToken');
        
        if (!token) {
            window.location.href = '/login.html';
            return;
        }

        try {
            const response = await fetch('/api/auth/verify', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                localStorage.removeItem('adminToken');
                localStorage.removeItem('adminUsername');
                window.location.href = '/login.html';
            }

        } catch (error) {
            console.error('Erreur vérification auth:', error);
            window.location.href = '/login.html';
        }
    };
}

// Obtenir le token pour les requêtes API (uniquement si pas déjà défini)
if (typeof getAuthHeaders === 'undefined') {
    window.getAuthHeaders = function() {
        const token = localStorage.getItem('adminToken');
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    };
}