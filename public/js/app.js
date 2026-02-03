// Script principal pour la page visiteur

let userPseudo = localStorage.getItem('userPseudo') || null;

document.addEventListener('DOMContentLoaded', async () => {
    
    // Toggle theme
    const themeToggle = document.getElementById('themeToggle');
    const html = document.documentElement;

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            if (html.classList.contains('dark')) {
                html.classList.remove('dark');
                localStorage.setItem('theme', 'light');
            } else {
                html.classList.add('dark');
                localStorage.setItem('theme', 'dark');
            }
        });
    }

    // Charger le thème sauvegardé (par défaut dark)
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'dark') {
        html.classList.add('dark');
    } else {
        html.classList.remove('dark');
    }

    // Bouton Admin
    const adminBtn = document.getElementById('adminBtn');
    if (adminBtn) {
        adminBtn.addEventListener('click', () => {
            window.location.href = '/login.html';
        });
    }

    // Charger les sections
    await loadSections();

    // Charger les écrits
    await loadPublicWritings();

    // Charger les likes du site
    await loadSiteLikes();

    // Bouton like du site
    const siteLikeBtn = document.getElementById('siteLikeBtn');
    if (siteLikeBtn) {
        siteLikeBtn.addEventListener('click', handleSiteLike);
    }
});

// Charger toutes les sections
async function loadSections() {
    try {
        const response = await fetch('/api/sections');
        const sections = await response.json();

        const container = document.getElementById('sectionsContainer');
        container.innerHTML = '';

        const visibleSections = sections.filter(s => s.visible === 1);

        let i = 0;
        while (i < visibleSections.length) {
            const currentSection = visibleSections[i];
            const nextSection = visibleSections[i + 1];

            // Si la section actuelle est "left" et la suivante est "right", créer un row
            if (currentSection.layout === 'left' && nextSection && nextSection.layout === 'right') {
                const row = document.createElement('div');
                row.className = 'grid grid-cols-1 md:grid-cols-2 gap-8';
                
                const leftSection = await createSectionElement(currentSection);
                const rightSection = await createSectionElement(nextSection);
                
                row.appendChild(leftSection);
                row.appendChild(rightSection);
                container.appendChild(row);
                
                i += 2; // Sauter les deux sections
            } else {
                // Section pleine largeur
                const sectionElement = await createSectionElement(currentSection);
                container.appendChild(sectionElement);
                i++;
            }
        }

        // Animation GSAP d'apparition
        gsap.from('.section-card', {
            opacity: 0,
            y: 50,
            duration: 0.8,
            stagger: 0.2,
            ease: 'power3.out'
        });

    } catch (error) {
        console.error('Erreur chargement sections:', error);
    }
}

// Créer un élément de section
async function createSectionElement(section) {
    const div = document.createElement('div');
    div.className = 'section-card bg-dark-card p-8 rounded-2xl border border-gray-800';
    div.dataset.sectionId = section.id;

    // Titre de la section
    const title = document.createElement('h2');
    title.className = 'text-3xl font-bold mb-6 bg-gradient-to-r from-gaming-primary to-poetic-purple bg-clip-text text-transparent';
    title.textContent = section.title;
    div.appendChild(title);

    // Charger les éléments de la section
    const elements = await loadSectionElements(section.id);
    
    const elementsContainer = document.createElement('div');
    elementsContainer.className = 'space-y-4';

    elements.forEach(element => {
        const elementDiv = createElementDisplay(element);
        elementsContainer.appendChild(elementDiv);
    });

    div.appendChild(elementsContainer);

    // Système de likes et commentaires pour la section
    const interactionDiv = document.createElement('div');
    interactionDiv.className = 'mt-6 pt-6 border-t border-gray-700 flex gap-4';
    
    const likeBtn = createLikeButton('section', section.id);
    interactionDiv.appendChild(likeBtn);

    div.appendChild(interactionDiv);

    return div;
}

// Charger les éléments d'une section
async function loadSectionElements(sectionId) {
    try {
        const response = await fetch(`/api/sections/${sectionId}/elements`);
        return await response.json();
    } catch (error) {
        console.error('Erreur chargement éléments:', error);
        return [];
    }
}

