/**
 * Sistema de Victoria - Efecto Fika
 * Implementa la animación de transición y celebración
 */

class VictoryManager {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.image = null;
    this.animationId = null;
    this.startTime = null;
    this.duration = 5000; // 5 segundos
    this.onComplete = null;
    // Referencia al handler para poder removerlo sin memory leak
    this.boundResizeCanvas = this.resizeCanvas.bind(this);
  }

  // Iniciar animación de victoria
  start(imageUrl, stats, onComplete) {
    this.canvas = document.getElementById('victory-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.onComplete = onComplete;

    // Ajustar tamaño del canvas
    this.resizeCanvas();
    window.addEventListener('resize', this.boundResizeCanvas);

    // Cargar imagen
    this.image = new Image();
    this.image.crossOrigin = 'anonymous';
    this.image.onload = () => {
      this.startAnimation(stats);
    };
    this.image.src = imageUrl;
  }

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  startAnimation(stats) {
    this.startTime = Date.now();

    // Iniciar efecto de confetti
    this.triggerConfetti();

    // Animar
    this.animate();

    // Actualizar UI de estadísticas
    this.updateStats(stats);

    // Detener después de 5 segundos
    setTimeout(() => {
      this.stop();
    }, this.duration);
  }

  animate() {
    if (!this.ctx || !this.image) return;

    const elapsed = Date.now() - this.startTime;
    const progress = Math.min(elapsed / this.duration, 1);

    // Limpiar canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Calcular transformaciones
    const scale = this.calculateScale(progress);
    const panX = this.calculatePanX(progress);
    const panY = this.calculatePanY(progress);
    const opacity = this.calculateOpacity(progress);

    // Dibujar imagen con transformaciones
    this.drawImage(scale, panX, panY, opacity);

    // Efecto de brillo
    this.drawGlow(progress);

    // Continuar animación
    if (progress < 1) {
      this.animationId = requestAnimationFrame(() => this.animate());
    }
  }

  calculateScale(progress) {
    // Zoom suave: de 1x a 1.3x
    return 1 + (progress * 0.3);
  }

  calculatePanX(progress) {
    // Pan sutil horizontal (efecto Ken Burns)
    const amplitude = this.canvas.width * 0.05;
    return Math.sin(progress * Math.PI) * amplitude;
  }

  calculatePanY(progress) {
    // Pan sutil vertical (efecto Ken Burns)
    const amplitude = this.canvas.height * 0.03;
    return Math.sin(progress * Math.PI * 0.5) * amplitude;
  }

  calculateOpacity(progress) {
    // Fade in rápido al inicio
    if (progress < 0.1) {
      return progress / 0.1;
    }
    return 1;
  }

  drawImage(scale, panX, panY, opacity) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const img = this.image;

    // Guardar contexto
    ctx.save();

    // Centrar
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Aplicar transformaciones
    ctx.translate(centerX + panX, centerY + panY);
    ctx.scale(scale, scale);
    ctx.translate(-centerX, -centerY);

    // Calcular dimensiones para mantener aspect ratio
    const imgAspect = img.width / img.height;
    const canvasAspect = canvas.width / canvas.height;

    let drawWidth, drawHeight, drawX, drawY;

    if (canvasAspect > imgAspect) {
      // Canvas más ancho que la imagen
      drawHeight = canvas.height;
      drawWidth = drawHeight * imgAspect;
      drawX = (canvas.width - drawWidth) / 2;
      drawY = 0;
    } else {
      // Canvas más alto que la imagen
      drawWidth = canvas.width;
      drawHeight = drawWidth / imgAspect;
      drawX = 0;
      drawY = (canvas.height - drawHeight) / 2;
    }

    // Aplicar opacidad
    ctx.globalAlpha = opacity;

    // Dibujar imagen
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);

    // Restaurar contexto
    ctx.restore();
  }

  drawGlow(progress) {
    const ctx = this.ctx;
    const canvas = this.canvas;

    // Gradiente radial desde el centro
    const gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height)
    );

    const glowIntensity = Math.sin(progress * Math.PI) * 0.3;
    gradient.addColorStop(0, `rgba(255, 255, 255, ${glowIntensity})`);
    gradient.addColorStop(0.5, `rgba(255, 215, 0, ${glowIntensity * 0.5})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  triggerConfetti() {
    const duration = 5000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#e94560', '#4ecca3', '#f9a826', '#6ee7b7']
      });

      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#e94560', '#4ecca3', '#f9a826', '#6ee7b7']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();

    // Ráfaga inicial
    confetti({
      particleCount: 150,
      spread: 180,
      origin: { y: 0.6 },
      colors: ['#e94560', '#4ecca3', '#f9a826', '#6ee7b7', '#ffd700'],
      disableForReducedMotion: true
    });
  }

  updateStats(stats) {
    const timeEl = document.getElementById('victory-time');
    const movesEl = document.getElementById('victory-moves');

    if (timeEl && stats.time) {
      const minutes = Math.floor(stats.time / 60);
      const seconds = stats.time % 60;
      timeEl.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    if (movesEl && stats.moves !== undefined) {
      movesEl.textContent = stats.moves.toString();
    }
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    if (this.onComplete) {
      this.onComplete();
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.boundResizeCanvas);
    this.canvas = null;
    this.ctx = null;
    this.image = null;
  }
}

// Exportar para uso global
window.VictoryManager = VictoryManager;
