/**
 * Prompt Manager - Gestión inteligente de prompts para IA
 * 
 * Features:
 * - 6 prompts predefinidos en inglés
 * - Opciones de estilo (checkboxes)
 * - Historial de prompts usados
 * - Enhancement automático
 */

class PromptManager {
    constructor() {
        // Prompts predefinidos (en inglés para mejor resultado con IA)
        this.predefinedPrompts = [
            {
                id: 'landscape',
                icon: '🌅',
                title: 'Serene Sunrise',
                prompt: 'A serene landscape at sunrise with soft golden light, misty mountains in the background, calm lake reflection, peaceful atmosphere'
            },
            {
                id: 'ocean',
                icon: '🌊',
                title: 'Gentle Ocean',
                prompt: 'Ocean waves gently rolling onto a sandy beach, turquoise water, soft foam, peaceful coastal scene'
            },
            {
                id: 'garden',
                icon: '🌸',
                title: 'Japanese Garden',
                prompt: 'A tranquil Japanese zen garden in spring, cherry blossoms, stone pathway, bamboo, koi pond, serene atmosphere'
            },
            {
                id: 'mountains',
                icon: '🏔️',
                title: 'Misty Mountains',
                prompt: 'Majestic mountains shrouded in morning mist, pine forests, atmospheric perspective, peaceful alpine landscape'
            },
            {
                id: 'abstract',
                icon: '🎨',
                title: 'Colorful Abstract',
                prompt: 'Vibrant abstract art with flowing shapes, harmonious colors, dynamic composition, contemporary digital art style'
            },
            {
                id: 'nebula',
                icon: '🌌',
                title: 'Cosmic Nebula',
                prompt: 'A stunning colorful nebula in deep space, stars, cosmic dust, vibrant purples and blues, astronomical photography style'
            }
        ];

        // Opciones de estilo
        this.styleOptions = [
            { id: 'minimalist', label: 'Minimalist', enhancer: 'minimalist style, clean composition, simple elements' },
            { id: 'detailed', label: 'Detailed/Realistic', enhancer: 'highly detailed, photorealistic, intricate textures, 8k quality' },
            { id: 'watercolor', label: 'Watercolor/Painting', enhancer: 'watercolor painting style, soft brushstrokes, artistic, painterly texture' },
            { id: 'digital', label: 'Digital/Futuristic', enhancer: 'futuristic digital art, neon accents, cyberpunk aesthetic, high-tech' },
            { id: 'warm', label: 'Warm Tones', enhancer: 'warm color palette, golden hour lighting, orange and yellow tones, cozy atmosphere' },
            { id: 'cool', label: 'Cool Tones', enhancer: 'cool color palette, blue and green tones, refreshing atmosphere, icy hues' }
        ];

        this.historyKey = 'fika_prompt_history';
        this.maxHistory = 10;
    }

    /**
     * Obtiene todos los prompts predefinidos
     */
    getPredefinedPrompts() {
        return this.predefinedPrompts;
    }

    /**
     * Obtiene opciones de estilo
     */
    getStyleOptions() {
        return this.styleOptions;
    }

    /**
     * Construye el prompt final con enhancements
     * @param {string} basePrompt - Prompt base (predefinido o custom)
     * @param {Array} selectedStyles - IDs de estilos seleccionados
     * @returns {string} Prompt final mejorado
     */
    buildPrompt(basePrompt, selectedStyles = []) {
        let finalPrompt = basePrompt.trim();

        // Agregar estilos seleccionados
        if (selectedStyles.length > 0) {
            const styleEnhancers = selectedStyles
                .map(styleId => {
                    const style = this.styleOptions.find(s => s.id === styleId);
                    return style ? style.enhancer : '';
                })
                .filter(Boolean);
            
            if (styleEnhancers.length > 0) {
                finalPrompt += ', ' + styleEnhancers.join(', ');
            }
        }

        // Enhancement automático siempre al final
        finalPrompt += ', 9:16 vertical orientation, high quality, detailed, suitable for mobile wallpaper';

        return finalPrompt;
    }

    /**
     * Guarda un prompt en el historial
     * @param {string} prompt - Prompt a guardar
     */
    saveToHistory(prompt) {
        try {
            let history = this.getHistory();
            
            // Evitar duplicados al inicio
            history = history.filter(p => p !== prompt);
            
            // Agregar al inicio
            history.unshift(prompt);
            
            // Mantener solo los últimos N
            history = history.slice(0, this.maxHistory);
            
            localStorage.setItem(this.historyKey, JSON.stringify(history));
        } catch (e) {
            console.warn('Error saving prompt history:', e);
        }
    }