// Afficher un élément selon son type
function createElementDisplay(element) {
    const div = document.createElement('div');
    div.className = 'element-item p-4 bg-gray-900/50 rounded-lg';

    switch (element.type) {
        case 'text':
            div.innerHTML = `<p class="text-gray-300 leading-relaxed">${escapeHtml(element.content)}</p>`;
            break;

        case 'image':
            div.innerHTML = `<img src="${escapeHtml(element.content)}" alt="Image" class="w-full rounded-lg shadow-lg">`;
            break;

        case 'quote':
            const metadata = element.metadata ? JSON.parse(element.metadata) : {};
            div.innerHTML = `
                <blockquote class="border-l-4 border-gaming-primary pl-4 italic text-lg text-gray-300">
                    "${escapeHtml(element.content)}"
                    ${metadata.author ? `<footer class="text-sm text-gray-500 mt-2">— ${escapeHtml(metadata.author)}</footer>` : ''}
                </blockquote>
            `;
            break;

        case 'poem':
            div.innerHTML = `<pre class="font-serif text-gray-300 whitespace-pre-wrap leading-relaxed">${escapeHtml(element.content)}</pre>`;
            break;

        default:
            div.innerHTML = `<p class="text-gray-500">Type d'élément non pris en charge: ${element.type}</p>`;
    }

    return div;
}

// Créer un bouton de like
function createLikeButton(targetType, targetId) {
    const div = document.createElement('div');
    div.className = 'flex items-center gap-2';

    const button = document.createElement('button');
    button.className = 'flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition';
    button.innerHTML = `
        <svg class="w-5 h-5 text-gaming-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
        </svg>
        <span class="like-count">0</span> likes
    `;

    button.addEventListener('click', () => handleLike(targetType, targetId, button));

    div.appendChild(button);

    // Charger le nombre de likes
    loadLikeCount(targetType, targetId, button);

    return div;
}

// Charger le nombre de likes
async function loadLikeCount(targetType, targetId, button) {
    try {
        const url = targetId 
            ? `/api/likes/${targetType}/${targetId}`
            : `/api/likes/${targetType}`;
        
        const response = await fetch(url);
        const data = await response.json();

        const countSpan = button.querySelector('.like-count');
        if (countSpan) {
            countSpan.textContent = data.count;
        }
    } catch (error) {
        console.error('Erreur chargement likes:', error);
    }
}

// Gérer un like
async function handleLike(targetType, targetId, button) {
    if (!userPseudo) {
        await showPseudoModal();
        if (!userPseudo) return;
    }

    try {
        const response = await fetch('/api/likes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pseudo: userPseudo,
                target_type: targetType,
                target_id: targetId
            })
        });

        if (response.ok) {
            // Animation GSAP
            gsap.to(button, {
                scale: 1.2,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            });

            // Recharger le compteur
            loadLikeCount(targetType, targetId, button);
        } else {
            const data = await response.json();
            alert(data.error || 'Erreur lors du like');
        }
    } catch (error) {
        console.error('Erreur like:', error);
        alert('Erreur lors du like');
    }
}

// Like du site
async function loadSiteLikes() {
    try {
        const response = await fetch('/api/likes/site');
        const data = await response.json();
        
        const countSpan = document.getElementById('siteLikeCount');
        if (countSpan) {
            countSpan.textContent = data.count;
        }
    } catch (error) {
        console.error('Erreur chargement likes site:', error);
    }
}

async function handleSiteLike() {
    if (!userPseudo) {
        await showPseudoModal();
        if (!userPseudo) return;
    }

    try {
        const response = await fetch('/api/likes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pseudo: userPseudo,
                target_type: 'site',
                target_id: null
            })
        });

        if (response.ok) {
            const btn = document.getElementById('siteLikeBtn');
            
            gsap.to(btn, {
                scale: 1.1,
                duration: 0.3,
                yoyo: true,
                repeat: 1
            });

            await loadSiteLikes();
        } else {
            const data = await response.json();
            alert(data.error || 'Erreur lors du like');
        }
    } catch (error) {
        console.error('Erreur like site:', error);
        alert('Erreur lors du like');
    }
}

