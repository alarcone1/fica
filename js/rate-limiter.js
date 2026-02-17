/**
 * Rate Limiter - Control de uso diario de generación de imágenes
 * Límite: 15 imágenes por día
 * Persistencia: localStorage
 */

class RateLimiter {
  constructor(dailyLimit = 15) {
    this.dailyLimit = dailyLimit;
    this.storageKey = 'fika_rate_limit';
  }

  /**
   * Obtiene el estado actual del rate limit
   * @returns {Object} {count, limit, remaining, resetDate, canGenerate}
   */
  getStatus() {
    const today = this.getTodayKey();
    const data = this.getStoredData();
    
    // Si es un nuevo día, resetear contador
    if (data.date !== today) {
      this.resetCounter();
      return {
        count: 0,
        limit: this.dailyLimit,
        remaining: this.dailyLimit,
        resetDate: this.getTomorrow(),
        canGenerate: true
      };
    }

    const remaining = Math.max(0, this.dailyLimit - data.count);
    
    return {
      count: data.count,
      limit: this.dailyLimit,
      remaining: remaining,
      resetDate: this.getTomorrow(),
      canGenerate: remaining > 0
    };
  }

  /**
   * Incrementa el contador después de una generación exitosa
   * @returns {boolean} true si se incrementó, false si se alcanzó el límite
   */
  increment() {
    const today = this.getTodayKey();
    const data = this.getStoredData();
    
    // Resetear si es nuevo día
    if (data.date !== today) {
      this.resetCounter();
      data.count = 0;
      data.date = today;
    }

    if (data.count >= this.dailyLimit) {
      return false;
    }

    data.count++;
    this.saveData(data);
    return true;
  }

  /**
   * Verifica si se puede generar una imagen
   * @returns {boolean}
   */
  canGenerate() {
    return this.getStatus().canGenerate;
  }

  /**
   * Obtiene la clave del día actual (YYYY-MM-DD)
   */
  getTodayKey() {
    return new Date().toISOString().split('T')[0];
  }

  /**
   * Obtiene la fecha de mañana para el reset
   */
  getTomorrow() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Obtiene datos almacenados
   */
  getStoredData() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Error reading rate limit data:', e);
    }
    
    return {
      date: this.getTodayKey(),
      count: 0
    };
  }

  /**
   * Guarda datos
   */
  saveData(data) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch (e) {
      console.warn('Error saving rate limit data:', e);
    }
  }

  /**
   * Resetea el contador
   */
  resetCounter() {
    this.saveData({
      date: this.getTodayKey(),
      count: 0
    });
  }

  /**
   * Obtiene texto descriptivo del estado
   */
  getStatusText() {
    const status = this.getStatus();
    if (status.remaining === 0) {
      return `Daily limit reached (${status.limit}/${status.limit})`;
    }
    return `${status.count} of ${status.limit} generations today`;
  }

  /**
   * Renderiza la barra de progreso en el DOM
   * @param {HTMLElement} container - Elemento donde renderizar
   */
  renderProgressBar(container) {
    if (!container) return;
    
    const status = this.getStatus();
    const percentage = (status.count / status.limit) * 100;
    
    container.innerHTML = `
      <div class="rate-limit-container">
        <div class="rate-limit-info">
          <span class="rate-limit-text">${status.count} / ${status.limit} generations today</span>
          ${status.remaining === 0 ? '<span class="rate-limit-reset">Resets at midnight</span>' : ''}
        </div>
        <div class="rate-limit-bar">
          <div class="rate-limit-progress ${status.remaining === 0 ? 'full' : ''}" 
               style="width: ${percentage}%"></div>
        </div>
        ${status.remaining === 0 ? '<div class="rate-limit-message">Daily limit reached. Come back tomorrow!</div>' : ''}
      </div>
    `;

    // Actualizar cada minuto
    if (!this.updateInterval) {
      this.updateInterval = setInterval(() => {
        const newStatus = this.getStatus();
        if (newStatus.date !== status.date) {
          // Se reseteó, recargar
          this.renderProgressBar(container);
        }
      }, 60000);
    }
  }

  /**
   * Limpia el intervalo de actualización
   */
  cleanup() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }
}

// Exportar
window.RateLimiter = RateLimiter;
