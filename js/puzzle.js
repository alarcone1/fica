/**
 * Puzzle - Versión Mínima y Limpia
 */

class PuzzlePiece {
  constructor(id, correctRow, correctCol) {
    this.id = id;
    this.correctRow = correctRow;
    this.correctCol = correctCol;
    this.currentRow = correctRow;
    this.currentCol = correctCol;
    this.element = null;
  }

  get isInCorrectPosition() {
    return this.currentRow === this.correctRow && this.currentCol === this.correctCol;
  }
}

class Puzzle {
  constructor(size = 5) {
    this.size = size;
    this.totalPieces = size * size;
    this.pieces = [];
    this.imageUrl = null;
    this.gridElement = null;
    this.moves = 0;
    this.onVictory = null;
    // Sistema de temporizador
    this.startTime = null;
    this.timerInterval = null;
    this.elapsedSeconds = 0;
  }

  init(imageUrl) {
    this.imageUrl = imageUrl;
    this.pieces = [];
    this.moves = 0;

    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const id = row * this.size + col;
        this.pieces.push(new PuzzlePiece(id, row, col));
      }
    }

    this.shuffle();
    this.startTimer();
  }

  /**
   * Inicia el temporizador del juego.
   * Actualiza el DOM cada segundo con el tiempo transcurrido.
   */
  startTimer() {
    this.startTime = Date.now();
    this.elapsedSeconds = 0;
    const timerEl = document.getElementById('timer');
    if (timerEl) timerEl.textContent = '00:00';

    this.timerInterval = setInterval(() => {
      this.elapsedSeconds = Math.floor((Date.now() - this.startTime) / 1000);
      if (timerEl) timerEl.textContent = this.formatTime(this.elapsedSeconds);
    }, 1000);
  }

  /**
   * Detiene el temporizador.
   */
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * Formatea segundos a formato MM:SS.
   */
  formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  shuffle() {
    const positions = [];
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        positions.push({ row, col });
      }
    }

    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    this.pieces.forEach((piece, index) => {
      piece.currentRow = positions[index].row;
      piece.currentCol = positions[index].col;
    });
  }

  render(containerId) {
    this.gridElement = document.getElementById(containerId);
    if (!this.gridElement) return;

    this.gridElement.innerHTML = '';

    this.pieces.forEach(piece => {
      const el = document.createElement('div');
      el.className = 'puzzle-piece';
      el.dataset.id = piece.id;

      // Posición
      el.style.width = `${100 / this.size}%`;
      el.style.height = `${100 / this.size}%`;
      el.style.left = `${(piece.currentCol / this.size) * 100}%`;
      el.style.top = `${(piece.currentRow / this.size) * 100}%`;

      // CRÍTICO: Evitar foco completamente
      el.setAttribute('unselectable', 'on');
      el.style.userSelect = 'none';
      el.style.webkitUserSelect = 'none';
      el.style.mozUserSelect = 'none';
      el.style.msUserSelect = 'none';

      // Imagen
      const inner = document.createElement('div');
      inner.className = 'puzzle-piece-inner';

      const bgX = (piece.correctCol / (this.size - 1)) * 100;
      const bgY = (piece.correctRow / (this.size - 1)) * 100;

      inner.style.cssText = `
        width: 100%;
        height: 100%;
        background-image: url(${this.imageUrl});
        background-size: ${this.size * 100}% ${this.size * 100}%;
        background-position: ${bgX}% ${bgY}%;
        pointer-events: none;
      `;

      el.appendChild(inner);
      piece.element = el;
      this.gridElement.appendChild(el);
    });

    this.updateProgress();
  }

  getPieceAt(row, col) {
    return this.pieces.find(p => p.currentRow === row && p.currentCol === col);
  }

  updateProgress() {
    const correct = this.pieces.filter(p => p.isInCorrectPosition).length;
    const progressEl = document.getElementById('progress');
    if (progressEl) progressEl.textContent = `${correct}/${this.totalPieces}`;

    // Actualizar contador de movimientos
    const movesEl = document.getElementById('moves-counter');
    if (movesEl) movesEl.textContent = `${this.moves} movs`;
  }

  checkVictory() {
    if (this.pieces.every(p => p.isInCorrectPosition)) {
      this.stopTimer();
      if (this.onVictory) {
        this.onVictory({ moves: this.moves, time: this.elapsedSeconds });
      }
      return true;
    }
    return false;
  }
}

window.Puzzle = Puzzle;
window.PuzzlePiece = PuzzlePiece;