// Modal pour demander le pseudo
function showPseudoModal() {
    return new Promise((resolve) => {
        const modal = document.getElementById('pseudoModal');
        const input = document.getElementById('pseudoInput');
        const confirmBtn = document.getElementById('pseudoConfirm');
        const cancelBtn = document.getElementById('pseudoCancel');

        modal.classList.remove('hidden');
        input.value = '';
        input.focus();

        const handleConfirm = () => {
            const pseudo = input.value.trim();
            if (pseudo) {
                userPseudo = pseudo;
                localStorage.setItem('userPseudo', pseudo);
                modal.classList.add('hidden');
                cleanup();
                resolve(true);
            } else {
                alert('Veuillez entrer un pseudo');
            }
        };

        const handleCancel = () => {
            modal.classList.add('hidden');
            cleanup();
            resolve(false);
        };

        const cleanup = () => {
            confirmBtn.removeEventListener('click', handleConfirm);
            cancelBtn.removeEventListener('click', handleCancel);
            input.removeEventListener('keypress', handleKeyPress);
        };

        const handleKeyPress = (e) => {
            if (e.key === 'Enter') {
                handleConfirm();
            }
        };

        confirmBtn.addEventListener('click', handleConfirm);
        cancelBtn.addEventListener('click', handleCancel);
        input.addEventListener('keypress', handleKeyPress);
    });
}

