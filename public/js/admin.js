// Script principal pour l'interface admin

let currentEditingSection = null;

// Protéger la page admin
async function protectAdminPage() {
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
}

// Obtenir les headers d'authentification
function getAuthHeaders() {
    const token = localStorage.getItem('adminToken');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// Déconnexion
function logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    window.location.href = '/';
}

document.addEventListener('DOMContentLoaded', async () => {
    // Protéger la page admin
    await protectAdminPage();

    // Bouton de déconnexion
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Charger les sections
    await loadAdminSections();

    // Bouton ajouter section
    const addSectionBtn = document.getElementById('addSectionBtn');
    if (addSectionBtn) {
        addSectionBtn.addEventListener('click', openAddSectionModal);
    }

    // Bouton gérer Pokémon
    const managePokemonBtn = document.getElementById('managePokemonBtn');
    if (managePokemonBtn) {
        managePokemonBtn.addEventListener('click', openPokemonModal);
    }

    // Modals
    setupModals();
});

// Charger toutes les sections pour l'admin
async function loadAdminSections() {
    try {
        const response = await fetch('/api/sections');
        const sections = await response.json();

        const container = document.getElementById('sectionsListAdmin');
        container.innerHTML = '';

        if (sections.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">Aucune section créée. Cliquez sur "Ajouter une Section" pour commencer.</p>';
            return;
        }

        sections.forEach(section => {
            const sectionCard = createAdminSectionCard(section);
            container.appendChild(sectionCard);
        });

        // Initialiser le drag & drop
        initDragAndDrop();

    } catch (error) {
        console.error('Erreur chargement sections admin:', error);
    }
}

// Créer une carte de section pour l'admin
function createAdminSectionCard(section) {
    const div = document.createElement('div');
    div.className = 'section-admin-card bg-dark-card/50 border border-gray-800 rounded-lg hover:border-gaming-primary/30 transition p-4';
    div.dataset.sectionId = section.id;

    const layoutIcons = {
        'full': '⬜',
        'left': '◧',
        'right': '◨'
    };

    div.innerHTML = `
        <div class="flex items-start gap-3">
            <!-- Drag handle -->
            <button class="drag-handle flex-shrink-0 p-2 text-gray-600 hover:text-gray-400 cursor-move">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8h16M4 16h16"></path>
                </svg>
            </button>

            <!-- Content -->
            <div class="flex-1 min-w-0">
                <h3 class="text-base font-bold text-white mb-1 truncate">${escapeHtml(section.title)}</h3>
                <p class="text-xs text-gray-500">
                    ${section.type} · #${section.position} · ${layoutIcons[section.layout || 'full']} ${section.layout || 'full'}
                </p>
            </div>

            <!-- Controls - Compact -->
            <div class="flex-shrink-0 flex items-center gap-2">
                <!-- Layout selector -->
                <select class="layout-select px-2 py-1 bg-gray-900 border border-gray-700 rounded text-xs text-gray-400 focus:outline-none focus:ring-1 focus:ring-gaming-primary/50"
                        data-section-id="${section.id}">
                    <option value="full" ${(!section.layout || section.layout === 'full') ? 'selected' : ''}>⬜</option>
                    <option value="left" ${section.layout === 'left' ? 'selected' : ''}>◧</option>
                    <option value="right" ${section.layout === 'right' ? 'selected' : ''}>◨</option>
                </select>

                <!-- Visible toggle -->
                <button class="toggle-visibility p-1.5 rounded transition ${section.visible ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800'}"
                        data-section-id="${section.id}"
                        data-visible="${section.visible}">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        ${section.visible ? 
                            '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>' :
                            '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>'
                        }
                    </svg>
                </button>

                <!-- Edit button -->
                <button class="edit-section p-1.5 text-blue-400 hover:text-blue-300 bg-blue-900/20 hover:bg-blue-900/30 rounded transition"
                        data-section-id="${section.id}">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>

                <!-- Delete button -->
                <button class="delete-section p-1.5 text-red-400 hover:text-red-300 bg-red-900/20 hover:bg-red-900/30 rounded transition"
                        data-section-id="${section.id}">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;

    // Event listeners
    const layoutSelect = div.querySelector('.layout-select');
    layoutSelect.addEventListener('change', (e) => {
        updateSectionLayout(section.id, e.target.value, section);
    });

    const toggleVisible = div.querySelector('.toggle-visibility');
    toggleVisible.addEventListener('click', (e) => {
        e.preventDefault();
        const newVisible = e.currentTarget.dataset.visible === '1' ? 0 : 1;
        toggleSectionVisibility(section.id, newVisible === 1, section);
        e.currentTarget.dataset.visible = newVisible;
    });

    const editBtn = div.querySelector('.edit-section');
    editBtn.addEventListener('click', () => {
        openEditSectionModal(section);
    });

    const deleteBtn = div.querySelector('.delete-section');
    deleteBtn.addEventListener('click', () => {
        deleteSection(section.id);
    });

    return div;
}

// Update layout section
async function updateSectionLayout(sectionId, layout, section) {
    try {
        const response = await fetch(`/api/sections/${sectionId}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                title: section.title,
                type: section.type,
                visible: section.visible,
                layout: layout
            })
        });

        if (!response.ok) {
            alert('Erreur lors de la mise à jour du layout');
            await loadAdminSections();
        }

    } catch (error) {
        console.error('Erreur update layout:', error);
        alert('Erreur lors de la mise à jour du layout');
    }
}

