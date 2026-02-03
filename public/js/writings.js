// Gestion des écrits

let currentEditingWriting = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Protéger la page admin
    await protectAdminPage();

    // Bouton de déconnexion
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Charger les écrits
    await loadWritings();

    // Bouton ajouter écrit
    const addWritingBtn = document.getElementById('addWritingBtn');
    if (addWritingBtn) {
        addWritingBtn.addEventListener('click', openAddWritingModal);
    }

    // Setup modal
    setupModal();
});

// Charger tous les écrits
async function loadWritings() {
    try {
        // En mode admin, charger tous les écrits (publiés et brouillons)
        const response = await fetch('/api/writings/all', {
            headers: getAuthHeaders()
        });
        const writings = await response.json();

        const container = document.getElementById('writingsList');
        container.innerHTML = '';

        if (writings.length === 0) {
            container.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center py-16 px-4">
                    <div class="w-20 h-20 bg-gray-800/50 rounded-2xl flex items-center justify-center mb-4">
                        <svg class="w-10 h-10 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </div>
                    <p class="text-gray-400 font-medium mb-1">Aucun écrit</p>
                    <p class="text-gray-600 text-sm">Cliquez sur "Nouvel Écrit" pour commencer</p>
                </div>
            `;
            return;
        }

        writings.forEach(writing => {
            const writingCard = createWritingCard(writing);
            container.appendChild(writingCard);
        });

    } catch (error) {
        console.error('Erreur chargement écrits:', error);
    }
}

// Créer une carte d'écrit
function createWritingCard(writing) {
    const div = document.createElement('div');
    div.className = 'writing-card bg-dark-card/50 border border-gray-800 rounded-xl hover:border-gaming-primary/30 transition-all duration-300 overflow-hidden group';

    const tags = writing.tags ? JSON.parse(writing.tags) : [];
    const preview = writing.content.substring(0, 120);

    div.innerHTML = `
        <div class="p-5">
            <!-- Header -->
            <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                    <h3 class="text-lg font-bold text-white mb-1 line-clamp-2 group-hover:text-gaming-primary transition">
                        ${escapeHtml(writing.title)}
                    </h3>
                    <p class="text-xs text-gray-500">${formatDate(writing.created_at)}</p>
                </div>
                <span class="ml-2 flex-shrink-0 px-2 py-1 text-xs rounded-md ${writing.published ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-400'}">
                    ${writing.published ? '✓' : '○'}
                </span>
            </div>

            <!-- Preview -->
            <p class="text-sm text-gray-400 mb-3 line-clamp-3 leading-relaxed">
                ${escapeHtml(preview)}${writing.content.length > 120 ? '...' : ''}
            </p>

            <!-- Tags -->
            ${tags.length > 0 ? `
                <div class="flex flex-wrap gap-1.5 mb-4">
                    ${tags.slice(0, 3).map(tag => `
                        <span class="px-2 py-0.5 bg-poetic-purple/10 text-poetic-purple text-xs rounded-md">
                            #${escapeHtml(tag)}
                        </span>
                    `).join('')}
                    ${tags.length > 3 ? `<span class="text-xs text-gray-600">+${tags.length - 3}</span>` : ''}
                </div>
            ` : '<div class="mb-4"></div>'}

            <!-- Actions -->
            <div class="flex gap-2">
                <button class="edit-writing flex-1 px-3 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 text-sm rounded-lg transition"
                        data-writing-id="${writing.id}">
                    Éditer
                </button>
                <button class="delete-writing px-3 py-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 text-sm rounded-lg transition"
                        data-writing-id="${writing.id}">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;

    // Event listeners
    const editBtn = div.querySelector('.edit-writing');
    editBtn.addEventListener('click', () => {
        openEditWritingModal(writing);
    });

    const deleteBtn = div.querySelector('.delete-writing');
    deleteBtn.addEventListener('click', () => {
        deleteWriting(writing.id);
    });

    return div;
}

// Setup modal
function setupModal() {
    const form = document.getElementById('writingForm');
    const cancelBtn = document.getElementById('cancelWritingBtn');
    const cancelBtn2 = document.getElementById('cancelWritingBtn2');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await saveWriting();
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeModal);
    }

    if (cancelBtn2) {
        cancelBtn2.addEventListener('click', closeModal);
    }
}

// Ouvrir modal ajout
function openAddWritingModal() {
    currentEditingWriting = null;
    document.getElementById('modalTitle').textContent = 'Nouvel Écrit';
    document.getElementById('writingForm').reset();
    document.getElementById('writingId').value = '';
    document.getElementById('writingPublished').checked = true;
    document.getElementById('writingModal').classList.remove('hidden');
}

// Ouvrir modal édition
function openEditWritingModal(writing) {
    currentEditingWriting = writing;
    document.getElementById('modalTitle').textContent = 'Éditer l\'Écrit';
    document.getElementById('writingId').value = writing.id;
    document.getElementById('writingTitle').value = writing.title;
    document.getElementById('writingContent').value = writing.content;
    
    const tags = writing.tags ? JSON.parse(writing.tags) : [];
    document.getElementById('writingTags').value = tags.join(', ');
    
    document.getElementById('writingPublished').checked = writing.published === 1;
    document.getElementById('writingModal').classList.remove('hidden');
}

// Fermer modal
function closeModal() {
    document.getElementById('writingModal').classList.add('hidden');
    currentEditingWriting = null;
}

// Sauvegarder écrit
async function saveWriting() {
    const id = document.getElementById('writingId').value;
    const title = document.getElementById('writingTitle').value.trim();
    const content = document.getElementById('writingContent').value.trim();
    const tagsInput = document.getElementById('writingTags').value.trim();
    const published = document.getElementById('writingPublished').checked ? 1 : 0;

    if (!title || !content) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
    }

    // Parser les tags
    const tags = tagsInput
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

    const data = {
        title,
        content,
        tags: JSON.stringify(tags),
        published
    };

    try {
        let response;
        if (id) {
            // Mise à jour
            response = await fetch(`/api/writings/${id}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(data)
            });
        } else {
            // Création
            response = await fetch('/api/writings', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(data)
            });
        }

        if (response.ok) {
            closeModal();
            await loadWritings();
        } else {
            const error = await response.json();
            alert(error.error || 'Erreur lors de la sauvegarde');
        }

    } catch (error) {
        console.error('Erreur sauvegarde écrit:', error);
        alert('Erreur lors de la sauvegarde');
    }
}

// Supprimer écrit
async function deleteWriting(writingId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet écrit ?')) {
        return;
    }

    try {
        const response = await fetch(`/api/writings/${writingId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await loadWritings();
        } else {
            alert('Erreur lors de la suppression');
        }

    } catch (error) {
        console.error('Erreur suppression écrit:', error);
        alert('Erreur lors de la suppression');
    }
}

// Formater date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Sécurité
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}