// Charger les écrits publiés
async function loadPublicWritings() {
    try {
        // Charger les écrits publiés
        const response = await fetch('/api/writings');
        
        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}: ${response.statusText}`);
        }

        const writings = await response.json();
        console.log('Écrits PUBLIÉS chargés:', writings.length, writings);

        const carousel = document.getElementById('writingsCarousel');
        if (!carousel) {
            console.error('Élément #writingsCarousel introuvable');
            return;
        }

        carousel.innerHTML = '';

        if (writings.length === 0) {
            carousel.innerHTML = `
                <div class="w-full text-center py-16 px-4">
                    <div class="inline-flex items-center justify-center w-16 h-16 bg-gray-800 rounded-full mb-4">
                        <svg class="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </div>
                    <p class="text-gray-400 font-medium mb-2">Aucun écrit publié</p>
                    <p class="text-gray-600 text-sm">Les écrits apparaîtront ici une fois publiés</p>
                </div>
            `;
            return;
        }

        // Afficher tous les écrits dans le carrousel
        writings.forEach((writing, index) => {
            console.log(`Création carte ${index + 1}:`, writing.title);
            const writingCard = createPublicWritingCard(writing);
            carousel.appendChild(writingCard);
        });

        console.log(`✅ ${writings.length} carte(s) ajoutée(s) au DOM`);

        // Charger tous les tags uniques
        loadAllTags(writings);

        // Setup navigation carrousel
        setupCarouselNavigation();

        // Animation GSAP - Attendre que le DOM soit prêt
        setTimeout(() => {
            const cards = document.querySelectorAll('.writing-public-card');
            console.log(`Animation GSAP sur ${cards.length} cartes`);
            
            if (cards.length > 0) {
                gsap.from(cards, {
                    opacity: 0,
                    x: 30,
                    duration: 0.5,
                    stagger: 0.08,
                    ease: 'power2.out'
                });
            }
        }, 100);

    } catch (error) {
        console.error('Erreur chargement écrits:', error);
        const carousel = document.getElementById('writingsCarousel');
        if (carousel) {
            carousel.innerHTML = `
                <div class="w-full text-center py-16 px-4">
                    <p class="text-red-400 font-medium mb-2">Erreur de chargement</p>
                    <p class="text-gray-600 text-sm">${error.message}</p>
                    <p class="text-gray-600 text-xs mt-2">Vérifiez que le serveur est démarré</p>
                </div>
            `;
        }
    }
}

// Créer une carte d'écrit publique
function createPublicWritingCard(writing) {
    const div = document.createElement('div');
    // Largeur fixe importante pour que toutes les cartes soient visibles
    div.className = 'writing-public-card flex-shrink-0 w-72 sm:w-80 bg-gray-900 p-5 rounded-xl border border-gray-700 hover:border-gaming-primary/50 transition-all duration-300';
    div.style.minWidth = '18rem'; // Force une largeur minimum
    
    const tags = writing.tags ? JSON.parse(writing.tags) : [];
    const preview = writing.content.substring(0, 120);

    div.innerHTML = `
        <div class="mb-4">
            <h3 class="text-lg font-bold text-white mb-2 leading-tight">
                ${escapeHtml(writing.title)}
            </h3>
            <p class="text-xs text-gray-400">${formatDateShort(writing.created_at)}</p>
        </div>

        <p class="text-gray-300 text-sm mb-4 line-clamp-3 leading-relaxed">
            ${escapeHtml(preview)}${writing.content.length > 120 ? '...' : ''}
        </p>

        ${tags.length > 0 ? `
            <div class="flex flex-wrap gap-1.5 mb-4">
                ${tags.slice(0, 3).map(tag => `
                    <span class="px-2 py-0.5 bg-poetic-purple/20 text-poetic-purple text-xs rounded">
                        #${escapeHtml(tag)}
                    </span>
                `).join('')}
                ${tags.length > 3 ? `<span class="text-xs text-gray-500">+${tags.length - 3}</span>` : ''}
            </div>
        ` : '<div class="mb-4"></div>'}

        <button class="read-more-btn w-full py-2.5 text-sm font-medium text-white bg-gradient-to-r from-gaming-primary/20 to-poetic-purple/20 hover:from-gaming-primary/30 hover:to-poetic-purple/30 border border-gaming-primary/30 rounded-lg transition">
            Lire
        </button>
    `;

    // Event listener pour ouvrir la modal
    const readBtn = div.querySelector('.read-more-btn');
    readBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openWritingReadModal(writing);
    });

    return div;
}

// Setup navigation carrousel
function setupCarouselNavigation() {
    const carousel = document.getElementById('writingsCarousel');
    const container = document.getElementById('writingsContainer');
    const prevBtn = document.getElementById('writingsPrev');
    const nextBtn = document.getElementById('writingsNext');

    if (!carousel || !prevBtn || !nextBtn) return;

    // Largeur d'une carte + gap
    const scrollAmount = 400; // Ajusté pour bien scroller

    prevBtn.addEventListener('click', () => {
        container.scrollBy({
            left: -scrollAmount,
            behavior: 'smooth'
        });
    });

    nextBtn.addEventListener('click', () => {
        container.scrollBy({
            left: scrollAmount,
            behavior: 'smooth'
        });
    });

    // Masquer/afficher les boutons selon la position
    container.addEventListener('scroll', () => {
        const scrollLeft = container.scrollLeft;
        const maxScroll = container.scrollWidth - container.clientWidth;

        prevBtn.style.opacity = scrollLeft > 10 ? '1' : '0.5';
        nextBtn.style.opacity = scrollLeft < maxScroll - 10 ? '1' : '0.5';
    });
}

// Ouvrir modal de lecture d'écrit
function openWritingReadModal(writing) {
    const modal = document.getElementById('writingReadModal');
    const title = document.getElementById('writingModalTitle');
    const date = document.getElementById('writingModalDate');
    const content = document.getElementById('writingModalContent');
    const tagsContainer = document.getElementById('writingModalTags');
    const likeBtn = document.getElementById('writingModalLike');
    const likeCount = document.getElementById('writingModalLikeCount');

    // Remplir le contenu
    title.textContent = writing.title;
    date.textContent = formatDateShort(writing.created_at);
    content.textContent = writing.content;

    // Tags
    const tags = writing.tags ? JSON.parse(writing.tags) : [];
    tagsContainer.innerHTML = tags.map(tag => `
        <span class="px-2 py-1 bg-poetic-purple/10 text-poetic-purple text-xs rounded">
            #${escapeHtml(tag)}
        </span>
    `).join('');

    // Charger les likes
    loadWritingLikes(writing.id, likeCount);

    // Event listener pour like
    likeBtn.onclick = () => handleWritingLike(writing.id, likeCount);

    // Afficher la modal
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Animation GSAP
    gsap.from('#writingReadModal > div', {
        opacity: 0,
        y: 30,
        duration: 0.4,
        ease: 'power3.out'
    });
}

// Fermer modal
const closeWritingModalBtn = document.getElementById('closeWritingModal');
if (closeWritingModalBtn) {
    closeWritingModalBtn.addEventListener('click', closeWritingReadModal);
}

function closeWritingReadModal() {
    const modal = document.getElementById('writingReadModal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
}

// Charger les likes d'un écrit
async function loadWritingLikes(writingId, countElement) {
    try {
        const response = await fetch(`/api/likes/writing/${writingId}`);
        const data = await response.json();
        countElement.textContent = data.count;
    } catch (error) {
        console.error('Erreur chargement likes écrit:', error);
    }
}

// Gérer like d'écrit
async function handleWritingLike(writingId, countElement) {
    if (!userPseudo) {
        await showPseudoModal();
        if (!userPseudo) return;
    }

    try {
        const response = await fetch('/api/likes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pseudo: userPseudo,
                target_type: 'writing',
                target_id: writingId
            })
        });

        if (response.ok) {
            gsap.to('#writingModalLike', {
                scale: 1.1,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            });
            loadWritingLikes(writingId, countElement);
        } else {
            const data = await response.json();
            alert(data.error || 'Erreur lors du like');
        }
    } catch (error) {
        console.error('Erreur like écrit:', error);
        alert('Erreur lors du like');
    }
}

// Charger tous les tags
function loadAllTags(writings) {
    const allTags = new Set();
    writings.forEach(writing => {
        if (writing.tags) {
            const tags = JSON.parse(writing.tags);
            tags.forEach(tag => allTags.add(tag));
        }
    });

    const tagsFilter = document.getElementById('tagsFilter');
    if (allTags.size > 0) {
        tagsFilter.innerHTML = `
            <button class="tag-filter active px-3 py-1 text-sm rounded-lg bg-gaming-primary/20 text-gaming-primary" data-tag="all">
                Tous
            </button>
            ${Array.from(allTags).slice(0, 5).map(tag => `
                <button class="tag-filter px-3 py-1 text-sm rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition" data-tag="${escapeHtml(tag)}">
                    #${escapeHtml(tag)}
                </button>
            `).join('')}
        `;

        // Event listeners pour filtres
        document.querySelectorAll('.tag-filter').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tag = e.target.dataset.tag;
                filterWritingsByTag(tag, writings);
                
                // Update active state
                document.querySelectorAll('.tag-filter').forEach(b => {
                    b.classList.remove('active', 'bg-gaming-primary/20', 'text-gaming-primary');
                    b.classList.add('bg-gray-800', 'text-gray-400');
                });
                e.target.classList.add('active', 'bg-gaming-primary/20', 'text-gaming-primary');
                e.target.classList.remove('bg-gray-800', 'text-gray-400');
            });
        });
    }
}

// Filtrer les écrits par tag
function filterWritingsByTag(tag, allWritings) {
    const carousel = document.getElementById('writingsCarousel');
    carousel.innerHTML = '';

    let filtered = allWritings;
    if (tag !== 'all') {
        filtered = allWritings.filter(writing => {
            if (!writing.tags) return false;
            const tags = JSON.parse(writing.tags);
            return tags.includes(tag);
        });
    }

    console.log(`Filtrage par tag "${tag}": ${filtered.length} écrit(s) trouvé(s)`);

    if (filtered.length === 0) {
        carousel.innerHTML = `
            <div class="w-full text-center py-12">
                <p class="text-gray-500">Aucun écrit avec ce tag</p>
            </div>
        `;
        return;
    }

    filtered.forEach((writing, index) => {
        console.log(`Affichage carte filtrée ${index + 1}:`, writing.title);
        const writingCard = createPublicWritingCard(writing);
        carousel.appendChild(writingCard);
    });

    console.log(`✅ ${filtered.length} carte(s) affichée(s) après filtrage`);

    // Reset scroll position
    document.getElementById('writingsContainer').scrollLeft = 0;

    // Animation
    setTimeout(() => {
        const cards = document.querySelectorAll('.writing-public-card');
        if (cards.length > 0) {
            gsap.from(cards, {
                opacity: 0,
                x: 20,
                duration: 0.4,
                stagger: 0.05,
                ease: 'power2.out'
            });
        }
    }, 50);
}

// Formater date courte
function formatDateShort(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const days = Math.floor(diff / 86400000);
    
    if (days === 0) return 'Aujourd\'hui';
    if (days === 1) return 'Hier';
    if (days < 7) return `Il y a ${days} jours`;
    
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Sécurité : échapper le HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}