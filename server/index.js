require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const { db, initDatabase } = require('./database');
const authMiddleware = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Sécurité
app.use(helmet({
    contentSecurityPolicy: false
}));
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Rate limiting pour éviter les abus
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

// Rate limiting strict pour login
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Trop de tentatives de connexion, réessayez dans 15 minutes'
});

// ========================================
// ROUTES AUTHENTIFICATION
// ========================================

// Login admin
app.post('/api/auth/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username et password requis' });
    }

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }

        if (!user) {
            return res.status(401).json({ error: 'Identifiants incorrects' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Identifiants incorrects' });
        }

        const token = jwt.sign(
            { userId: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, username: user.username });
    });
});

// Vérifier token
app.get('/api/auth/verify', authMiddleware, (req, res) => {
    res.json({ valid: true, userId: req.userId });
});

// ========================================
// ROUTES SECTIONS (ADMIN)
// ========================================

// Récupérer toutes les sections
app.get('/api/sections', (req, res) => {
    db.all('SELECT * FROM sections ORDER BY position ASC', (err, sections) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }
        res.json(sections);
    });
});

// Créer une section (ADMIN)
app.post('/api/sections', authMiddleware, (req, res) => {
    const { title, type } = req.body;

    if (!title || !type) {
        return res.status(400).json({ error: 'Title et type requis' });
    }

    db.get('SELECT MAX(position) as maxPos FROM sections', (err, row) => {
        const position = (row.maxPos || 0) + 1;

        db.run(
            'INSERT INTO sections (title, type, position) VALUES (?, ?, ?)',
            [title, type, position],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Erreur création section' });
                }
                res.json({ id: this.lastID, title, type, position });
            }
        );
    });
});

// Mettre à jour une section (ADMIN)
app.put('/api/sections/:id', authMiddleware, (req, res) => {
    const { id } = req.params;
    const { title, type, visible, layout } = req.body;

    db.run(
        'UPDATE sections SET title = ?, type = ?, visible = ?, layout = ? WHERE id = ?',
        [title, type, visible, layout || 'full', id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur mise à jour section' });
            }
            res.json({ success: true });
        }
    );
});

// Supprimer une section (ADMIN)
app.delete('/api/sections/:id', authMiddleware, (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM sections WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erreur suppression section' });
        }
        res.json({ success: true });
    });
});

// Réorganiser sections (ADMIN)
app.put('/api/sections/reorder', authMiddleware, (req, res) => {
    const { sections } = req.body;

    const stmt = db.prepare('UPDATE sections SET position = ? WHERE id = ?');

    sections.forEach((section, index) => {
        stmt.run(index + 1, section.id);
    });

    stmt.finalize((err) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur réorganisation' });
        }
        res.json({ success: true });
    });
});

// ========================================
// ROUTES ÉLÉMENTS (ADMIN)
// ========================================

// Récupérer éléments d'une section
app.get('/api/sections/:sectionId/elements', (req, res) => {
    const { sectionId } = req.params;

    db.all(
        'SELECT * FROM elements WHERE section_id = ? ORDER BY position ASC',
        [sectionId],
        (err, elements) => {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json(elements);
        }
    );
});

// Créer un élément (ADMIN)
app.post('/api/elements', authMiddleware, (req, res) => {
    const { section_id, type, content, metadata } = req.body;

    if (!section_id || !type) {
        return res.status(400).json({ error: 'section_id et type requis' });
    }

    db.get(
        'SELECT MAX(position) as maxPos FROM elements WHERE section_id = ?',
        [section_id],
        (err, row) => {
            const position = (row.maxPos || 0) + 1;

            db.run(
                'INSERT INTO elements (section_id, type, content, position, metadata) VALUES (?, ?, ?, ?, ?)',
                [section_id, type, content, position, metadata],
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Erreur création élément' });
                    }
                    res.json({ id: this.lastID, section_id, type, content, position, metadata });
                }
            );
        }
    );
});

// Supprimer un élément (ADMIN)
app.delete('/api/elements/:id', authMiddleware, (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM elements WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erreur suppression élément' });
        }
        res.json({ success: true });
    });
});

// ========================================
// ROUTES POKÉMON (ADMIN)
// ========================================

// Récupérer config Pokémon
app.get('/api/pokemon/config', (req, res) => {
    db.get('SELECT pokemon_ids FROM pokemon_config ORDER BY id DESC LIMIT 1', (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }
        res.json({ pokemon_ids: row ? JSON.parse(row.pokemon_ids) : [] });
    });
});

// Mettre à jour config Pokémon (ADMIN)
app.put('/api/pokemon/config', authMiddleware, (req, res) => {
    const { pokemon_ids } = req.body;

    if (!Array.isArray(pokemon_ids)) {
        return res.status(400).json({ error: 'pokemon_ids doit être un tableau' });
    }

    db.run(
        'UPDATE pokemon_config SET pokemon_ids = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1',
        [JSON.stringify(pokemon_ids)],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur mise à jour' });
            }
            res.json({ success: true });
        }
    );
});

// Générer des Pokémon aléatoires (ADMIN)
app.post('/api/pokemon/random', authMiddleware, (req, res) => {
    const { count = 10, max = 898 } = req.body;

    // Générer des IDs aléatoires uniques
    const ids = new Set();
    while (ids.size < count) {
        const randomId = Math.floor(Math.random() * max) + 1;
        ids.add(randomId);
    }
    const randomPokemons = Array.from(ids);

    db.run(
        'UPDATE pokemon_config SET pokemon_ids = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1',
        [JSON.stringify(randomPokemons)],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur mise à jour' });
            }
            res.json({ success: true, pokemon_ids: randomPokemons });
        }
    );
});