// Toggle visibilité section
async function toggleSectionVisibility(sectionId, visible, section) {
    try {
        const updateResponse = await fetch(`/api/sections/${sectionId}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                title: section.title,
                type: section.type,
                visible: visible ? 1 : 0,
                layout: section.layout || 'full'
            })
        });

        if (!updateResponse.ok) {
            alert('Erreur lors de la mise à jour');
            await loadAdminSections();
        }

    } catch (error) {
        console.error('Erreur toggle visibilité:', error);
        alert('Erreur lors de la mise à jour');
    }
}

// Supprimer une section
async function deleteSection(sectionId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette section ?')) {
        return;
    }

    try {
        const response = await fetch(`/api/sections/${sectionId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await loadAdminSections();
        } else {
            alert('Erreur lors de la suppression');
        }

    } catch (error) {
        console.error('Erreur suppression section:', error);
        alert('Erreur lors de la suppression');
    }
}

// Ouvrir modal ajout section
function openAddSectionModal() {
    const modal = document.getElementById('addSectionModal');
    modal.classList.remove('hidden');

    const form = document.getElementById('addSectionForm');
    form.reset();
}

// Setup des modals
function setupModals() {
    // Modal Ajouter Section
    const addSectionForm = document.getElementById('addSectionForm');
    const cancelSectionBtn = document.getElementById('cancelSectionBtn');

    if (addSectionForm) {
        addSectionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await createSection();
        });
    }

    if (cancelSectionBtn) {
        cancelSectionBtn.addEventListener('click', () => {
            document.getElementById('addSectionModal').classList.add('hidden');
        });
    }

    // Modal Pokémon
    const savePokemonBtn = document.getElementById('savePokemonBtn');
    const cancelPokemonBtn = document.getElementById('cancelPokemonBtn');
    const randomPokemonBtn = document.getElementById('randomPokemonBtn');

    if (savePokemonBtn) {
        savePokemonBtn.addEventListener('click', savePokemonConfig);
    }

    if (cancelPokemonBtn) {
        cancelPokemonBtn.addEventListener('click', () => {
            document.getElementById('pokemonModal').classList.add('hidden');
        });
    }

    if (randomPokemonBtn) {
        randomPokemonBtn.addEventListener('click', generateRandomPokemon);
    }

    // Modal Éditer Section
    const saveEditBtn = document.getElementById('saveEditBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');

    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', () => {
            document.getElementById('editSectionModal').classList.add('hidden');
        });
    }
}

// Créer une section
async function createSection() {
    const title = document.getElementById('sectionTitle').value.trim();
    const type = document.getElementById('sectionType').value;

    if (!title) {
        alert('Veuillez entrer un titre');
        return;
    }

    try {
        const response = await fetch('/api/sections', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ title, type })
        });

        if (response.ok) {
            document.getElementById('addSectionModal').classList.add('hidden');
            await loadAdminSections();
        } else {
            const data = await response.json();
            alert(data.error || 'Erreur lors de la création');
        }

    } catch (error) {
        console.error('Erreur création section:', error);
        alert('Erreur lors de la création');
    }
}

// Ouvrir modal Pokémon
async function openPokemonModal() {
    const modal = document.getElementById('pokemonModal');
    modal.classList.remove('hidden');

    try {
        const response = await fetch('/api/pokemon/config');
        const data = await response.json();

        const input = document.getElementById('pokemonIds');
        input.value = data.pokemon_ids.join(', ');

    } catch (error) {
        console.error('Erreur chargement config Pokémon:', error);
    }
}

// Sauvegarder config Pokémon
async function savePokemonConfig() {
    const input = document.getElementById('pokemonIds').value;
    
    // Parser les IDs
    const ids = input.split(',')
        .map(id => parseInt(id.trim()))
        .filter(id => !isNaN(id) && id > 0 && id <= 1025);

    if (ids.length === 0) {
        alert('Veuillez entrer des IDs valides (1-1025)');
        return;
    }

    try {
        const response = await fetch('/api/pokemon/config', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ pokemon_ids: ids })
        });

        if (response.ok) {
            document.getElementById('pokemonModal').classList.add('hidden');
            alert('Configuration Pokémon mise à jour ! Rechargez la page principale pour voir les changements.');
        } else {
            alert('Erreur lors de la mise à jour');
        }

    } catch (error) {
        console.error('Erreur sauvegarde config Pokémon:', error);
        alert('Erreur lors de la sauvegarde');
    }
}

