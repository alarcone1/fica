/**
 * Fika Puzzle — Galería de Imágenes con IndexedDB + Favoritos
 * 
 * Persiste todas las imágenes (subidas + generadas por IA) en IndexedDB.
 * Features: Favoritos ⭐, Filtros, Ordenamiento, Badge "NEW"
 */

class FikaGallery {
    /**
     * @param {Function} onSelect - Callback cuando se selecciona una imagen de la galería
     */
    constructor(onSelect) {
        this.dbName = 'FikaPuzzleGalleryV2';
        this.storeName = 'images';
        this.dbVersion = 1;
        this.db = null;
        this.onSelect = onSelect;
        this.currentFilter = 'all'; // all, favorites, upload, ai
        this.currentSort = 'newest'; // newest, oldest, favorites
        this.useLocalStorage = false;
    }

    /**
     * Inicializa la conexión a IndexedDB.
     * Crea el object store si no existe.
     * 
     * @returns {Promise<void>}
     */
    async init() {
        console.log('🔌 Opening IndexedDB:', this.dbName, 'version:', this.dbVersion);
        
        // Verificar soporte de IndexedDB
        if (!window.indexedDB) {
            console.error('❌ IndexedDB not supported in this browser');
            throw new Error('IndexedDB not supported');
        }
        
        return new Promise((resolve, reject) => {
            let upgradeNeeded = false;
            let hasResolved = false;
            
            // Timeout global de seguridad - si nada pasa en 5 segundos, fallamos
            const globalTimeout = setTimeout(() => {
                if (!hasResolved) {
                    console.error('❌ Global timeout: IndexedDB initialization took too long');
                    hasResolved = true;
                    reject(new Error('IndexedDB initialization timeout'));
                }
            }, 5000);
            
            const request = indexedDB.open(this.dbName, this.dbVersion);

            // Se ejecuta cuando se crea o actualiza la base de datos
            request.onupgradeneeded = (event) => {
                console.log('🔄 onupgradeneeded triggered');
                upgradeNeeded = true;
                
                const db = event.target.result;
                
                // Crear el object store (siempre, porque es una base de datos nueva)
                console.log('📦 Creating object store');
                const store = db.createObjectStore(this.storeName, {
                    keyPath: 'id',
                    autoIncrement: true
                });
                
                store.createIndex('createdAt', 'createdAt', { unique: false });
                store.createIndex('source', 'source', { unique: false });
                store.createIndex('isFavorite', 'isFavorite', { unique: false });
                store.createIndex('favoriteDate', ['isFavorite', 'createdAt'], { unique: false });
                
                console.log('✅ Object store and indexes created');
            };

            request.onsuccess = (event) => {
                if (hasResolved) return;
                hasResolved = true;
                clearTimeout(globalTimeout);
                
                console.log('✅ IndexedDB opened successfully, upgrade needed:', upgradeNeeded);
                this.db = event.target.result;
                console.log('✅ Database stored in this.db');
                resolve();
            };

            request.onerror = (event) => {
                if (hasResolved) return;
                hasResolved = true;
                clearTimeout(globalTimeout);
                
                console.error('❌ Error opening IndexedDB:', event.target.error);
                reject(event.target.error);
            };
            
            request.onblocked = (event) => {
                if (hasResolved) return;
                hasResolved = true;
                clearTimeout(globalTimeout);
                
                console.error('❌ IndexedDB blocked - another tab/version has the database open');
                reject(new Error('Database blocked'));
            };
        });
    }

