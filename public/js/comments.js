// Système de commentaires

console.log('Module commentaires chargé');

// Fonction pour ajouter un bouton de commentaires à un élément
function addCommentButton(targetType, targetId, container) {
    const commentSection = document.createElement('div');
    commentSection.className = 'mt-4';
    
    const commentBtn = document.createElement('button');
    commentBtn.className = 'flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition';
    commentBtn.innerHTML = `
        <svg class="w-5 h-5 text-poetic-purple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"></path>
        </svg>
        <span class="comment-count">0</span> commentaires
    `;
    
    commentSection.appendChild(commentBtn);
    
    // Conteneur pour afficher les commentaires
    const commentsDisplay = document.createElement('div');
    commentsDisplay.className = 'comments-display hidden mt-4 space-y-2';
    commentSection.appendChild(commentsDisplay);
    
    // Formulaire d'ajout de commentaire
    const commentForm = document.createElement('div');
    commentForm.className = 'comment-form hidden mt-4';
    commentForm.innerHTML = `
        <textarea 
            class="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:border-poetic-purple transition resize-none"
            rows="3"
            placeholder="Votre commentaire..."
        ></textarea>
        <button class="submit-comment mt-2 px-4 py-2 bg-gradient-to-r from-gaming-primary to-poetic-purple text-black font-semibold rounded-lg hover:opacity-90 transition">
            Envoyer
        </button>
    `;
    commentSection.appendChild(commentForm);
    
    container.appendChild(commentSection);
    
    // Event listeners
    commentBtn.addEventListener('click', () => {
        toggleComments(targetType, targetId, commentsDisplay, commentForm);
    });
    
    const submitBtn = commentForm.querySelector('.submit-comment');
    const textarea = commentForm.querySelector('textarea');
    
    submitBtn.addEventListener('click', async () => {
        await submitComment(targetType, targetId, textarea, commentsDisplay, commentBtn);
    });
    
    // Charger le nombre de commentaires
    loadCommentCount(targetType, targetId, commentBtn);
}

async function toggleComments(targetType, targetId, commentsDisplay, commentForm) {
    if (commentsDisplay.classList.contains('hidden')) {
        // Afficher les commentaires
        await loadComments(targetType, targetId, commentsDisplay);
        commentsDisplay.classList.remove('hidden');
        commentForm.classList.remove('hidden');
    } else {
        // Cacher les commentaires
        commentsDisplay.classList.add('hidden');
        commentForm.classList.add('hidden');
    }
}

async function loadComments(targetType, targetId, container) {
    try {
        const response = await fetch(`/api/comments/${targetType}/${targetId}`);
        const comments = await response.json();
        
        if (comments.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-sm">Aucun commentaire pour le moment</p>';
            return;
        }
        
        container.innerHTML = comments.map(comment => `
            <div class="bg-gray-900/50 p-4 rounded-lg">
                <div class="flex items-center gap-2 mb-2">
                    <span class="font-semibold text-gaming-primary">${escapeHtml(comment.pseudo)}</span>
                    <span class="text-xs text-gray-500">${formatDate(comment.created_at)}</span>
                </div>
                <p class="text-gray-300">${escapeHtml(comment.content)}</p>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Erreur chargement commentaires:', error);
    }
}

async function loadCommentCount(targetType, targetId, button) {
    try {
        const response = await fetch(`/api/comments/${targetType}/${targetId}`);
        const comments = await response.json();
        
        const countSpan = button.querySelector('.comment-count');
        if (countSpan) {
            countSpan.textContent = comments.length;
        }
    } catch (error) {
        console.error('Erreur chargement nombre commentaires:', error);
    }
}

async function submitComment(targetType, targetId, textarea, commentsDisplay, commentBtn) {
    const content = textarea.value.trim();
    
    if (!content) {
        alert('Veuillez écrire un commentaire');
        return;
    }
    
    if (!userPseudo) {
        await showPseudoModal();
        if (!userPseudo) return;
    }
    
    try {
        const response = await fetch('/api/comments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pseudo: userPseudo,
                target_type: targetType,
                target_id: targetId,
                content: content
            })
        });
        
        if (response.ok) {
            textarea.value = '';
            
            // Animation GSAP
            gsap.from(textarea, {
                scale: 1.05,
                duration: 0.3
            });
            
            // Recharger les commentaires
            await loadComments(targetType, targetId, commentsDisplay);
            await loadCommentCount(targetType, targetId, commentBtn);
            
        } else {
            const data = await response.json();
            alert(data.error || 'Erreur lors de l\'envoi du commentaire');
        }
    } catch (error) {
        console.error('Erreur envoi commentaire:', error);
        alert('Erreur lors de l\'envoi du commentaire');
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;
    
    return date.toLocaleDateString('fr-FR');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}