// Ouvrir modal édition section
async function openEditSectionModal(section) {
    currentEditingSection = section;
    const modal = document.getElementById('editSectionModal');
    const content = document.getElementById('editSectionContent');

    modal.classList.remove('hidden');

    // Afficher un loader
    content.innerHTML = '<p class="text-center text-gray-400">Chargement...</p>';

    try {
        // Charger les éléments de la section
        const response = await fetch(`/api/sections/${section.id}/elements`);
        const elements = await response.json();

        // Générer le formulaire selon le type
        content.innerHTML = generateEditForm(section, elements);

        // Ajouter les event listeners
        setupEditFormListeners(section, elements);

    } catch (error) {
        console.error('Erreur chargement section:', error);
        content.innerHTML = '<p class="text-center text-red-400">Erreur de chargement</p>';
    }
}

// Générer formulaire d'édition
function generateEditForm(section, elements) {
    let html = `
        <div class="mb-6 bg-gradient-to-r from-gaming-primary/10 to-poetic-purple/10 p-4 rounded-lg border border-gaming-primary/30">
            <h4 class="text-xl font-bold mb-2">${escapeHtml(section.title)}</h4>
            <p class="text-sm text-gray-400">Type: <span class="text-gaming-primary">${section.type}</span></p>
            <p class="text-xs text-gray-500 mt-2">
                💡 Cette section peut contenir plusieurs éléments (textes, images, citations, poèmes, etc.)
            </p>
        </div>
        
        <div class="mb-6">
            <button id="addElementBtn" class="w-full px-6 py-3 bg-gradient-to-r from-gaming-primary to-poetic-purple text-black font-semibold rounded-lg hover:opacity-90 transition transform hover:scale-105 flex items-center justify-center gap-2">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                </svg>
                Ajouter un élément à cette section
            </button>
        </div>
        
        <div id="elementsListEdit" class="space-y-3">
    `;

    if (elements.length === 0) {
        html += `
            <div class="text-center py-8 bg-gray-900/30 rounded-lg border border-dashed border-gray-700">
                <svg class="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                <p class="text-gray-500 font-medium">Cette section est vide</p>
                <p class="text-gray-600 text-sm mt-1">Cliquez sur "Ajouter un élément" pour commencer</p>
            </div>
        `;
    } else {
        html += `<div class="mb-3 text-sm text-gray-400">
            <strong>${elements.length}</strong> élément(s) dans cette section :
        </div>`;
        
        elements.forEach((element, index) => {
            html += generateElementEditCard(element, index + 1);
        });
    }

    html += `
        </div>
        
        <div id="addElementForm" class="hidden mt-6 p-6 bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg border border-gaming-primary/30 shadow-xl">
            <div class="flex items-center justify-between mb-4">
                <h5 class="font-bold text-lg text-gaming-primary">✨ Nouvel élément</h5>
                <button id="cancelNewElement" class="text-gray-400 hover:text-white transition">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>
            
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-300 mb-2">Type d'élément</label>
                <select id="newElementType" class="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:border-gaming-primary transition">
                    <option value="text">📝 Texte / Paragraphe</option>
                    <option value="image">🖼️ Image (URL)</option>
                    <option value="quote">💬 Citation</option>
                    <option value="poem">✍️ Poème</option>
                </select>
            </div>
            
            <div class="mb-4">
                <label class="block text-sm font-medium text-gray-300 mb-2">Contenu</label>
                <textarea id="newElementContent" rows="5" class="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:border-gaming-primary transition resize-none" placeholder="Entrez votre contenu ici..."></textarea>
            </div>
            
            <div id="metadataFields" class="hidden mb-4">
                <label class="block text-sm font-medium text-gray-300 mb-2">Auteur de la citation</label>
                <input type="text" id="elementAuthor" class="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:border-gaming-primary transition" placeholder="Ex: Albert Einstein">
            </div>
            
            <div class="flex gap-4">
                <button id="saveNewElement" class="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:opacity-90 text-white font-semibold rounded-lg transition transform hover:scale-105">
                    ✓ Ajouter l'élément
                </button>
            </div>
        </div>
    `;

    return html;
}