    /**
     * Guarda una imagen en IndexedDB.
     * 
     * @param {string} dataURL - Data URL de la imagen (base64 completo)
     * @param {string} source - Origen: 'upload', 'ai', 'placeholder'
     * @param {string} prompt - Descripción/prompt de la imagen (opcional)
     * @returns {Promise<number>} ID de la imagen guardada
     */
    async saveImage(dataURL, source = 'upload', prompt = '') {
        console.log('🚀 saveImage called');
        
        try {
            if (!this.db) {
                console.log('🔄 Initializing DB...');
                await this.init();
            }

            console.log('🎨 Creating thumbnail...');
            const thumbnail = await this.createThumbnail(dataURL, 120, 213);
            console.log('✅ Thumbnail ready');

            return new Promise((resolve, reject) => {
                console.log('💾 Saving to IndexedDB...');
                const transaction = this.db.transaction([this.storeName], 'readwrite');
                const store = transaction.objectStore(this.storeName);

                const record = {
                    dataURL,
                    thumbnail,
                    source,
                    prompt,
                    isFavorite: false,
                    usageCount: 0,
                    createdAt: Date.now()
                };

                const request = store.add(record);

                request.onsuccess = () => {
                    const id = request.result;
                    console.log('✅ Image saved to IndexedDB with ID:', id);
                    this.addThumbnailToDOM(id, thumbnail, source, false, true);
                    console.log('✅ Thumbnail added to DOM');
                    resolve(id);
                };

                request.onerror = (event) => {
                    console.error('❌ Error al guardar imagen:', event.target.error);
                    reject(event.target.error);
                };
                
                transaction.onerror = (event) => {
                    console.error('❌ Transaction error:', event.target.error);
                    reject(event.target.error);
                };
            });
        } catch (error) {
            console.error('❌ ERROR in saveImage:', error.message);
            throw error;
        }
    }

