/**
 * Fika Puzzle - Aplicación Principal
 * 
 * Integra: Puzzle Engine + Drag-Drop + Gemini API + Galería + IA + Backup
 */

class FikaApp {
  constructor() {
    this.puzzle = null;
    this.dragManager = null;
    this.victoryManager = null;
    this.selectedLevel = 5;
    this.currentImage = null;

    // Nuevos módulos
    this.gemini = null;
    this.gallery = null;
    this.rateLimiter = null;
    this.promptManager = null;
    this.backupManager = null;

    this.init();
  }

  async init() {
    this.setupUI();
    await this.loadPlaceholderImage();
    await this.initGallery();
    this.initGemini();
    this.initRateLimiter();
    this.initPromptManager();
    this.initBackupManager();
    
    // Verificar backup automático
    if (this.backupManager) {
      this.backupManager.checkAndRunAutoBackup();
    }
  }

  /**
   * Inicializa la galería con IndexedDB
   */
  async initGallery() {
    this.gallery = new FikaGallery((dataURL) => {
      this.currentImage = dataURL;
      document.querySelectorAll('.image-btn').forEach(b => b.classList.remove('active'));
      fikaNotify.success('Image selected from gallery');
    });

    await this.gallery.init();
    await this.gallery.renderGallery();
  }

  /**
   * Inicializa el cliente de Gemini API
   */
  initGemini() {
    this.gemini = new GeminiImageGenerator();
  }

  /**
   * Inicializa el rate limiter (15 imgs/día)
   */
  initRateLimiter() {
    this.rateLimiter = new RateLimiter(15);
  }

  /**
   * Inicializa el gestor de prompts
   */
  initPromptManager() {
    this.promptManager = new PromptManager();
    this.renderPromptInterface();
  }

  /**
   * Inicializa el backup manager
   */
  initBackupManager() {
    if (this.gallery) {
      this.backupManager = new BackupManager(this.gallery);
      
      // Renderizar controles de backup
      const backupContainer = document.getElementById('backup-controls');
      if (backupContainer) {
        this.backupManager.renderBackupControls(backupContainer);
      }
    }
  }

  /**
   * Renderiza la interfaz de prompts
   */
  renderPromptInterface() {
    const container = document.getElementById('ai-prompt-container');
    if (!container || !this.promptManager) return;

    // Renderizar controles de prompts
    const predefinedSection = document.getElementById('prompt-predefined-section');
    const styleSection = document.getElementById('prompt-style-section');
    const historySection = document.getElementById('prompt-history-section');

    if (predefinedSection) {
      this.promptManager.renderPredefinedPrompts(predefinedSection, (prompt) => {
        const customInput = document.getElementById('ai-prompt');
        if (customInput) customInput.value = prompt;
      });
    }

    if (styleSection) {
      this.promptManager.renderStyleOptions(styleSection, (styles) => {
        this.selectedStyles = styles;
      });
    }

    if (historySection) {
      this.promptManager.renderHistory(historySection, (prompt) => {
        const customInput = document.getElementById('ai-prompt');
        if (customInput) customInput.value = prompt;
      });
    }
  }