// Générer carte d'élément
function generateElementEditCard(element, index) {
    const typeIcons = {
        'text': '📝',
        'image': '🖼️',
        'quote': '💬',
        'poem': '✍️'
    };
    
    const typeNames = {
        'text': 'Texte',
        'image': 'Image',
        'quote': 'Citation',
        'poem': 'Poème'
    };

    let preview = escapeHtml(element.content || '').substring(0, 150);
    if (element.type === 'image') {
        preview = `<img src="${escapeHtml(element.content)}" alt="Preview" class="w-20 h-20 object-cover rounded">`;
    }

    return `
        <div class="element-edit-card bg-gray-900/70 p-4 rounded-lg border border-gray-700 hover:border-gaming-primary/50 transition" data-element-id="${element.id}">
            <div class="flex justify-between items-start gap-4">
                <div class="flex-1">
                    <div class="flex items-center gap-2 mb-2">
                        <span class="text-lg">${typeIcons[element.type] || '📄'}</span>
                        <span class="text-xs font-semibold text-gaming-primary uppercase">${typeNames[element.type] || element.type}</span>
                        ${index ? `<span class="text-xs text-gray-600">#${index}</span>` : ''}
                    </div>
                    <div class="text-gray-300 text-sm">
                        ${element.type === 'image' ? preview : `<p class="line-clamp-3">${preview}${element.content.length > 150 ? '...' : ''}</p>`}
                    </div>
                </div>
                <button class="delete-element px-3 py-2 bg-red-600/80 hover:bg-red-600 text-white text-sm rounded-lg transition flex-shrink-0"
                        data-element-id="${element.id}">
                    🗑️ Supprimer
                </button>
            </div>
        </div>
    `;
}

// Setup listeners du formulaire d'édition
function setupEditFormListeners(section, elements) {
    // Bouton ajouter élément
    const addElementBtn = document.getElementById('addElementBtn');
    const addElementForm = document.getElementById('addElementForm');
    const newElementType = document.getElementById('newElementType');

    if (addElementBtn) {
        addElementBtn.addEventListener('click', () => {
            addElementForm.classList.toggle('hidden');
        });
    }

    // Afficher champ auteur pour citations
    if (newElementType) {
        newElementType.addEventListener('change', (e) => {
            const metadataFields = document.getElementById('metadataFields');
            if (e.target.value === 'quote') {
                metadataFields.classList.remove('hidden');
            } else {
                metadataFields.classList.add('hidden');
            }
        });
    }

    // Sauvegarder nouvel élément
    const saveNewElement = document.getElementById('saveNewElement');
    if (saveNewElement) {
        saveNewElement.addEventListener('click', () => {
            addElementToSection(section.id);
        });
    }

    // Annuler ajout
    const cancelNewElement = document.getElementById('cancelNewElement');
    if (cancelNewElement) {
        cancelNewElement.addEventListener('click', () => {
            addElementForm.classList.add('hidden');
        });
    }

    // Supprimer éléments
    const deleteButtons = document.querySelectorAll('.delete-element');
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const elementId = e.target.dataset.elementId;
            deleteElement(elementId, section);
        });
    });
}

// Ajouter un élément à une section
async function addElementToSection(sectionId) {
    const type = document.getElementById('newElementType').value;
    const content = document.getElementById('newElementContent').value.trim();
    const author = document.getElementById('elementAuthor').value.trim();

    if (!content) {
        alert('Veuillez entrer un contenu');
        return;
    }

    let metadata = null;
    if (type === 'quote' && author) {
        metadata = JSON.stringify({ author });
    }

    try {
        const response = await fetch('/api/elements', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                section_id: sectionId,
                type,
                content,
                metadata
            })
        });

        if (response.ok) {
            // Recharger la modal
            const section = currentEditingSection;
            await openEditSectionModal(section);
        } else {
            alert('Erreur lors de l\'ajout');
        }

    } catch (error) {
        console.error('Erreur ajout élément:', error);
        alert('Erreur lors de l\'ajout');
    }
}

// Supprimer un élément
async function deleteElement(elementId, section) {
    if (!confirm('Supprimer cet élément ?')) {
        return;
    }

    try {
        const response = await fetch(`/api/elements/${elementId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await openEditSectionModal(section);
        } else {
            alert('Erreur lors de la suppression');
        }

    } catch (error) {
        console.error('Erreur suppression élément:', error);
        alert('Erreur lors de la suppression');
    }
}

// Générer des Pokémon aléatoires
async function generateRandomPokemon() {
    const btn = document.getElementById('randomPokemonBtn');
    const originalText = btn.textContent;
    btn.textContent = '⏳ Génération...';
    btn.disabled = true;

    try {
        const response = await fetch('/api/pokemon/random', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                count: 10,
                max: 898
            })
        });

        if (response.ok) {
            const data = await response.json();
            const input = document.getElementById('pokemonIds');
            input.value = data.pokemon_ids.join(', ');
            
            // Animation
            gsap.from(input, {
                scale: 1.05,
                duration: 0.3
            });
        } else {
            alert('Erreur lors de la génération');
        }

    } catch (error) {
        console.error('Erreur génération Pokémon:', error);
        alert('Erreur lors de la génération');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

// Sécurité
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}