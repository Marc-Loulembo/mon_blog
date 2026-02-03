// Système de drag & drop pour réorganiser les sections

function initDragAndDrop() {
    const container = document.getElementById('sectionsListAdmin');
    
    if (!container) return;

    // Utiliser SortableJS
    const sortable = Sortable.create(container, {
        animation: 150,
        handle: '.drag-handle',
        ghostClass: 'sortable-ghost',
        chosenClass: 'sortable-chosen',
        dragClass: 'sortable-drag',
        
        onEnd: async function(evt) {
            // Récupérer le nouvel ordre
            const sectionCards = container.querySelectorAll('.section-admin-card');
            const newOrder = [];
            
            sectionCards.forEach((card, index) => {
                newOrder.push({
                    id: parseInt(card.dataset.sectionId),
                    position: index + 1
                });
            });

            // Envoyer au serveur
            await saveSectionsOrder(newOrder);
        }
    });
}

async function saveSectionsOrder(sections) {
    try {
        const response = await fetch('/api/sections/reorder', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ sections })
        });

        if (!response.ok) {
            alert('Erreur lors de la réorganisation');
            await loadAdminSections();
        } else {
            // Animation de confirmation
            gsap.to('.section-admin-card', {
                scale: 1.02,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            });
        }

    } catch (error) {
        console.error('Erreur sauvegarde ordre:', error);
        alert('Erreur lors de la réorganisation');
    }
}

// Styles CSS pour SortableJS
const style = document.createElement('style');
style.textContent = `
    .sortable-ghost {
        opacity: 0.4;
        background: #1a1a1a;
        border: 2px dashed #00ff88;
    }
    
    .sortable-chosen {
        cursor: grabbing;
    }
    
    .sortable-drag {
        opacity: 0.8;
    }
`;
document.head.appendChild(style);