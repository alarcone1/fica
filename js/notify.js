/**
 * Fika Puzzle — Sistema de Notificaciones
 * 
 * Reemplaza los alert() nativos del navegador con toasts y modales
 * que se integran visualmente con el sistema de diseño Fika.
 * 
 * Tipos de notificación:
 * - success (menta): Operación exitosa
 * - error (coral): Error o fallo
 * - warning (mandarina): Advertencia
 * - info (mandarina-light): Información general
 */

class FikaNotify {
    constructor() {
        this.container = null;
        this.modalOverlay = null;
        this.init();
    }

    /**
     * Inicializa los contenedores de notificaciones en el DOM.
     */
    init() {
        // Contenedor de toasts (esquina inferior derecha)
        if (!document.getElementById('fika-toast-container')) {
            this.container = document.createElement('div');
            this.container.id = 'fika-toast-container';
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('fika-toast-container');
        }

        // Overlay para modales
        if (!document.getElementById('fika-modal-overlay')) {
            this.modalOverlay = document.createElement('div');
            this.modalOverlay.id = 'fika-modal-overlay';
            this.modalOverlay.className = 'fika-modal-overlay';
            this.modalOverlay.addEventListener('click', (e) => {
                if (e.target === this.modalOverlay) {
                    this.closeModal();
                }
            });
            document.body.appendChild(this.modalOverlay);
        } else {
            this.modalOverlay = document.getElementById('fika-modal-overlay');
        }
    }

    /**
     * Muestra un toast (notificación breve que desaparece sola).
     * 
     * @param {string} message - Mensaje a mostrar
     * @param {string} type - Tipo: 'success', 'error', 'warning', 'info'
     * @param {number} duration - Duración en ms (default: 3500)
     */
    toast(message, type = 'info', duration = 3500) {
        const toast = document.createElement('div');
        toast.className = `fika-toast fika-toast-${type}`;

        // Íconos según tipo
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };

        toast.innerHTML = `
            <div class="fika-toast-icon">${icons[type] || icons.info}</div>
            <div class="fika-toast-message">${message}</div>
            <button class="fika-toast-close" aria-label="Cerrar">✕</button>
        `;

        // Botón de cerrar
        toast.querySelector('.fika-toast-close').addEventListener('click', () => {
            this.dismissToast(toast);
        });

        this.container.appendChild(toast);

        // Animar entrada (forzar reflow para que la transición funcione)
        requestAnimationFrame(() => {
            toast.classList.add('fika-toast-visible');
        });

        // Auto-cerrar después de la duración
        setTimeout(() => {
            this.dismissToast(toast);
        }, duration);

        return toast;
    }

    /**
     * Cierra un toast con animación de salida.
     * @param {HTMLElement} toast - Elemento del toast
     */
    dismissToast(toast) {
        if (!toast || toast.classList.contains('fika-toast-exiting')) return;
        toast.classList.add('fika-toast-exiting');
        toast.classList.remove('fika-toast-visible');

        toast.addEventListener('transitionend', () => {
            toast.remove();
        }, { once: true });

        // Fallback si la transición no dispara
        setTimeout(() => toast.remove(), 400);
    }

    /**
     * Muestra un modal con botón de aceptar.
     * Reemplaza los alert() nativos.
     * 
     * @param {string} title - Título del modal
     * @param {string} message - Mensaje descriptivo
     * @param {string} type - Tipo: 'success', 'error', 'warning', 'info'
     * @returns {Promise<void>} Se resuelve cuando el usuario cierra el modal
     */
    modal(title, message, type = 'info') {
        return new Promise((resolve) => {
            // Limpiar modal previo si existe
            const prevModal = this.modalOverlay.querySelector('.fika-modal');
            if (prevModal) prevModal.remove();

            const icons = {
                success: '✓',
                error: '✕',
                warning: '⚠',
                info: 'ℹ'
            };

            const modal = document.createElement('div');
            modal.className = `fika-modal fika-modal-${type}`;
            modal.innerHTML = `
                <div class="fika-modal-icon fika-modal-icon-${type}">${icons[type] || icons.info}</div>
                <h3 class="fika-modal-title">${title}</h3>
                <p class="fika-modal-message">${message}</p>
                <button class="fika-modal-btn fika-modal-btn-${type}">Aceptar</button>
            `;

            // Evento de cerrar
            const closeHandler = () => {
                this.closeModal();
                resolve();
            };

            modal.querySelector('.fika-modal-btn').addEventListener('click', closeHandler);

            // Cerrar con Escape
            const escHandler = (e) => {
                if (e.key === 'Escape') {
                    document.removeEventListener('keydown', escHandler);
                    closeHandler();
                }
            };
            document.addEventListener('keydown', escHandler);

            this.modalOverlay.appendChild(modal);

            // Mostrar con animación
            requestAnimationFrame(() => {
                this.modalOverlay.classList.add('fika-modal-overlay-visible');
                modal.classList.add('fika-modal-visible');
            });
        });
    }

    /**
     * Cierra el modal activo con animación.
     */
    closeModal() {
        const modal = this.modalOverlay.querySelector('.fika-modal');
        if (modal) {
            modal.classList.remove('fika-modal-visible');
            modal.classList.add('fika-modal-exiting');
        }
        this.modalOverlay.classList.remove('fika-modal-overlay-visible');

        setTimeout(() => {
            if (modal) modal.remove();
        }, 300);
    }

    // --- Métodos de conveniencia ---

    /** Notificación de éxito (toast) */
    success(message, duration) {
        return this.toast(message, 'success', duration);
    }

    /** Notificación de error (modal — requiere atención) */
    error(title, message) {
        return this.modal(title, message, 'error');
    }

    /** Notificación de advertencia (toast) */
    warning(message, duration) {
        return this.toast(message, 'warning', duration);
    }

    /** Notificación informativa (toast) */
    info(message, duration) {
        return this.toast(message, 'info', duration);
    }
}

// Instancia global
window.fikaNotify = new FikaNotify();
