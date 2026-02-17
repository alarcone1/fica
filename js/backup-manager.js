/**
 * Backup Manager - Exportar/Importar galería y backup automático
 * 
 * Características:
 * - Exportar galería a JSON
 * - Importar galería desde JSON
 * - Backup automático semanal
 * - Limpieza opcional de imágenes no usadas
 */

class BackupManager {
    constructor(gallery) {
        this.gallery = gallery;
        this.backupKey = 'fika_backup_info';
        this.autoBackupInterval = 7 * 24 * 60 * 60 * 1000; // 7 días
    }

    /**
     * Exporta toda la galería a un archivo JSON
     * @returns {Promise<Object>} Datos de la galería para exportar
     */
    async exportGallery() {
        if (!this.gallery.db) await this.gallery.init();

        return new Promise((resolve, reject) => {
            const transaction = this.gallery.db.transaction([this.gallery.storeName], 'readonly');
            const store = transaction.objectStore(this.gallery.storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                const images = request.result;
                
                const exportData = {
                    version: '1.0',
                    exportDate: new Date().toISOString(),
                    totalImages: images.length,
                    images: images.map(img => ({
                        id: img.id,
                        dataURL: img.dataURL,
                        thumbnail: img.thumbnail,
                        source: img.source,
                        prompt: img.prompt,
                        isFavorite: img.isFavorite || false,
                        usageCount: img.usageCount || 0,
                        createdAt: img.createdAt
                    }))
                };

                // Descargar archivo
                const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `fika-gallery-backup-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                // Actualizar info de último backup
                this.updateBackupInfo();

                resolve(exportData);
            };

            request.onerror = (event) => reject(event.target.error);
        });
    }

    /**
     * Importa galería desde un archivo JSON
     * @param {File} file - Archivo JSON a importar
     * @returns {Promise<Object>} Resultado de la importación
     */
    async importGallery(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    // Validar estructura
                    if (!data.images || !Array.isArray(data.images)) {
                        throw new Error('Invalid backup file format');
                    }

                    // Confirmar importación si hay imágenes existentes
                    const existingCount = await this.getImageCount();
                    if (existingCount > 0) {
                        const confirmImport = confirm(
                            `Tienes ${existingCount} imágenes existentes.\n` +
                            `Esto agregará ${data.images.length} imágenes del backup.\n` +
                            `¿Continuar?`
                        );
                        if (!confirmImport) {
                            resolve({ success: false, reason: 'cancelled' });
                            return;
                        }
                    }

                    // Importar imágenes
                    let imported = 0;
                    let errors = [];

                    for (const img of data.images) {
                        try {
                            await this.gallery.saveImage(
                                img.dataURL,
                                img.source,
                                img.prompt
                            );
                            imported++;
                        } catch (err) {
                            errors.push({ id: img.id, error: err.message });
                        }
                    }

                    const result = {
                        success: true,
                        imported,
                        errors: errors.length,
                        total: data.images.length
                    };

                    resolve(result);
                } catch (err) {
                    reject(new Error('Error al analizar el archivo de backup: ' + err.message));
                }
            };

            reader.onerror = () => reject(new Error('Error al leer el archivo'));
            reader.readAsText(file);
        });
    }

    /**
     * Obtiene el número de imágenes en la galería
     */
    async getImageCount() {
        if (!this.gallery.db) await this.gallery.init();

        return new Promise((resolve, reject) => {
            const transaction = this.gallery.db.transaction([this.gallery.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.count();

            request.onsuccess = () => resolve(request.result);
            request.onerror = (event) => reject(event.target.error);
        });
    }

    /**
     * Actualiza la información del último backup
     */
    updateBackupInfo() {
        try {
            const info = {
                lastBackup: Date.now(),
                lastBackupDate: new Date().toISOString()
            };
            localStorage.setItem(this.backupKey, JSON.stringify(info));
        } catch (e) {
            console.warn('Error updating backup info:', e);
        }
    }

    /**
     * Obtiene la información del último backup
     */
    getBackupInfo() {
        try {
            const stored = localStorage.getItem(this.backupKey);
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Verifica si se debe hacer backup automático
     * @returns {boolean}
     */
    shouldAutoBackup() {
        const info = this.getBackupInfo();
        if (!info || !info.lastBackup) return true;
        
        return (Date.now() - info.lastBackup) > this.autoBackupInterval;
    }

    /**
     * Ejecuta backup automático si es necesario
     */
    async checkAndRunAutoBackup() {
        if (this.shouldAutoBackup()) {
            console.log('Ejecutando backup automático...');
            try {
                await this.exportGallery();
                console.log('Backup automático completado');
            } catch (e) {
                console.error('Error en backup automático:', e);
            }
        }
    }

    /**
     * Obtiene imágenes no usadas en los últimos X días
     * @param {number} days - Número de días (default: 30)
     * @returns {Promise<Array>} Imágenes no usadas
     */
    async getUnusedImages(days = 30) {
        return await this.gallery.getUnusedImages(days);
    }

    /**
     * Muestra diálogo de limpieza de imágenes no usadas
     */
    async showCleanupDialog() {
        const unusedImages = await this.getUnusedImages(30);
        
        if (unusedImages.length === 0) {
            alert('No se encontraron imágenes sin usar. ¡Todas tus imágenes han sido usadas recientemente!');
            return;
        }

        const action = confirm(
            `Se encontraron ${unusedImages.length} imágenes no usadas en los últimos 30 días.\n\n` +
            `¿Qué te gustaría hacer?\n` +
            `• Haz clic en Aceptar para revisar y eliminarlas\n` +
            `• Haz clic en Cancelar para mantener todas las imágenes`
        );

        if (action) {
            // Mostrar lista para selección
            this.renderCleanupList(unusedImages);
        }
    }

    /**
     * Renderiza lista de imágenes para limpieza
     */
    renderCleanupList(images) {
        // Crear modal
        const modal = document.createElement('div');
        modal.className = 'cleanup-modal';
        modal.innerHTML = `
            <div class="cleanup-modal-content">
                <h3>Limpiar Imágenes sin Usar</h3>
                <p>Selecciona las imágenes a eliminar (no usadas en 30+ días):</p>
                <div class="cleanup-list">
                    ${images.map(img => `
                        <div class="cleanup-item" data-id="${img.id}">
                            <img src="${img.thumbnail}" alt="Miniatura">
                            <div class="cleanup-item-info">
                                <span class="cleanup-source">${img.source === 'ai' ? '🤖 IA' : '📁 Subida'}</span>
                                <span class="cleanup-date">${new Date(img.createdAt).toLocaleDateString()}</span>
                            </div>
                            <input type="checkbox" class="cleanup-checkbox" checked>
                        </div>
                    `).join('')}
                </div>
                <div class="cleanup-actions">
                    <button class="btn-cleanup-select-all">Seleccionar Todas</button>
                    <button class="btn-cleanup-delete">Eliminar Seleccionadas</button>
                    <button class="btn-cleanup-cancel">Cancelar</button>
                </div>
            </div>
        `;

        // Event listeners
        modal.querySelector('.btn-cleanup-cancel').addEventListener('click', () => {
            modal.remove();
        });

        modal.querySelector('.btn-cleanup-select-all').addEventListener('click', () => {
            const checkboxes = modal.querySelectorAll('.cleanup-checkbox');
            const allChecked = Array.from(checkboxes).every(cb => cb.checked);
            checkboxes.forEach(cb => cb.checked = !allChecked);
        });

        modal.querySelector('.btn-cleanup-delete').addEventListener('click', async () => {
            const selected = modal.querySelectorAll('.cleanup-item');
            let deleted = 0;

            for (const item of selected) {
                const checkbox = item.querySelector('.cleanup-checkbox');
                if (checkbox.checked) {
                    const id = parseInt(item.dataset.id);
                    try {
                        await this.gallery.deleteImage(id);
                        deleted++;
                    } catch (e) {
                        console.error('Error deleting image:', e);
                    }
                }
            }

            alert(`${deleted} imágenes eliminadas exitosamente`);
            modal.remove();
            
            // Refrescar galería
            if (this.gallery) {
                this.gallery.renderGallery();
            }
        });

        document.body.appendChild(modal);
    }

    /**
     * Renderiza controles de backup en la UI
     * @param {HTMLElement} container - Contenedor donde renderizar
     */
    renderBackupControls(container) {
        if (!container) return;

        const info = this.getBackupInfo();
        const lastBackupText = info && info.lastBackupDate 
            ? `Último backup: ${new Date(info.lastBackupDate).toLocaleDateString()}`
            : 'Sin backup aún';

        container.innerHTML = `
            <div class="backup-section">
                <div class="backup-header">
                    <h3>Backup y Datos</h3>
                    <span class="backup-info-text">${lastBackupText}</span>
                </div>
                <div class="backup-tabs">
                    <button class="backup-tab" data-action="export" data-tooltip="Exportar galería a archivo JSON">
                        <i data-lucide="download"></i>
                    </button>
                    <button class="backup-tab" data-action="import" data-tooltip="Importar galería desde archivo JSON">
                        <i data-lucide="upload"></i>
                    </button>
                    <button class="backup-tab" data-action="cleanup" data-tooltip="Limpiar imágenes antiguas sin usar">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
                <input type="file" id="backup-import-input" accept=".json" style="display: none;">
            </div>
        `;

        // Exportar
        container.querySelector('[data-action="export"]').addEventListener('click', async () => {
            try {
                await this.exportGallery();
                fikaNotify.success('¡Galería exportada exitosamente!');
            } catch (e) {
                fikaNotify.error('Error al exportar galería: ' + e.message);
            }
        });

        // Importar
        const importInput = container.querySelector('#backup-import-input');
        container.querySelector('[data-action="import"]').addEventListener('click', () => {
            importInput.click();
        });

        importInput.addEventListener('change', async (e) => {
            if (e.target.files[0]) {
                try {
                    const result = await this.importGallery(e.target.files[0]);
                    if (result.success) {
                        fikaNotify.success(`¡Importación exitosa! Importadas: ${result.imported}`);
                        // Refrescar galería
                        if (this.gallery) {
                            this.gallery.renderGallery();
                        }
                    }
                } catch (err) {
                    fikaNotify.error('Error al importar: ' + err.message);
                }
            }
            importInput.value = ''; // Reset input
        });

        // Limpieza
        container.querySelector('[data-action="cleanup"]').addEventListener('click', () => {
            this.showCleanupDialog();
        });

        if (window.lucide) {
            window.lucide.createIcons({ nodes: [container] });
        }
    }
}

// Exportar
window.BackupManager = BackupManager;