    /**
     * Obtiene una imagen completa por ID.
     * 
     * @param {number} id - ID de la imagen
     * @returns {Promise<Object>} Registro completo de la imagen
     */
    async getImage(id) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = (event) => reject(event.target.error);
        });
    }

    /**
     * Actualiza un campo específico de una imagen.
     * 
     * @param {number} id - ID de la imagen
     * @param {Object} updates - Campos a actualizar
     * @returns {Promise<void>}
     */
    async updateImage(id, updates) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            
            const getRequest = store.get(id);
            
            getRequest.onsuccess = () => {
                const record = getRequest.result;
                if (!record) {
                    reject(new Error('Imagen no encontrada'));
                    return;
                }
                
                // Aplicar actualizaciones
                Object.assign(record, updates);
                
                const putRequest = store.put(record);
                putRequest.onsuccess = () => resolve();
                putRequest.onerror = (event) => reject(event.target.error);
            };
            
            getRequest.onerror = (event) => reject(event.target.error);
        });
    }

    /**
     * Toggle favorito de una imagen.
     * 
     * @param {number} id - ID de la imagen
     * @returns {Promise<boolean>} Nuevo estado de favorito
     */
    async toggleFavorite(id) {
        const record = await this.getImage(id);
        if (!record) return false;
        
        const newState = !record.isFavorite;
        await this.updateImage(id, { isFavorite: newState });
        
        // Actualizar UI
        const thumb = document.querySelector(`[data-gallery-id="${id}"]`);
        if (thumb) {
            const favBtn = thumb.querySelector('.gallery-thumb-favorite');
            if (favBtn) {
                favBtn.classList.toggle('active', newState);
                favBtn.innerHTML = `<i data-lucide="${newState ? 'star' : 'star-off'}"></i>`;
                if (window.lucide) window.lucide.createIcons({ nodes: [favBtn] });
            }
            thumb.classList.toggle('is-favorite', newState);
        }
        
        return newState;
    }

    /**
     * Incrementa el contador de uso de una imagen.
     * 
     * @param {number} id - ID de la imagen
     */
    async incrementUsage(id) {
        const record = await this.getImage(id);
        if (record) {
            await this.updateImage(id, { usageCount: (record.usageCount || 0) + 1 });
        }
    }

    /**
     * Obtiene todas las imágenes según filtros y ordenamiento.
     * 
     * @param {string} filter - 'all', 'favorites', 'upload', 'ai'
     * @param {string} sort - 'newest', 'oldest', 'favorites'
     * @returns {Promise<Array>} Lista de imágenes filtradas
     */
    async getFilteredImages(filter = 'all', sort = 'newest') {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([this.storeName], 'readonly');
                const store = transaction.objectStore(this.storeName);
                
                // Usar getAll() que es más simple y confiable
                const request = store.getAll();

                request.onsuccess = (event) => {
                    const allRecords = event.target.result;
                    console.log('📊 Total records in DB:', allRecords.length);
                    
                    // Aplicar filtros
                    let results = allRecords.filter(record => {
                        if (filter === 'favorites' && !record.isFavorite) return false;
                        if (filter === 'upload' && record.source !== 'upload') return false;
                        if (filter === 'ai' && record.source !== 'ai') return false;
                        return true;
                    });
                    
                    console.log('📊 Filtered records:', results.length, 'Filter:', filter);
                    
                    // Mapear a formato consistente
                    results = results.map(record => ({
                        id: record.id,
                        thumbnail: record.thumbnail,
                        source: record.source,
                        prompt: record.prompt || '',
                        isFavorite: record.isFavorite || false,
                        usageCount: record.usageCount || 0,
                        createdAt: record.createdAt
                    }));
                    
                    // Ordenar
                    results.sort((a, b) => {
                        if (sort === 'newest') return b.createdAt - a.createdAt;
                        if (sort === 'oldest') return a.createdAt - b.createdAt;
                        if (sort === 'favorites') {
                            if (a.isFavorite && !b.isFavorite) return -1;
                            if (!a.isFavorite && b.isFavorite) return 1;
                            return b.createdAt - a.createdAt;
                        }
                        return 0;
                    });
                    
                    resolve(results);
                };

                request.onerror = (event) => {
                    console.error('❌ Error getting images:', event.target.error);
                    reject(event.target.error);
                };
            } catch (error) {
                console.error('❌ Error in getFilteredImages:', error);
                reject(error);
            }
        });
    }

    /**
     * Verifica si una imagen es "nueva" (menos de 24h).
     * 
     * @param {number} timestamp - Fecha de creación
     * @returns {boolean}
     */
    isNewImage(timestamp) {
        const oneDay = 24 * 60 * 60 * 1000;
        return (Date.now() - timestamp) < oneDay;
    }

    /**
     * Elimina una imagen de IndexedDB por su ID.
     * 
     * @param {number} id - ID de la imagen a eliminar
     * @returns {Promise<void>}
     */
    async deleteImage(id) {
        // Remover el thumbnail del DOM (siempre hacer esto)
        const thumb = document.querySelector(`[data-gallery-id="${id}"]`);
        if (thumb) thumb.remove();
        this.updateEmptyState();
        
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = (event) => reject(event.target.error);
        });
    }

    /**
     * Genera un thumbnail comprimido de la imagen original.
     * 
     * @param {string} dataURL - Data URL de la imagen original
     * @param {number} maxW - Ancho máximo del thumbnail
     * @param {number} maxH - Alto máximo del thumbnail
     * @returns {Promise<string>} Data URL del thumbnail comprimido
     */
    createThumbnail(dataURL, maxW = 120, maxH = 213) {
        return new Promise((resolve) => {
            console.log('🖼️ Creating thumbnail...');
            
            // Timeout de seguridad - si tarda más de 3 segundos, usar imagen original
            const timeout = setTimeout(() => {
                console.warn('⏱️ Thumbnail creation timeout, using original');
                resolve(dataURL);
            }, 3000);
            
            const img = new Image();
            img.onload = () => {
                clearTimeout(timeout);
                console.log('✅ Image loaded for thumbnail, size:', img.width, 'x', img.height);
                
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = maxW;
                    canvas.height = maxH;
                    const ctx = canvas.getContext('2d');

                    // Recortar al centro manteniendo aspecto
                    const srcRatio = img.width / img.height;
                    const dstRatio = maxW / maxH;
                    let sx = 0, sy = 0, sw = img.width, sh = img.height;

                    if (srcRatio > dstRatio) {
                        sw = img.height * dstRatio;
                        sx = (img.width - sw) / 2;
                    } else {
                        sh = img.width / dstRatio;
                        sy = (img.height - sh) / 2;
                    }

                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, maxW, maxH);
                    const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
                    console.log('✅ Thumbnail created successfully');
                    resolve(thumbnail);
                } catch (error) {
                    console.error('❌ Error creating thumbnail:', error);
                    resolve(dataURL);
                }
            };
            
            img.onerror = (e) => {
                clearTimeout(timeout);
                console.error('❌ Error loading image for thumbnail:', e);
                resolve(dataURL);
            };
            
            img.src = dataURL;
        });
    }

    /**
     * Renderiza controles de filtro y ordenamiento.
     */
    renderControls() {
        const controlsContainer = document.getElementById('gallery-controls');
        if (!controlsContainer) return;

        controlsContainer.innerHTML = `
            <div class="gallery-tabs">
                <button class="gallery-tab ${this.currentFilter === 'all' ? 'active' : ''}" data-filter="all" data-tooltip="Todas las imágenes">
                    <i data-lucide="layout-grid"></i>
                </button>
                <button class="gallery-tab ${this.currentFilter === 'favorites' ? 'active' : ''}" data-filter="favorites" data-tooltip="Favoritas">
                    <i data-lucide="star"></i>
                </button>
                <button class="gallery-tab ${this.currentFilter === 'upload' ? 'active' : ''}" data-filter="upload" data-tooltip="Subidas">
                    <i data-lucide="upload"></i>
                </button>
                <button class="gallery-tab ${this.currentFilter === 'ai' ? 'active' : ''}" data-filter="ai" data-tooltip="Generadas con IA">
                    <i data-lucide="sparkles"></i>
                </button>
                <div class="gallery-tab-indicator"></div>
            </div>
            <div class="gallery-sort">
                <select id="gallery-sort-select">
                    <option value="newest" ${this.currentSort === 'newest' ? 'selected' : ''}>Más recientes</option>
                    <option value="oldest" ${this.currentSort === 'oldest' ? 'selected' : ''}>Más antiguas</option>
                    <option value="favorites" ${this.currentSort === 'favorites' ? 'selected' : ''}>Favoritas primero</option>
                </select>
            </div>
        `;

        // Event listeners
        controlsContainer.querySelectorAll('.gallery-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentFilter = btn.dataset.filter;
                this.renderGallery();
                this.renderControls(); // Re-render para actualizar clases active
            });
        });

        const sortSelect = controlsContainer.querySelector('#gallery-sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.renderGallery();
            });
        }

        if (window.lucide) {
            window.lucide.createIcons({ nodes: [controlsContainer] });
        }
    }

    /**
     * Renderiza toda la galería en el contenedor del DOM.
     */
    async renderGallery() {
        try {
            const container = document.getElementById('gallery-thumbnails');
            if (!container) {
                console.warn('⚠️ Gallery container not found in renderGallery');
                return;
            }
            
            console.log('🔄 Rendering gallery...');

            // Renderizar controles primero
            this.renderControls();

            // Obtener imágenes filtradas
            const images = await this.getFilteredImages(this.currentFilter, this.currentSort);
            console.log('📊 Found', images.length, 'images in gallery');

            // Limpiar contenido actual
            container.innerHTML = '';

            if (images.length === 0) {
                console.log('📭 Gallery is empty');
                this.updateEmptyState();
                return;
            }

            // Renderizar cada thumbnail
            images.forEach(item => {
                const isNew = this.isNewImage(item.createdAt);
                this.addThumbnailToDOM(item.id, item.thumbnail, item.source, item.isFavorite, isNew, item.usageCount);
            });
            
            console.log('✅ Gallery rendered successfully');
        } catch (error) {
            console.error('❌ Error rendering gallery:', error);
        }
    }

    /**
     * Añade un thumbnail individual al DOM de la galería.
     * 
     * @param {number} id - ID de la imagen
     * @param {string} thumbnailURL - Data URL del thumbnail
     * @param {string} source - Origen de la imagen
     * @param {boolean} isFavorite - Si es favorito
     * @param {boolean} isNew - Si es imagen nueva (<24h)
     * @param {number} usageCount - Contador de uso
     */
    addThumbnailToDOM(id, thumbnailURL, source, isFavorite = false, isNew = false, usageCount = 0) {
        const container = document.getElementById('gallery-thumbnails');
        if (!container) {
            console.warn('⚠️ Gallery container not found');
            return;
        }
        console.log('🎨 Adding thumbnail to DOM:', { id, source, isNew });

        // Remover estado vacío si existía
        const emptyMsg = container.querySelector('.gallery-empty');
        if (emptyMsg) emptyMsg.remove();

        const thumb = document.createElement('div');
        thumb.className = `gallery-thumb ${isFavorite ? 'is-favorite' : ''}`;
        thumb.dataset.galleryId = id;

        // Icono de favorito
        const favIcon = isFavorite ? 'star' : 'star-off';

        thumb.innerHTML = `
            <img src="${thumbnailURL}" alt="Saved image" loading="lazy">
            ${isNew ? '<div class="gallery-thumb-new">NUEVA</div>' : ''}
            ${usageCount > 0 ? `<div class="gallery-thumb-usage">${usageCount}</div>` : ''}
            <button class="gallery-thumb-favorite ${isFavorite ? 'active' : ''}" title="Marcar como favorita">
                <i data-lucide="${favIcon}"></i>
            </button>
            <button class="gallery-thumb-delete" title="Eliminar imagen">
                <i data-lucide="trash-2"></i>
            </button>
        `;

        // Click en thumbnail → seleccionar imagen para el puzzle
        thumb.addEventListener('click', async (e) => {
            // Ignorar si se hizo click en botones
            if (e.target.closest('.gallery-thumb-favorite') || 
                e.target.closest('.gallery-thumb-delete')) return;

            const record = await this.getImage(id);
            if (record && this.onSelect) {
                // Marcar como seleccionado visualmente
                container.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
                
                // Incrementar uso
                await this.incrementUsage(id);
                
                // Callback
                this.onSelect(record.dataURL);
            }
        });

        // Click en favorito
        const favBtn = thumb.querySelector('.gallery-thumb-favorite');
        favBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            await this.toggleFavorite(id);
        });

        // Click en eliminar
        const deleteBtn = thumb.querySelector('.gallery-thumb-delete');
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (confirm('¿Eliminar esta imagen?')) {
                await this.deleteImage(id);
            }
        });

        // Insertar
        container.appendChild(thumb);

        // Inicializar iconos Lucide
        if (window.lucide) {
            window.lucide.createIcons({ nodes: [thumb] });
        }
    }

    /**
     * Muestra/oculta el mensaje de galería vacía.
     */
    updateEmptyState() {
        const container = document.getElementById('gallery-thumbnails');
        if (!container) return;

        const hasItems = container.querySelector('.gallery-thumb');

        if (!hasItems) {
            const empty = document.createElement('div');
            empty.className = 'gallery-empty';
            empty.innerHTML = `
                <i data-lucide="image-plus"></i>
                <span>Sin imágenes aún</span>
                <small>Sube o genera tu primera imagen</small>
            `;
            container.appendChild(empty);
            if (window.lucide) window.lucide.createIcons({ nodes: [empty] });
        }
    }

    /**
     * Obtiene imágenes no usadas en los últimos X días.
     * @param {number} days - Número de días
     * @returns {Promise<Array>} Imágenes no usadas recientemente
     */
    async getUnusedImages(days = 30) {
        const cutoffDate = Date.now() - (days * 24 * 60 * 60 * 1000);
        const allImages = await this.getFilteredImages('all', 'oldest');
        
        return allImages.filter(img => {
            return img.usageCount === 0 && img.createdAt < cutoffDate;
        });
    }
}

// Exportar para uso global
window.FikaGallery = FikaGallery;