// ========================================
// ROUTES LIKES
// ========================================

// Récupérer likes d'une cible (sans targetId - pour le site global)
app.get('/api/likes/:targetType', (req, res) => {
    const { targetType } = req.params;

    db.get(
        'SELECT COUNT(*) as count FROM likes WHERE target_type = ? AND target_id IS NULL',
        [targetType],
        (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json({ count: row.count });
        }
    );
});

// Récupérer likes d'une cible spécifique (avec targetId)
app.get('/api/likes/:targetType/:targetId', (req, res) => {
    const { targetType, targetId } = req.params;

    db.get(
        'SELECT COUNT(*) as count FROM likes WHERE target_type = ? AND target_id = ?',
        [targetType, targetId],
        (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json({ count: row.count });
        }
    );
});

// Ajouter un like
app.post('/api/likes', (req, res) => {
    const { pseudo, target_type, target_id } = req.body;

    if (!pseudo || !target_type) {
        return res.status(400).json({ error: 'Pseudo et target_type requis' });
    }

    db.run(
        'INSERT INTO likes (pseudo, target_type, target_id) VALUES (?, ?, ?)',
        [pseudo, target_type, target_id || null],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(400).json({ error: 'Déjà liké' });
                }
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json({ success: true });
        }
    );
});

// ========================================
// ROUTES ÉCRITS
// ========================================

// Récupérer tous les écrits (public - uniquement publiés)
app.get('/api/writings', (req, res) => {
    const query = 'SELECT * FROM writings WHERE published = 1 ORDER BY created_at DESC';
    
    db.all(query, (err, writings) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }
        res.json(writings);
    });
});

// Récupérer tous les écrits (admin - tous)
app.get('/api/writings/all', authMiddleware, (req, res) => {
    db.all('SELECT * FROM writings ORDER BY created_at DESC', (err, writings) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }
        res.json(writings);
    });
});

// Récupérer un écrit par ID
app.get('/api/writings/:id', (req, res) => {
    const { id } = req.params;

    db.get('SELECT * FROM writings WHERE id = ?', [id], (err, writing) => {
        if (err) {
            return res.status(500).json({ error: 'Erreur serveur' });
        }
        if (!writing) {
            return res.status(404).json({ error: 'Écrit non trouvé' });
        }
        res.json(writing);
    });
});

// Créer un écrit (ADMIN)
app.post('/api/writings', authMiddleware, (req, res) => {
    const { title, content, tags, published } = req.body;

    if (!title || !content) {
        return res.status(400).json({ error: 'Title et content requis' });
    }

    db.run(
        'INSERT INTO writings (title, content, tags, published) VALUES (?, ?, ?, ?)',
        [title, content, tags || '[]', published || 1],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur création écrit' });
            }
            res.json({ id: this.lastID, title, content, tags, published });
        }
    );
});

// Mettre à jour un écrit (ADMIN)
app.put('/api/writings/:id', authMiddleware, (req, res) => {
    const { id } = req.params;
    const { title, content, tags, published } = req.body;

    db.run(
        'UPDATE writings SET title = ?, content = ?, tags = ?, published = ? WHERE id = ?',
        [title, content, tags, published, id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur mise à jour écrit' });
            }
            res.json({ success: true });
        }
    );
});

// Supprimer un écrit (ADMIN)
app.delete('/api/writings/:id', authMiddleware, (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM writings WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erreur suppression écrit' });
        }
        res.json({ success: true });
    });
});

// Récupérer écrits par tag
app.get('/api/writings/tag/:tag', (req, res) => {
    const { tag } = req.params;

    db.all(
        'SELECT * FROM writings WHERE published = 1 AND tags LIKE ? ORDER BY created_at DESC',
        [`%"${tag}"%`],
        (err, writings) => {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json(writings);
        }
    );
});

// ========================================
// ROUTES COMMENTAIRES
// ========================================

// Récupérer commentaires d'une cible
app.get('/api/comments/:targetType/:targetId', (req, res) => {
    const { targetType, targetId } = req.params;

    db.all(
        'SELECT * FROM comments WHERE target_type = ? AND target_id = ? AND approved = 1 ORDER BY created_at DESC',
        [targetType, targetId],
        (err, comments) => {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json(comments);
        }
    );
});

// Ajouter un commentaire
app.post('/api/comments', (req, res) => {
    const { pseudo, target_type, target_id, content } = req.body;

    if (!pseudo || !target_type || !target_id || !content) {
        return res.status(400).json({ error: 'Tous les champs sont requis' });
    }

    db.run(
        'INSERT INTO comments (pseudo, target_type, target_id, content) VALUES (?, ?, ?, ?)',
        [pseudo, target_type, target_id, content],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json({ id: this.lastID, success: true });
        }
    );
});

// ========================================
// INITIALISATION & DÉMARRAGE
// ========================================

initDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`\n🚀 Serveur Marc.L démarré sur http://localhost:${PORT}`);
            console.log(`📁 Base de données : server/database.sqlite`);
            console.log(`🔐 Admin par défaut : admin / admin123\n`);
        });
    })
    .catch((err) => {
        console.error('❌ Erreur initialisation base de données:', err);
        process.exit(1);
    });