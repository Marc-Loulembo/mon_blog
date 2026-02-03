const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

function initDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Table utilisateurs admin
            db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Table sections
            db.run(`
                CREATE TABLE IF NOT EXISTS sections (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    type TEXT NOT NULL,
                    position INTEGER NOT NULL,
                    visible INTEGER DEFAULT 1,
                    layout TEXT DEFAULT 'full',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Table éléments
            db.run(`
                CREATE TABLE IF NOT EXISTS elements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    section_id INTEGER NOT NULL,
                    type TEXT NOT NULL,
                    content TEXT,
                    position INTEGER NOT NULL,
                    metadata TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
                )
            `);

            // Table écrits
            db.run(`
                CREATE TABLE IF NOT EXISTS writings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    content TEXT NOT NULL,
                    tags TEXT,
                    published INTEGER DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Table likes
            db.run(`
                CREATE TABLE IF NOT EXISTS likes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pseudo TEXT NOT NULL,
                    target_type TEXT NOT NULL,
                    target_id INTEGER,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(pseudo, target_type, target_id)
                )
            `);

            // Table commentaires
            db.run(`
                CREATE TABLE IF NOT EXISTS comments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pseudo TEXT NOT NULL,
                    target_type TEXT NOT NULL,
                    target_id INTEGER NOT NULL,
                    content TEXT NOT NULL,
                    approved INTEGER DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Table configuration Pokémon
            db.run(`
                CREATE TABLE IF NOT EXISTS pokemon_config (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pokemon_ids TEXT NOT NULL,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Table configuration générale
            db.run(`
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
            `, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('✅ Tables créées avec succès');
                    initDefaultData().then(resolve).catch(reject);
                }
            });
        });
    });
}

async function initDefaultData() {
    return new Promise((resolve, reject) => {
        // Vérifier si un admin existe déjà
        db.get('SELECT id FROM users LIMIT 1', async (err, row) => {
            if (err) {
                reject(err);
                return;
            }

            if (!row) {
                // Créer un admin par défaut
                const defaultPassword = 'mArc02803!';
                const hashedPassword = await bcrypt.hash(defaultPassword, 10);

                db.run(
                    'INSERT INTO users (username, password_hash) VALUES (?, ?)',
                    ['Marc Loulembo', hashedPassword],
                    (err) => {
                        if (err) {
                            reject(err);
                        } else {
                            console.log('👤 Admin créé : username = admin, password = admin123');
                            console.log('⚠️  CHANGE LE MOT DE PASSE EN PRODUCTION !');
                        }
                    }
                );
            }

            // Ajouter des Pokémon aléatoires par défaut
            db.get('SELECT id FROM pokemon_config LIMIT 1', (err, row) => {
                if (!row) {
                    // Générer 10 Pokémon aléatoires entre 1 et 898 (nombre total de Pokémon)
                    const randomPokemons = generateRandomPokemonIds(10, 898);
                    db.run(
                        'INSERT INTO pokemon_config (pokemon_ids) VALUES (?)',
                        [JSON.stringify(randomPokemons)],
                        (err) => {
                            if (err) {
                                console.error('Erreur création config Pokémon:', err);
                            } else {
                                console.log('🎮 Configuration Pokémon aléatoires créée:', randomPokemons);
                            }
                        }
                    );
                }
            });

            // Ajouter nom du site dans settings
            db.get('SELECT key FROM settings WHERE key = ?', ['site_name'], (err, row) => {
                if (!row) {
                    db.run(
                        'INSERT INTO settings (key, value) VALUES (?, ?)',
                        ['site_name', 'Marc.L'],
                        (err) => {
                            if (err) {
                                console.error('Erreur création settings:', err);
                            } else {
                                console.log('⚙️  Settings créés : site_name = Marc.L');
                            }
                        }
                    );
                }
            });

            resolve();
        });
    });
}

// Fonction pour générer des IDs de Pokémon aléatoires uniques
function generateRandomPokemonIds(count, max) {
    const ids = new Set();
    while (ids.size < count) {
        const randomId = Math.floor(Math.random() * max) + 1;
        ids.add(randomId);
    }
    return Array.from(ids);
}

module.exports = {
    db,
    initDatabase
};