    /**
     * Obtiene el historial de prompts
     * @returns {Array} Lista de prompts usados recientemente
     */
    getHistory() {
        try {
            const stored = localStorage.getItem(this.historyKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }

    /**
     * Renderiza los prompts predefinidos en el DOM
     * @param {HTMLElement} container - Contenedor donde renderizar
     * @param {Function} onSelect - Callback cuando se selecciona un prompt
     */
    renderPredefinedPrompts(container, onSelect) {
        if (!container) return;

        container.innerHTML = '<h3>Prompts Rápidos</h3>';
        
        const grid = document.createElement('div');
        grid.className = 'prompt-predefined-grid';

        this.predefinedPrompts.forEach(prompt => {
            const btn = document.createElement('button');
            btn.className = 'prompt-predefined-btn';
            btn.innerHTML = `
                <span class="prompt-icon">${prompt.icon}</span>
                <span class="prompt-title">${prompt.title}</span>
            `;
            btn.addEventListener('click', () => {
                if (onSelect) onSelect(prompt.prompt);
                // Marcar como activo
                grid.querySelectorAll('.prompt-predefined-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
            grid.appendChild(btn);
        });

        container.appendChild(grid);
    }

    /**
     * Renderiza las opciones de estilo
     * @param {HTMLElement} container - Contenedor donde renderizar
     * @param {Function} onChange - Callback cuando cambia la selección
     */
    renderStyleOptions(container, onChange) {
        if (!container) return;

        container.innerHTML = '<h3>Opciones de Estilo</h3>';
        
        const grid = document.createElement('div');
        grid.className = 'prompt-style-grid';

        this.styleOptions.forEach(style => {
            const label = document.createElement('label');
            label.className = 'prompt-style-checkbox';
            label.innerHTML = `
                <input type="checkbox" value="${style.id}" data-style="${style.id}">
                <span class="checkmark"></span>
                <span class="label-text">${style.label}</span>
            `;
            
            const checkbox = label.querySelector('input');
            checkbox.addEventListener('change', () => {
                if (onChange) {
                    const selected = Array.from(grid.querySelectorAll('input:checked'))
                        .map(cb => cb.value);
                    onChange(selected);
                }
            });
            
            grid.appendChild(label);
        });

        container.appendChild(grid);
    }

    /**
     * Renderiza el historial de prompts
     * @param {HTMLElement} container - Contenedor donde renderizar
     * @param {Function} onSelect - Callback cuando se selecciona un prompt del historial
     */
    renderHistory(container, onSelect) {
        if (!container) return;

        const history = this.getHistory();
        
        if (history.length === 0) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = '<h3>Prompts Recientes</h3>';
        
        const select = document.createElement('select');
        select.className = 'prompt-history-select';
        select.innerHTML = `
            <option value="">Selecciona un prompt reciente...</option>
            ${history.map((prompt, index) => `
                <option value="${index}">${prompt.substring(0, 50)}${prompt.length > 50 ? '...' : ''}</option>
            `).join('')}
        `;

        select.addEventListener('change', (e) => {
            if (e.target.value !== '' && onSelect) {
                const index = parseInt(e.target.value);
                onSelect(history[index]);
            }
        });

        container.appendChild(select);
    }

    /**
     * Renderiza la interfaz completa de prompts
     * @param {HTMLElement} container - Contenedor principal
     * @param {Object} callbacks - {onPromptSelect, onStyleChange, onGenerate}
     */
    renderPromptInterface(container, callbacks = {}) {
        if (!container) return;

        container.innerHTML = '';

        // Sección de prompts predefinidos
        const predefinedSection = document.createElement('div');
        predefinedSection.className = 'prompt-section predefined-section';
        this.renderPredefinedPrompts(predefinedSection, callbacks.onPromptSelect);
        container.appendChild(predefinedSection);

        // Sección de estilos
        const styleSection = document.createElement('div');
        styleSection.className = 'prompt-section style-section';
        this.renderStyleOptions(styleSection, callbacks.onStyleChange);
        container.appendChild(styleSection);

        // Sección de historial
        const historySection = document.createElement('div');
        historySection.className = 'prompt-section history-section';
        this.renderHistory(historySection, callbacks.onPromptSelect);
        container.appendChild(historySection);

        // Input de prompt personalizado
        const customSection = document.createElement('div');
        customSection.className = 'prompt-section custom-section';
        customSection.innerHTML = `
            <h3>Prompt Personalizado</h3>
            <textarea id="prompt-custom-input" placeholder="Describe la imagen que quieres generar..." rows="3"></textarea>
            <div class="prompt-preview"></div>
        `;
        container.appendChild(customSection);

        // Botón de generar
        const generateSection = document.createElement('div');
        generateSection.className = 'prompt-generate-section';
        generateSection.innerHTML = `
            <button id="btn-generate-ai" class="btn-generate">
                <i data-lucide="sparkles"></i>
                Generar Imagen
            </button>
            <div class="prompt-enhanced-preview"></div>
        `;
        
        const generateBtn = generateSection.querySelector('#btn-generate-ai');
        generateBtn.addEventListener('click', () => {
            if (callbacks.onGenerate) {
                const customInput = container.querySelector('#prompt-custom-input');
                const basePrompt = customInput ? customInput.value.trim() : '';
                
                // Obtener estilos seleccionados
                const styleCheckboxes = container.querySelectorAll('.prompt-style-grid input:checked');
                const selectedStyles = Array.from(styleCheckboxes).map(cb => cb.value);
                
                // Construir prompt final
                const finalPrompt = this.buildPrompt(basePrompt, selectedStyles);
                
                // Guardar en historial
                if (basePrompt) {
                    this.saveToHistory(basePrompt);
                }
                
                callbacks.onGenerate(finalPrompt, basePrompt);
            }
        });

        container.appendChild(generateSection);

        // Inicializar iconos
        if (window.lucide) {
            window.lucide.createIcons({ nodes: [container] });
        }
    }
}

// Exportar
window.PromptManager = PromptManager;
