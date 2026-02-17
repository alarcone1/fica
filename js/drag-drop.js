/**
 * Drag & Drop — Swap Simple con Detección Magnética Visual
 * 
 * Las piezas se intercambian individualmente (swap 1:1).
 * El sistema magnético detecta piezas adyacentes correctas
 * y les aplica el Glow Menta como feedback visual solamente.
 * NO hay arrastre grupal de bloques.
 */

class DragDropManager {
  constructor(puzzle) {
    this.puzzle = puzzle;
    this.draggedPiece = null;
    this.startPos = null;
    this.ghost = null;
    // Sistema magnético para glow visual (sin arrastre grupal)
    this.magneticSystem = new MagneticSystem(puzzle);

    this.setupEvents();
  }

  setupEvents() {
    const grid = this.puzzle.gridElement;
    if (!grid) return;

    // Mouse events
    grid.addEventListener('mousedown', (e) => this.onDown(e));
    document.addEventListener('mousemove', (e) => this.onMove(e));
    document.addEventListener('mouseup', (e) => this.onUp(e));

    // Touch events
    grid.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
    document.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
    document.addEventListener('touchend', (e) => this.onTouchEnd(e));
  }

  getPieceFromEvent(e) {
    const target = e.target.closest('.puzzle-piece');
    if (!target) return null;
    const id = parseInt(target.dataset.id);
    return this.puzzle.pieces.find(p => p.id === id);
  }

  onDown(e) {
    const piece = this.getPieceFromEvent(e);
    if (!piece) return;

    e.preventDefault();
    e.stopPropagation();

    this.draggedPiece = piece;
    this.startPos = { row: piece.currentRow, col: piece.currentCol };

    this.createGhost(e.clientX, e.clientY, piece);
    piece.element.style.opacity = '0.3';
  }

  onTouchStart(e) {
    const touch = e.touches[0];
    const piece = this.getPieceFromEvent(touch);
    if (!piece) return;

    e.preventDefault();

    this.draggedPiece = piece;
    this.startPos = { row: piece.currentRow, col: piece.currentCol };

    this.createGhost(touch.clientX, touch.clientY, piece);
    piece.element.style.opacity = '0.3';
  }

  createGhost(x, y, piece) {
    const rect = piece.element.getBoundingClientRect();

    this.ghost = piece.element.cloneNode(true);
    this.ghost.style.cssText = `
      position: fixed;
      left: ${x - rect.width / 2}px;
      top: ${y - rect.height / 2}px;
      width: ${rect.width}px;
      height: ${rect.height}px;
      z-index: 9999;
      opacity: 0.8;
      pointer-events: none;
    `;

    document.body.appendChild(this.ghost);
  }

  moveGhost(x, y) {
    if (!this.ghost) return;
    const rect = this.draggedPiece.element.getBoundingClientRect();
    this.ghost.style.left = `${x - rect.width / 2}px`;
    this.ghost.style.top = `${y - rect.height / 2}px`;
  }

  onMove(e) {
    if (!this.draggedPiece) return;
    e.preventDefault();
    this.moveGhost(e.clientX, e.clientY);
  }

  onTouchMove(e) {
    if (!this.draggedPiece) return;
    e.preventDefault();
    const touch = e.touches[0];
    this.moveGhost(touch.clientX, touch.clientY);
  }

  getCellFromPoint(clientX, clientY) {
    const grid = this.puzzle.gridElement;
    const rect = grid.getBoundingClientRect();

    if (clientX < rect.left || clientX > rect.right ||
      clientY < rect.top || clientY > rect.bottom) {
      return null;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    return {
      row: Math.floor((y / rect.height) * this.puzzle.size),
      col: Math.floor((x / rect.width) * this.puzzle.size)
    };
  }

  onUp(e) {
    if (!this.draggedPiece) return;

    const cell = this.getCellFromPoint(e.clientX, e.clientY);

    if (cell && !(cell.row === this.startPos.row && cell.col === this.startPos.col)) {
      this.doSwap(cell.row, cell.col);
    }

    this.cleanup();
  }

  onTouchEnd(e) {
    if (!this.draggedPiece) return;

    const touch = e.changedTouches[0];
    const cell = this.getCellFromPoint(touch.clientX, touch.clientY);

    if (cell && !(cell.row === this.startPos.row && cell.col === this.startPos.col)) {
      this.doSwap(cell.row, cell.col);
    }

    this.cleanup();
  }

  /**
   * Intercambio simple de dos piezas individuales.
   * Después del swap, re-detecta bloques magnéticos para glow visual.
   */
  doSwap(targetRow, targetCol) {
    const targetPiece = this.puzzle.getPieceAt(targetRow, targetCol);
    if (!targetPiece) return;

    // Intercambiar posiciones lógicas
    const tempRow = this.draggedPiece.currentRow;
    const tempCol = this.draggedPiece.currentCol;

    this.draggedPiece.currentRow = targetRow;
    this.draggedPiece.currentCol = targetCol;
    targetPiece.currentRow = tempRow;
    targetPiece.currentCol = tempCol;

    // Actualizar posición visual
    this.updatePiecePosition(this.draggedPiece);
    this.updatePiecePosition(targetPiece);

    // Actualizar estado del juego
    this.puzzle.moves++;
    this.puzzle.updateProgress();

    // Re-detectar bloques magnéticos para glow visual (Menta Glow)
    this.magneticSystem.detectBlocks();

    this.puzzle.checkVictory();
  }

  /**
   * Actualiza la posición visual de una pieza en el DOM.
   */
  updatePiecePosition(piece) {
    piece.element.style.left = `${(piece.currentCol / this.puzzle.size) * 100}%`;
    piece.element.style.top = `${(piece.currentRow / this.puzzle.size) * 100}%`;
  }

  cleanup() {
    if (this.ghost) {
      this.ghost.remove();
      this.ghost = null;
    }

    if (this.draggedPiece) {
      this.draggedPiece.element.style.opacity = '1';
      this.draggedPiece = null;
    }

    this.startPos = null;
  }
}

window.DragDropManager = DragDropManager;
