// Slider Pokémon autonome avec PokéAPI

let pokemonData = [];
let currentSlide = 0;

document.addEventListener('DOMContentLoaded', async () => {
    await initPokemonSlider();
});

async function initPokemonSlider() {
    const sliderContainer = document.getElementById('pokemonSlider');
    if (!sliderContainer) return;

    try {
        // Charger la config des Pokémon
        const response = await fetch('/api/pokemon/config');
        const config = await response.json();
        const pokemonIds = config.pokemon_ids || [];

        if (pokemonIds.length === 0) {
            sliderContainer.innerHTML = '<p class="text-center text-gray-400">Aucun Pokémon configuré</p>';
            return;
        }

        // Charger les données depuis PokéAPI
        pokemonData = await loadPokemonData(pokemonIds);

        // Créer le slider
        renderSlider(sliderContainer);

        // Auto-slide
        startAutoSlide();

    } catch (error) {
        console.error('Erreur initialisation slider Pokémon:', error);
        sliderContainer.innerHTML = '<p class="text-center text-red-400">Erreur de chargement des Pokémon</p>';
    }
}

async function loadPokemonData(ids) {
    const promises = ids.map(id => fetchPokemon(id));
    const results = await Promise.allSettled(promises);
    
    return results
        .filter(r => r.status === 'fulfilled')
        .map(r => r.value);
}

async function fetchPokemon(id) {
    try {
        const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        if (!response.ok) throw new Error('Pokémon non trouvé');
        
        const data = await response.json();
        
        return {
            id: data.id,
            name: data.name,
            nameFr: await getPokemonFrenchName(data.species.url),
            image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
            types: data.types.map(t => t.type.name),
            height: data.height / 10, // en mètres
            weight: data.weight / 10  // en kg
        };
    } catch (error) {
        console.error(`Erreur chargement Pokémon ${id}:`, error);
        return null;
    }
}

async function getPokemonFrenchName(speciesUrl) {
    try {
        const response = await fetch(speciesUrl);
        const data = await response.json();
        const frenchName = data.names.find(n => n.language.name === 'fr');
        return frenchName ? frenchName.name : data.name;
    } catch (error) {
        return '';
    }
}