  setupUI() {
    // Niveles
    document.querySelectorAll('.level-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedLevel = parseInt(btn.dataset.size);
      });
    });

    // Selector de imagen
    document.querySelectorAll('.image-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.image-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const source = btn.dataset.source;
        const aiContainer = document.getElementById('ai-prompt-container');

        if (source === 'ai') {
          aiContainer.style.display = 'flex';
          aiContainer.style.flexDirection = 'column';
          // Renderizar rate limiter
          this.renderRateLimiter();
          // Actualizar historial de prompts
          this.renderPromptInterface();
        } else {
          aiContainer.style.display = 'none';
        }

        if (source === 'upload') {
          document.getElementById('image-upload').click();
        }
      });
    });

    // Carga de imagen desde archivo
    document.getElementById('image-upload').addEventListener('change', (e) => {
      if (e.target.files[0]) {
        this.handleFileUpload(e.target.files[0]);
      }
    });

    // Start
    document.getElementById('start-btn').addEventListener('click', () => this.startGame());

    // Back
    document.getElementById('back-btn').addEventListener('click', () => {
      this.showScreen('start');
      this.cleanupGame();
    });

    // Return
    document.getElementById('return-btn').addEventListener('click', () => {
      this.showScreen('start');
      this.cleanupGame();
    });

    // Hint
    const hintBtn = document.getElementById('hint-btn');
    const hintOverlay = document.getElementById('hint-overlay');
    const hintImage = document.getElementById('hint-image');

    hintBtn.addEventListener('click', () => {
      if (this.currentImage) {
        hintImage.src = this.currentImage;
        hintOverlay.classList.add('visible');
        hintOverlay.classList.remove('hidden');
      }
    });

    hintOverlay.addEventListener('click', () => {
      hintOverlay.classList.remove('visible');
      hintOverlay.classList.add('hidden');
    });

    // Generación con IA - ACTUALIZADO con PromptManager
    document.getElementById('generate-ai-btn').addEventListener('click', () => {
      this.handleGenerateClick();
    });

    // Nivel por defecto
    document.querySelector('[data-size="5"]').classList.add('selected');
  }

  /**
   * Renderiza la barra de rate limiter
   */
  renderRateLimiter() {
    const container = document.getElementById('rate-limit-container');
    if (container && this.rateLimiter) {
      this.rateLimiter.renderProgressBar(container);
    }
  }

  /**
   * Maneja el click en generar imagen
   */
  async handleGenerateClick() {
    // Verificar rate limit
    if (this.rateLimiter && !this.rateLimiter.canGenerate()) {
      fikaNotify.warning('Daily limit reached', 'You have used all 15 generations for today. Come back tomorrow!');
      return;
    }

    const customInput = document.getElementById('ai-prompt');
    const basePrompt = customInput ? customInput.value.trim() : '';

    if (!basePrompt) {
      fikaNotify.warning('Please enter a prompt or select a quick prompt');
      return;
    }

    // Obtener estilos seleccionados
    const styleCheckboxes = document.querySelectorAll('.prompt-style-grid input:checked');
    const selectedStyles = Array.from(styleCheckboxes).map(cb => cb.value);

    // Construir prompt final
    const finalPrompt = this.promptManager 
      ? this.promptManager.buildPrompt(basePrompt, selectedStyles)
      : basePrompt;

    // Generar
    await this.generateWithGemini(finalPrompt, basePrompt);
  }

  /**
   * Maneja la carga de imágenes desde archivo
   */
  handleFileUpload(file) {
    if (!file.type.startsWith('image/')) {
      fikaNotify.warning('Please select a valid image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      this.currentImage = e.target.result;

      if (this.gallery) {
        try {
          console.log('💾 Saving image to gallery...');
          await this.gallery.saveImage(this.currentImage, 'upload', file.name);
          console.log('✅ Image saved successfully');
          fikaNotify.success('Image uploaded and saved to gallery');
        } catch (error) {
          console.error('❌ Error saving image (caught in app.js):', error);
          console.error('Error details:', error.message);
          fikaNotify.error('Error saving image to gallery: ' + error.message);
        }
      } else {
        console.error('❌ Gallery not initialized');
        fikaNotify.error('Gallery not initialized');
      }
    };
    reader.onerror = () => {
      fikaNotify.error('Error loading file', 'Could not read the image file. Please try another.');
    };
    reader.readAsDataURL(file);
  }

  /**
   * Genera una imagen con Gemini API
   */
  async generateWithGemini(finalPrompt, originalPrompt) {
    const loading = document.getElementById('ai-loading');
    const generateBtn = document.getElementById('generate-ai-btn');

    if (!this.gemini) {
      fikaNotify.error('Configuration error', 'AI client not initialized. Please check server is running.');
      return;
    }

    // Mostrar indicador de carga
    loading.classList.remove('hidden');
    generateBtn.disabled = true;

    try {
      const result = await this.gemini.generateImage(finalPrompt);
      const dataURL = GeminiImageGenerator.toDataURL(result.imageData, result.mimeType);
      this.currentImage = dataURL;

      // Guardar en galería
      if (this.gallery) {
        console.log('💾 Saving AI image to gallery...');
        await this.gallery.saveImage(dataURL, 'ai', originalPrompt);
        console.log('✅ AI image saved successfully');
      }

      // Incrementar rate limiter
      if (this.rateLimiter) {
        this.rateLimiter.increment();
        this.renderRateLimiter();
      }

      // Guardar en historial
      if (this.promptManager) {
        this.promptManager.saveToHistory(originalPrompt);
      }

      fikaNotify.success('Image generated successfully!');

    } catch (error) {
      console.error('Generation error:', error);
      fikaNotify.error('Error generating image', error.message);
    } finally {
      loading.classList.add('hidden');
      generateBtn.disabled = false;
    }
  }

  /**
   * Genera la imagen placeholder por defecto
   */
  async loadPlaceholderImage() {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1600;
    const ctx = canvas.getContext('2d');

    // Fondo Lino cálido con gradiente suave
    const grad = ctx.createLinearGradient(0, 0, 900, 1600);
    grad.addColorStop(0, '#FFFDF7');
    grad.addColorStop(0.5, '#FFF8EE');
    grad.addColorStop(1, '#F5F0E8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 1600);

    // Formas decorativas con Mandarina y Menta
    const colors = ['rgba(244, 162, 97, 0.15)', 'rgba(168, 230, 207, 0.15)', 'rgba(255, 111, 97, 0.1)'];
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(Math.random() * 900, Math.random() * 1600, Math.random() * 100 + 50, 0, Math.PI * 2);
      ctx.fill();
    }

    // Título con Coral
    ctx.fillStyle = '#FF6F61';
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fika Puzzle', 450, 700);

    ctx.fillStyle = '#8A8A7A';
    ctx.font = '40px sans-serif';
    ctx.fillText('Magnetic Blocks', 450, 800);

    this.currentImage = canvas.toDataURL('image/png');
  }

  startGame() {
    if (!this.currentImage) this.loadPlaceholderImage();

    this.showScreen('game');

    this.puzzle = new Puzzle(this.selectedLevel);
    this.puzzle.init(this.currentImage);
    this.puzzle.render('puzzle-grid');

    this.dragManager = new DragDropManager(this.puzzle);

    this.puzzle.onVictory = (stats) => {
      setTimeout(() => {
        this.showScreen('victory');
        this.victoryManager = new VictoryManager();
        this.victoryManager.start(this.currentImage, stats);
      }, 500);
    };

    document.getElementById('level-indicator').textContent =
      `${this.selectedLevel}x${this.selectedLevel}`;
  }

  showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`${name}-screen`).classList.add('active');

    if (window.lucide) {
      setTimeout(() => lucide.createIcons(), 100);
    }
  }

  cleanupGame() {
    this.dragManager = null;
    if (this.victoryManager) {
      this.victoryManager.destroy();
      this.victoryManager = null;
    }
    if (this.puzzle) {
      this.puzzle.stopTimer();
      this.puzzle.gridElement.innerHTML = '';
      this.puzzle = null;
    }
  }
}

// Iniciar
document.addEventListener('DOMContentLoaded', () => {
  window.app = new FikaApp();
});