function renderSlider(container) {
    container.innerHTML = `
        <div class="relative max-w-4xl mx-auto">
            <!-- Slides -->
            <div class="slider-track relative h-96 overflow-hidden">
                ${pokemonData.map((pokemon, index) => `
                    <div class="slider-slide absolute inset-0 w-full transition-all duration-500 ${index === 0 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'}" data-index="${index}">
                        <div class="flex flex-col md:flex-row items-center justify-center gap-8 h-full px-4">
                            <!-- Image -->
                            <div class="flex-shrink-0 flex justify-center items-center">
                                <div class="relative">
                                    <div class="absolute inset-0 bg-gradient-to-br from-gaming-primary/20 to-poetic-purple/20 rounded-full blur-3xl"></div>
                                    <img 
                                        src="${pokemon.image}" 
                                        alt="${pokemon.nameFr || pokemon.name}"
                                        class="relative w-48 h-48 md:w-56 md:h-56 object-contain pokemon-image"
                                    >
                                </div>
                            </div>
                            
                            <!-- Info -->
                            <div class="flex-1 text-center md:text-left max-w-md">
                                <h3 class="text-3xl md:text-4xl font-bold mb-2 text-gaming-primary">
                                    ${pokemon.nameFr || pokemon.name}
                                </h3>
                                
                                <div class="flex gap-2 justify-center md:justify-start mb-4 flex-wrap">
                                    ${pokemon.types.map(type => `
                                        <span class="px-3 py-1 bg-gray-800 rounded-full text-sm capitalize">
                                            ${getTypeFrench(type)}
                                        </span>
                                    `).join('')}
                                </div>
                                
                                <div class="grid grid-cols-2 gap-4 text-sm">
                                    <div class="bg-gray-900/50 p-3 rounded-lg">
                                        <p class="text-gray-400 text-xs">Taille</p>
                                        <p class="text-lg font-bold text-gaming-primary">${pokemon.height} m</p>
                                    </div>
                                    <div class="bg-gray-900/50 p-3 rounded-lg">
                                        <p class="text-gray-400 text-xs">Poids</p>
                                        <p class="text-lg font-bold text-poetic-purple">${pokemon.weight} kg</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <!-- Navigation -->
            <button class="slider-prev absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-gray-800/80 hover:bg-gray-700 p-2 md:p-3 rounded-full transition z-10">
                <svg class="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                </svg>
            </button>
            <button class="slider-next absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-gray-800/80 hover:bg-gray-700 p-2 md:p-3 rounded-full transition z-10">
                <svg class="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
            </button>
            
            <!-- Indicateurs -->
            <div class="flex justify-center gap-2 mt-6">
                ${pokemonData.map((_, index) => `
                    <button class="slider-indicator w-2 h-2 md:w-3 md:h-3 rounded-full transition ${index === 0 ? 'bg-gaming-primary' : 'bg-gray-600'}" data-index="${index}"></button>
                `).join('')}
            </div>
        </div>
    `;

    // Event listeners
    const prevBtn = container.querySelector('.slider-prev');
    const nextBtn = container.querySelector('.slider-next');
    const indicators = container.querySelectorAll('.slider-indicator');

    prevBtn.addEventListener('click', () => previousSlide());
    nextBtn.addEventListener('click', () => nextSlide());
    
    indicators.forEach(indicator => {
        indicator.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            goToSlide(index);
        });
    });
}

function goToSlide(index) {
    const slides = document.querySelectorAll('.slider-slide');
    const indicators = document.querySelectorAll('.slider-indicator');
    
    if (index < 0 || index >= pokemonData.length) return;

    const previousSlide = currentSlide;
    currentSlide = index;

    slides.forEach((slide, i) => {
        slide.classList.remove('opacity-100', 'translate-x-0', 'opacity-0', 'translate-x-full', '-translate-x-full');
        
        if (i === index) {
            slide.classList.add('opacity-100', 'translate-x-0');
        } else if (i < index) {
            slide.classList.add('opacity-0', '-translate-x-full');
        } else {
            slide.classList.add('opacity-0', 'translate-x-full');
        }
    });

    // Mettre à jour les indicateurs
    indicators.forEach((indicator, i) => {
        if (i === index) {
            indicator.classList.remove('bg-gray-600');
            indicator.classList.add('bg-gaming-primary');
        } else {
            indicator.classList.remove('bg-gaming-primary');
            indicator.classList.add('bg-gray-600');
        }
    });

    // Animation de l'image Pokémon avec GSAP
    setTimeout(() => {
        const activeImage = slides[index].querySelector('.pokemon-image');
        if (activeImage) {
            gsap.fromTo(activeImage,
                { scale: 0.8, rotation: -10, opacity: 0 },
                { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.7)' }
            );
        }
    }, 100);
}

function nextSlide() {
    const nextIndex = (currentSlide + 1) % pokemonData.length;
    goToSlide(nextIndex);
}

function previousSlide() {
    const prevIndex = (currentSlide - 1 + pokemonData.length) % pokemonData.length;
    goToSlide(prevIndex);
}

function startAutoSlide() {
    setInterval(() => {
        nextSlide();
    }, 5000); // Changer toutes les 5 secondes
}

function getTypeFrench(type) {
    const types = {
        'normal': 'Normal',
        'fire': 'Feu',
        'water': 'Eau',
        'electric': 'Électrik',
        'grass': 'Plante',
        'ice': 'Glace',
        'fighting': 'Combat',
        'poison': 'Poison',
        'ground': 'Sol',
        'flying': 'Vol',
        'psychic': 'Psy',
        'bug': 'Insecte',
        'rock': 'Roche',
        'ghost': 'Spectre',
        'dragon': 'Dragon',
        'dark': 'Ténèbres',
        'steel': 'Acier',
        'fairy': 'Fée'
    };
    return types[type] || type;
}